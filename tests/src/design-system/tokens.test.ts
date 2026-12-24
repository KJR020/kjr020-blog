import { describe, expect, it } from "vitest";

import { createTokenReader } from "@/design-system/tokens";

const readToken = createTokenReader(`
:root {
  --paper: hsl(0 0% 100%);
  --background: var(--paper); /* 面 */
  --card: var(--background);
  --phi-1: 1.618rem; /* φ¹ */
  --phi-10: 123rem;
}

.dark {
  --paper: hsl(225 12% 7%);
}

@theme inline {
  --color-background: var(--background);
}
`);

describe("createTokenReader", () => {
  it("CSSに書かれた値を、そのままの表記で返す", () => {
    expect(readToken("--phi-1")).toBe("1.618rem");
  });

  it("ほかのトークンを参照する値は、参照の先の値を返す", () => {
    expect(readToken("--card")).toBe("hsl(0 0% 100%)");
  });

  it("参照の先がダークで変わる場合は、ダークの値を返す", () => {
    expect(readToken("--card", "dark")).toBe("hsl(225 12% 7%)");
  });

  it("ダークで上書きしない値は、ライトの値を返す", () => {
    expect(readToken("--phi-1", "dark")).toBe("1.618rem");
  });

  it.each([
    "--unknown",
    "--color-background",
  ])("%s のように、テーマのブロックに定義がない名前は、エラーにする", (name) => {
    expect(() => readToken(name)).toThrow(`${name}の定義が見つかりません`);
  });
});
