import { readFileSync } from "node:fs";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { describe, expect, it } from "vitest";
import { codeHighlighting } from "@/integrations/codeColors";

const SAMPLES = `
\`\`\`python
# コメント
@app.get("/")
async def read(limit: int = 10) -> None:
    return client(transport=limit)
\`\`\`

\`\`\`html
<!-- コメント -->
<a href="/posts">記事</a>
\`\`\`

\`\`\`css
.post { color: var(--ink); }
\`\`\`

\`\`\`diff
- 前
+ 後
\`\`\`
`;

function hslToChannels(hue: number, saturation: number, lightness: number): number[] {
  const amplitude = saturation * Math.min(lightness, 1 - lightness);
  return [0, 8, 4].map((offset) => {
    const k = (offset + hue / 30) % 12;
    return lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });
}

function hexToChannels(hex: string): number[] {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255);
}

function contrastOf(a: number[], b: number[]): number {
  const [darker, lighter] = [a, b]
    .map((channels) => {
      const [red, green, blue] = channels.map((value) =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    })
    .sort((x, y) => x - y);
  return (lighter + 0.05) / (darker + 0.05);
}

/** CSSに書いた面の色。変えたときに、文字色との組み合わせも確かめ直す */
function readSurface(pattern: RegExp): number[] {
  const surface = readFileSync("src/styles/globals.css", "utf8").match(pattern);
  if (!surface) throw new Error(`コードの面の色を読み取れない: ${pattern}`);
  const [, hue, saturation, lightness] = surface;
  return hslToChannels(Number(hue), Number(saturation) / 100, Number(lightness) / 100);
}

describe("codeHighlighting", () => {
  it.each([
    { theme: "light", surface: /--paper-sunken: hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)/ },
    { theme: "dark", surface: /--code-surface: hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)/ },
  ])("$themeのコードの文字は、面と4.5:1以上のコントラストを持つ", async ({ theme, surface }) => {
    const processor = await createMarkdownProcessor({ shikiConfig: codeHighlighting });
    const { code } = await processor.render(SAMPLES);
    const colors = new Set(
      [...code.matchAll(new RegExp(`--shiki-${theme}:(#[0-9a-f]{6})`, "gi"))].map(([, hex]) => hex),
    );

    expect(colors.size).toBeGreaterThan(4);
    const unreadable = [...colors].filter(
      (hex) => contrastOf(hexToChannels(hex), readSurface(surface)) < 4.5,
    );
    expect(unreadable).toEqual([]);
  });
});
