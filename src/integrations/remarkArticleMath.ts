import katex from "katex";

type MdastNode = {
  type: string;
  value?: string;
  meta?: string | null;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: MdastNode[];
};

type Manuscript = {
  value: unknown;
  data: { astro?: { frontmatter?: Record<string, unknown> } };
};

/** 支援技術向けのMathMLに、KaTeXが添えるTeXの原文 */
const TEX_SOURCE = /<annotation[^>]*>[^<]*<\/annotation>/;
/** `\%`と書いていない`%`。TeXでは、ここから行末までが注釈として消える */
const COMMENT_START = /(?<!\\)(?:\\\\)*%/;
/** 複数行の式を閉じる、`$$`だけの行。引用の中では、行の先頭に`>`が付く */
const CLOSING_FENCE = /\n[\s>]*\$\$+\s*$/;
const MAX_QUOTE_LENGTH = 80;

/** TeXの式を、記事に置くHTMLに変換する。`displayMode`では、独立した行の式として枠で囲む */
export function renderFormula(tex: string, { displayMode }: { displayMode: boolean }): string {
  if (COMMENT_START.test(tex)) {
    throw new Error("%から行末までは、TeXの注釈として消えます。文字の%は\\%と書いてください");
  }

  const html = katex
    .renderToString(tex, {
      displayMode,
      // 囲まずに書いた和文は、金額の$や閉じ忘れた$$で、本文を式として読んだものとみなす
      strict: (code) => (code === "unicodeTextInMathMode" ? "error" : "warn"),
      // 許可していない命令は、既定では名前が赤い文字で描かれる
      trust: ({ command }) => {
        throw new Error(`${command}は使えません`);
      },
    })
    // 同じ式がMathML、TeXの原文、見た目用のHTMLの3つで出力される。検索と読み上げにはMathMLだけを使う
    .replace(TEX_SOURCE, "")
    .replace('class="katex-html"', 'class="katex-html" data-pagefind-ignore');
  if (!displayMode) return html;

  // 長い式を横に動かす枠。WebKitではtabindexがないとTabキーで移れないため、コードの枠と同じように付ける
  return `<div class="article-math" tabindex="0" data-pagefind-ignore>${html}</div>`;
}

/** 原稿に書かれたままの文字。囲んだ`$`も含む */
function writtenText({ position }: MdastNode, manuscript: string): string {
  return manuscript.slice(position?.start.offset, position?.end.offset);
}

function formulaError(written: string, reason: string, cause?: unknown): Error {
  const message = [
    `数式を変換できません: ${written.slice(0, MAX_QUOTE_LENGTH)}`,
    reason,
    "数式ではない$は\\$と書き、数式の中の和文は\\text{}で囲んでください",
  ].join("\n");
  return new Error(message, { cause });
}

/** 段落が`$$…$$`だけなら、その式を返す。1行で書くと、remark-mathは文の途中の式として読む */
function findSoleDisplayFormula(node: MdastNode, manuscript: string): MdastNode | undefined {
  if (node.type !== "paragraph") return undefined;
  const [formula, ...rest] =
    node.children?.filter(({ type, value }) => type !== "text" || value?.trim()) ?? [];
  if (formula?.type !== "inlineMath" || rest.length > 0) return undefined;
  return writtenText(formula, manuscript).startsWith("$$") ? formula : undefined;
}

/** 開く`$$`と同じ行に書いた式は、読まれずに消える。`$$`を閉じ忘れると、続きの本文まで式になる */
function assertFenced(formula: MdastNode, manuscript: string): void {
  const written = writtenText(formula, manuscript);
  if (formula.meta || !CLOSING_FENCE.test(written)) {
    throw formulaError(written, "複数行の式は、$$だけの行で始め、$$だけの行で終えてください");
  }
}

/** `$5/$25`や`5$/25$`のように、金額の`$`どうしに挟まれた部分を式として描かない */
function assertNotPrice(formula: MdastNode, manuscript: string): void {
  const written = writtenText(formula, manuscript);
  if (written.startsWith("$$")) return;

  const before = manuscript.charAt((formula.position?.start.offset ?? 0) - 1);
  const after = manuscript.charAt(formula.position?.end.offset ?? manuscript.length);
  if (/^\$\s|\s\$$/.test(written) || /\d/.test(before + after)) {
    throw formulaError(written, "$の内側に空白があるか、外側に数字が続いています");
  }
}

function toFormulaHtml(node: MdastNode, manuscript: string): string | undefined {
  const display = node.type === "math" ? node : findSoleDisplayFormula(node, manuscript);
  const formula = display ?? (node.type === "inlineMath" ? node : undefined);
  if (!formula) return undefined;

  if (node.type === "math") assertFenced(node, manuscript);
  if (!display) assertNotPrice(formula, manuscript);
  try {
    return renderFormula(formula.value ?? "", { displayMode: display !== undefined });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw formulaError(writtenText(formula, manuscript), reason, error);
  }
}

/**
 * 記事内のTeXの数式を、KaTeXでHTMLに変換するremarkプラグイン。remark-mathが読み取った式を使う。
 *
 * 数式のCSSと書体を数式のある記事でだけ読み込めるよう、frontmatterに`hasMath`を書き込む。
 * 数式として読めない書き方があれば、記号のまま公開しないよう、変換を止める。
 */
export function remarkArticleMath() {
  return (tree: MdastNode, file: Manuscript): void => {
    const manuscript = String(file.value);

    function replaceFormulas(parent: MdastNode, isInHeading: boolean): void {
      parent.children = parent.children?.map((node) => {
        const html = toFormulaHtml(node, manuscript);
        if (html === undefined) {
          replaceFormulas(node, isInHeading || node.type === "heading");
          return node;
        }
        if (isInHeading) {
          throw formulaError(
            writtenText(node, manuscript),
            "見出しには数式を書けません。目次は文字だけで作るため、式の形が失われます",
          );
        }
        if (file.data.astro?.frontmatter) file.data.astro.frontmatter.hasMath = true;
        return { type: "html", value: html };
      });
    }

    replaceFormulas(tree, false);
  };
}
