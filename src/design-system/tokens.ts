import globalsCss from "@/styles/globals.css?raw";

type Theme = "light" | "dark";

/** 指定したセレクターのブロックに書かれた、CSS変数の名前と値 */
function readDeclarations(css: string, selector: string): ReadonlyMap<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = start === -1 ? "" : css.slice(start, css.indexOf("\n}", start));
  return new Map(
    Array.from(block.matchAll(/(--[\w-]+):\s*([^;]+);/g), ([, name = "", value = ""]) => [
      name,
      value,
    ]),
  );
}

/** CSSの文字列から、テーマごとのトークンの値を読む関数を作る */
export function createTokenReader(css: string) {
  const declarations = {
    light: readDeclarations(css, ":root"),
    dark: readDeclarations(css, ".dark"),
  };

  /** var()の参照をたどり、CSSに書かれた値を返す */
  return function readToken(name: string, theme: Theme = "light"): string {
    // ダークで上書きしないトークンは、:rootの値を引き継ぐ
    const value = declarations[theme].get(name) ?? declarations.light.get(name);
    if (value === undefined) throw new Error(`${name}の定義が見つかりません`);
    return value.replace(/var\((--[\w-]+)\)/g, (_, reference: string) =>
      readToken(reference, theme),
    );
  };
}

/**
 * globals.cssに書いたトークンの値を、ビルド時に読む。
 * ブラウザで読んで書き込むと、書き込んだときに標本の大きさが変わる。圧縮された表記になり、CSSに書いた値とも違って見える
 */
export const readToken = createTokenReader(globalsCss);
