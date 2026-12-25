import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";

import { messages } from "@/i18n/messages";
import {
  ARTICLE_TITLE_FONT_SIZES,
  createArticleTitleLayout,
  createOgImagePng,
  generateOgImage,
  generateSiteOgImages,
  measureTitleLength,
  OG_IMAGE_COPY,
  OG_IMAGE_LAYOUT,
  OG_IMAGE_SIZE,
  resolveOgImageAssetPaths,
} from "@/lib/og-image";

const temporaryDirectories: string[] = [];

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "kjr020-og-image-"));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true })),
  );
});

describe("OG_IMAGE_COPY", () => {
  it("ホームと同じブログ名と紹介文を使う", async () => {
    const [homePageSource, templateSource] = await Promise.all([
      readFile(join(process.cwd(), "src", "components", "pages", "HomePage.astro"), "utf8"),
      readFile(join(process.cwd(), "src", "lib", "og-image", "template.tsx"), "utf8"),
    ]);

    expect(OG_IMAGE_COPY).toEqual({ title: "KJR020's Blog", url: "kjr020.dev" });
    expect(messages.ja.site.introduction.lead).toBe("とあるWebエンジニアのブログ。");
    expect(homePageSource).toContain("{site.introduction.lead}");
    expect(templateSource).toContain("{messages[locale].site.introduction.lead}");
  });
});

describe("createArticleTitleLayout", () => {
  it("1行に収まる題名は、最も大きい文字で1行に置く", () => {
    expect(createArticleTitleLayout("Reactのstate管理")).toEqual({
      fontSize: ARTICLE_TITLE_FONT_SIZES[0],
      lines: ["Reactのstate管理"],
    });
  });

  it.each([
    {
      reason: "カタカナ語",
      title: "Pythonのgraphlibでトポロジカルソートを試す",
      lines: ["Pythonのgraphlibで", "トポロジカルソートを試す"],
    },
    {
      reason: "複合動詞",
      title: "HTMLモックを保存し直したら要素が増殖した",
      lines: ["HTMLモックを保存し直したら", "要素が増殖した"],
    },
    {
      reason: "引用した書名",
      title: "AI時代にUX設計を学ぶため、『The Elements of User Experience』を読んだ",
      lines: ["AI時代にUX設計を学ぶため、", "『The Elements of User Experience』を読んだ"],
    },
  ])("$reasonの途中で改行しない", ({ title, lines }) => {
    expect(createArticleTitleLayout(title).lines).toEqual(lines);
  });

  it.each([
    "『The Elements of User Experience』を読んだら、生成AIで作った画面の「なんか違う」を整理する手がかりになった",
    "漢字列挙".repeat(20),
    "a".repeat(200),
  ])("長い題名も欠落させず、3行以内で本文の幅に収める: %s", (title) => {
    const { fontSize, lines } = createArticleTitleLayout(title);

    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.join("")).toBe(title);
    for (const line of lines) {
      expect(measureTitleLength(line) * fontSize).toBeLessThanOrEqual(
        OG_IMAGE_SIZE.width - OG_IMAGE_LAYOUT.contentInset * 2,
      );
    }
  });

  it("くりの横に来る行は、くりの手前で終わる", () => {
    const { fontSize, lines } = createArticleTitleLayout(
      "業務フローを整理せずテーブル設計をしようとして失敗した話",
    );
    const mascotLeft =
      OG_IMAGE_SIZE.width - OG_IMAGE_LAYOUT.mascotRight - OG_IMAGE_LAYOUT.mascotWidth;

    expect(lines).toHaveLength(3);
    expect(OG_IMAGE_LAYOUT.contentInset + measureTitleLength(lines[2]) * fontSize).toBeLessThan(
      mascotLeft,
    );
  });
});

describe("resolveOgImageAssetPaths", () => {
  it("プロジェクトルートを基準に、実在する素材のパスを返す", () => {
    const { mascotPath, sansBoldFontPath } = resolveOgImageAssetPaths();

    expect(existsSync(mascotPath)).toBe(true);
    expect(existsSync(sansBoldFontPath)).toBe(true);
  });

  it("指定したプロジェクトルートを基準にする", () => {
    expect(resolveOgImageAssetPaths("/repo").mascotPath).toBe(
      join("/repo", "public", "images", "kuri.svg"),
    );
  });
});

describe(generateSiteOgImages, () => {
  it("公開ディレクトリに、言語ごとのURLと同じ場所の画像を作る", async () => {
    const publicDirectory = await createTemporaryDirectory();

    await generateSiteOgImages({ ...resolveOgImageAssetPaths(), publicDirectory });

    const [ja, en] = await Promise.all([
      readFile(join(publicDirectory, "og-image.png")),
      readFile(join(publicDirectory, "en", "og-image.png")),
    ]);
    expect(en.equals(ja)).toBe(false);
  });
});

describe("generateOgImage", () => {
  it("サイト用と記事用で異なる画像を作る", async () => {
    const [site, article] = await Promise.all([
      createOgImagePng({ ...resolveOgImageAssetPaths(), locale: "ja" }),
      createOgImagePng({
        ...resolveOgImageAssetPaths(),
        locale: "ja",
        content: {
          kind: "article",
          publishedAt: new Date("2026-08-26T00:00:00+09:00"),
          title: "Reactのstate管理",
          url: "kjr020.dev",
        },
      }),
    ]);

    expect(article.equals(site)).toBe(false);
  });

  it.each([
    { name: "サイト用の紹介文", content: { kind: "site" } },
    {
      name: "記事用の公開日",
      content: {
        kind: "article",
        publishedAt: new Date("2026-08-26T00:00:00+09:00"),
        title: "React",
        url: "kjr020.dev",
      },
    },
  ] as const)("$nameは、localeの言語で書く", async ({ content }) => {
    const [ja, en] = await Promise.all(
      (["ja", "en"] as const).map((locale) =>
        createOgImagePng({ ...resolveOgImageAssetPaths(), content, locale }),
      ),
    );

    expect(en.equals(ja)).toBe(false);
  });

  it("罫線の上に、くりを描画する", async () => {
    const png = await createOgImagePng({ ...resolveOgImageAssetPaths(), locale: "ja" });
    const { groundTop, mascotRight, mascotVisibleHeight, mascotWidth } = OG_IMAGE_LAYOUT;
    const mascotArea = await sharp(png)
      .extract({
        left: OG_IMAGE_SIZE.width - mascotRight - mascotWidth,
        top: groundTop - mascotVisibleHeight,
        width: mascotWidth,
        height: mascotVisibleHeight,
      })
      .greyscale()
      .toBuffer();
    const { channels } = await sharp(mascotArea).stats();

    // 背景の白だけなら平均は255になる。くりの黒い体が大半を占める
    expect(channels[0].mean).toBeLessThan(150);
  });

  it("同じ入力から、同じ1200×630のPNGを作る", async () => {
    const temporaryDirectory = await createTemporaryDirectory();
    const outputPaths = ["first.png", "second.png"].map((name) => join(temporaryDirectory, name));

    for (const outputPath of outputPaths) {
      await generateOgImage({ ...resolveOgImageAssetPaths(), locale: "ja", outputPath });
    }

    const [firstImage, secondImage] = await Promise.all(outputPaths.map((file) => readFile(file)));

    expect(await sharp(firstImage).metadata()).toMatchObject({
      format: "png",
      width: 1200,
      height: 630,
    });
    expect(firstImage.equals(secondImage)).toBe(true);
  });

  it("ビルドの前処理から呼ばれる", async () => {
    const [packageJsonSource, prebuildSource] = await Promise.all([
      readFile(join(process.cwd(), "package.json"), "utf8"),
      readFile(join(process.cwd(), "scripts", "prepare-public-build.ts"), "utf8"),
    ]);
    const packageJson = JSON.parse(packageJsonSource);

    expect(packageJson.scripts["generate:og-image"]).toBe("tsx scripts/generate-og-image.ts");
    expect(packageJson.scripts.prebuild).toBe("tsx scripts/prepare-public-build.ts");
    expect(prebuildSource).toContain("await generateSiteOgImages({");
  });
});
