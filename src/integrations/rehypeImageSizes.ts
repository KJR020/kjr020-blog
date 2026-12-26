import { readFile } from "node:fs/promises";
import sharp from "sharp";
import type { HastNode } from "./hast.ts";

type ImageSize = { width: number; height: number };

/** remark-link-cardは、カードを要素ではなくHTMLの文字列で出力する */
const LINK_CARD = '<a class="rlc-container"';
const LINK_CARD_IMAGE = /<img class="rlc-image" src="([^"]+)"/;
const FETCH_TIMEOUT_MS = 10_000;

async function fetchImage(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.arrayBuffer();
}

/** 寸法がなくても記事は読めるため、読み取れない画像でビルドを止めない */
async function readImageSize(
  src: string,
  load: () => Promise<Uint8Array | ArrayBuffer>,
): Promise<ImageSize | undefined> {
  try {
    const { autoOrient } = await sharp(await load()).metadata();
    return autoOrient;
  } catch (error) {
    console.warn(`[image-sizes] 画像の寸法を読み取れませんでした: ${src} (${error})`);
  }
}

async function addImageSize(node: HastNode, publicDir: URL): Promise<void> {
  const src = node.properties?.src;
  if (node.tagName === "img" && typeof src === "string" && src.startsWith("/")) {
    const size = await readImageSize(src, () => readFile(new URL(`.${src}`, publicDir)));
    node.properties = { ...node.properties, ...size };
    return;
  }

  const [tag, url] = (node.type === "raw" && LINK_CARD_IMAGE.exec(node.value ?? "")) || [];
  if (!tag || !url) return;
  const size = await readImageSize(url, () => fetchImage(url));
  if (size) {
    const sizedTag = `${tag} width="${size.width}" height="${size.height}"`;
    node.value = node.value?.replace(tag, () => sizedTag);
    if (size.width > size.height) {
      node.value = node.value?.replace(
        LINK_CARD,
        '<a class="rlc-container rlc-container--landscape"',
      );
    }
  }
}

function flatten(node: HastNode): HastNode[] {
  return [node, ...(node.children ?? []).flatMap(flatten)];
}

/**
 * 記事内の画像とリンクカードの画像へ、元の画像の寸法を書き込むrehypeプラグイン。
 *
 * ブラウザは寸法を使って、画像を読み込む前から表示する場所を空ける。
 * 寸法がないと、読み込みが終わるたびに後ろの内容が動く。
 * 横長の画像のリンクカードには`rlc-container--landscape`を付け、狭い幅で画像を省けるようにする。
 *
 * @param options.publicDir `/`から始まる画像のURLに対応するディレクトリ
 */
export function rehypeImageSizes({ publicDir }: { publicDir: URL }) {
  return async (tree: HastNode): Promise<void> => {
    await Promise.all(flatten(tree).map((node) => addImageSize(node, publicDir)));
  };
}
