import { readFile } from "node:fs/promises";

import satori from "satori";
import sharp from "sharp";

import type { Locale } from "../../i18n/locale";
import { messages } from "../../i18n/messages";
import { formatPostDate } from "../postDate";
import { SITE_NAME } from "../siteCopy";
import {
  ARTICLE_TITLE_LINE_HEIGHT,
  createArticleTitleLayout,
  OG_IMAGE_LAYOUT,
  OG_IMAGE_SIZE,
} from "./layout";

export const OG_IMAGE_COPY = {
  title: SITE_NAME,
  url: "kjr020.dev",
} as const;

export type OgImageContent =
  | {
      kind: "site";
    }
  | {
      kind: "article";
      publishedAt: Date;
      title: string;
      url: string;
    };

export type OgImageSourceOptions = {
  content?: OgImageContent;
  locale: Locale;
  mascotPath: string;
  sansBoldFontPath: string;
};

/** globals.cssのLightの--paper、--ink、--ink-mutedと同じ色。CSSの変数をSatoriへ渡せないため、16進数で持つ */
const COLORS = {
  paper: "#ffffff",
  ink: "#09090b",
  inkMuted: "#696972",
} as const;

/** kuri.svgのviewBoxの縦横比 */
const MASCOT_ASPECT_RATIO = 499 / 437;

/** 全角の始めかぎ括弧は字面が右半分に寄るため、行頭では左へ出して題名の左端を揃える */
const OPENING_BRACKET_OFFSET = "-0.5em";

function Headline({ content, locale }: { content: OgImageContent; locale: Locale }) {
  const { articleTitleTop, brandTop, contentInset, siteDescriptionTop, siteTitleTop } =
    OG_IMAGE_LAYOUT;

  if (content.kind === "site") {
    return (
      <div style={{ display: "flex" }}>
        <div
          style={{
            fontSize: 124,
            left: contentInset,
            letterSpacing: "-0.035em",
            lineHeight: 1,
            position: "absolute",
            top: siteTitleTop,
          }}
        >
          {OG_IMAGE_COPY.title}
        </div>
        <div
          style={{
            color: COLORS.inkMuted,
            fontSize: 32,
            left: contentInset,
            lineHeight: 1,
            position: "absolute",
            top: siteDescriptionTop,
          }}
        >
          {messages[locale].site.introduction.lead}
        </div>
      </div>
    );
  }

  const { fontSize, lines } = createArticleTitleLayout(content.title);

  return (
    <div style={{ display: "flex" }}>
      <div
        style={{
          fontSize: 30,
          left: contentInset,
          letterSpacing: "-0.01em",
          lineHeight: 1,
          position: "absolute",
          top: brandTop,
        }}
      >
        {OG_IMAGE_COPY.title}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize,
          left: contentInset,
          letterSpacing: "-0.01em",
          lineHeight: ARTICLE_TITLE_LINE_HEIGHT,
          position: "absolute",
          top: articleTitleTop,
        }}
      >
        {lines.map((line) => (
          <div
            key={line}
            style={{
              display: "flex",
              marginLeft: /^[『「]/.test(line) ? OPENING_BRACKET_OFFSET : 0,
              whiteSpace: "nowrap",
            }}
          >
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}

export async function createOgImageSvg({
  content = { kind: "site" },
  locale,
  mascotPath,
  sansBoldFontPath,
}: OgImageSourceOptions): Promise<string> {
  const [mascot, sansBoldFont] = await Promise.all([
    readFile(mascotPath),
    readFile(sansBoldFontPath),
  ]);
  const { contentInset, groundTop, mascotRight, mascotVisibleHeight, mascotWidth, metadataTop } =
    OG_IMAGE_LAYOUT;
  const metadata =
    content.kind === "article"
      ? [formatPostDate(content.publishedAt, locale), content.url]
      : [OG_IMAGE_COPY.url];

  return satori(
    <div
      lang="ja-JP"
      style={{
        background: COLORS.paper,
        color: COLORS.ink,
        display: "flex",
        fontFamily: "Noto Sans JP",
        fontWeight: 700,
        height: "100%",
        position: "relative",
        width: "100%",
      }}
    >
      <Headline content={content} locale={locale} />

      {/* 罫線から下を切り取り、くりが罫線の下から顔を出しているように見せる */}
      <div
        style={{
          display: "flex",
          height: mascotVisibleHeight,
          overflow: "hidden",
          position: "absolute",
          right: mascotRight,
          top: groundTop - mascotVisibleHeight,
          width: mascotWidth,
        }}
      >
        <img
          alt=""
          height={Math.round(mascotWidth * MASCOT_ASPECT_RATIO)}
          src={`data:image/svg+xml;base64,${mascot.toString("base64")}`}
          width={mascotWidth}
        />
      </div>

      <div
        style={{
          background: COLORS.ink,
          height: 3,
          left: contentInset,
          position: "absolute",
          right: contentInset,
          top: groundTop,
        }}
      />

      <div
        style={{
          color: COLORS.inkMuted,
          display: "flex",
          fontSize: 26,
          justifyContent: "space-between",
          left: contentInset,
          lineHeight: 1,
          position: "absolute",
          right: contentInset,
          top: metadataTop,
        }}
      >
        {metadata.map((text) => (
          <div key={text}>{text}</div>
        ))}
      </div>
    </div>,
    {
      ...OG_IMAGE_SIZE,
      fonts: [{ name: "Noto Sans JP", data: sansBoldFont, weight: 700, style: "normal" }],
      pointScaleFactor: 2,
    },
  );
}

export async function createOgImagePng(options: OgImageSourceOptions): Promise<Buffer> {
  const svg = await createOgImageSvg(options);

  return sharp(Buffer.from(svg))
    .png({ adaptiveFiltering: false, compressionLevel: 9, palette: false })
    .toBuffer();
}
