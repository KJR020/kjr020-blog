// @vitest-environment node
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { rehypeImageSizes } from "@/integrations/rehypeImageSizes";

const publicDir = new URL("../../../public/", import.meta.url);

/** remark-link-cardと同じく、カードをHTMLの文字列のまま本文へ差し込む */
function remarkLinkCardStub({ imageUrl }: { imageUrl: string }) {
  return (tree: { children: unknown[] }) => {
    tree.children = [
      {
        type: "html",
        value: `<a class="rlc-container"><img class="rlc-favicon" src="https://example.com/icon" width="16" height="16"><img class="rlc-image" src="${imageUrl}" alt="カード" /></a>`,
      },
    ];
  };
}

async function render(markdown: string): Promise<string> {
  const processor = await createMarkdownProcessor({
    rehypePlugins: [[rehypeImageSizes, { publicDir }]],
  });
  return (await processor.render(markdown)).code;
}

async function renderLinkCard(imageUrl: string): Promise<string> {
  const processor = await createMarkdownProcessor({
    remarkPlugins: [[remarkLinkCardStub, { imageUrl }]],
    rehypePlugins: [[rehypeImageSizes, { publicDir }]],
  });
  return (await processor.render("カード")).code;
}

function imageTag(html: string, attribute: string): string {
  return html.match(/<img[^>]*>/g)?.find((tag) => tag.includes(attribute)) ?? "";
}

describe("rehypeImageSizes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("publicの画像", () => {
    it("元の画像の寸法を書き込む", async () => {
      const tag = imageTag(await render("![著者の写真](/images/kuri_photo.png)"), "kuri_photo");

      expect(tag).toContain('width="500"');
      expect(tag).toContain('height="500"');
    });

    it("ファイルを読めない場合、警告を出して寸法なしで出力する", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

      const tag = imageTag(await render("![ない画像](/images/missing.png)"), "missing");

      expect(tag).not.toContain("width=");
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("/images/missing.png"));
    });
  });

  describe("リンクカードの画像", () => {
    it("取得した画像の寸法を書き込み、URLはそのまま残す", async () => {
      const body = await sharp({
        create: { width: 300, height: 385, channels: 3, background: "white" },
      })
        .png()
        .toBuffer();
      const fetchImage = vi.fn(async () => new Response(new Uint8Array(body)));
      vi.stubGlobal("fetch", fetchImage);
      // 置換文字列として解釈される「$&」を含むURL
      const url = "https://example.com/cover.png?a=$&b=1";

      const tag = imageTag(await renderLinkCard(url), "rlc-image");

      expect(fetchImage).toHaveBeenCalledWith(url, expect.anything());
      expect(tag).toContain('width="300"');
      expect(tag).toContain('height="385"');
      expect(tag.replaceAll("&#x26;", "&")).toContain(`src="${url}"`);
    });

    it.each([
      { shape: "横長", width: 600, height: 315, landscape: true },
      { shape: "正方形", width: 300, height: 300, landscape: false },
      { shape: "縦長", width: 300, height: 385, landscape: false },
    ])("$shapeの画像のカードで、横長の印は$landscape", async ({ width, height, landscape }) => {
      const body = await sharp({ create: { width, height, channels: 3, background: "white" } })
        .png()
        .toBuffer();
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response(new Uint8Array(body))),
      );

      const card = await renderLinkCard("https://example.com/cover.png");

      expect(card.includes("rlc-container--landscape")).toBe(landscape);
    });

    it.each([
      ["応答がエラーの場合", async () => new Response("Not Found", { status: 404 })],
      ["通信に失敗した場合", async () => Promise.reject(new Error("ENOTFOUND"))],
      ["画像ではない場合", async () => new Response("<html></html>")],
    ])("%s、警告を出して寸法なしで出力する", async (_case, respond) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.stubGlobal("fetch", vi.fn(respond));

      const tag = imageTag(await renderLinkCard("https://example.com/cover.png"), "rlc-image");

      expect(tag).toContain('src="https://example.com/cover.png"');
      expect(tag).not.toContain("width=");
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("https://example.com/cover.png"));
    });
  });
});
