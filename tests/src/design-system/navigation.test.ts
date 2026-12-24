import { describe, expect, it } from "vitest";

import {
  designSystemPages,
  getAdjacentChapters,
  getPageHeadings,
  isDesignSystemPage,
  legacySectionRoutes,
} from "@/design-system/navigation";

describe("isDesignSystemPage", () => {
  it.each([
    "https://kjr020.dev/design-system",
    "https://kjr020.dev/design-system/",
    "https://kjr020.dev/design-system/foundations/",
    "https://kjr020.dev/design-system/patterns#article-reading",
    "/design-system/components",
  ])("%s はカタログのページとして扱う", (url) => {
    expect(isDesignSystemPage(url)).toBe(true);
  });

  it.each([
    "https://kjr020.dev/",
    "https://kjr020.dev/posts/design-system/",
    "https://kjr020.dev/design-systems/",
    "https://kjr020.dev/tags/design-system/",
  ])("%s はカタログのページとして扱わない", (url) => {
    expect(isDesignSystemPage(url)).toBe(false);
  });
});

describe("getAdjacentChapters", () => {
  it("章の並び順で、前後の章を返す", () => {
    const { previous, next } = getAdjacentChapters("patterns");

    expect(previous?.id).toBe("components");
    expect(next?.id).toBe("content");
  });

  it("索引である概要は、最初の章の前の章にしない", () => {
    expect(getAdjacentChapters("foundations").previous).toBeUndefined();
  });

  it("最後の章には、次の章がない", () => {
    expect(getAdjacentChapters("governance").next).toBeUndefined();
  });
});

describe("getPageHeadings", () => {
  it("節をh2、項目をh3として、本文の順に並べる", () => {
    const headings = getPageHeadings("content");

    expect(headings[0]).toEqual({ id: "writing", text: "UIライティング", level: 2 });
    expect(headings.slice(1).every(({ level }) => level === 3)).toBe(true);
  });
});

describe("legacySectionRoutes", () => {
  it("ページを分ける前のアンカーを、その見出しがある章へ対応させる", () => {
    const hrefByHeading = new Map(
      designSystemPages.flatMap(({ id, href }) =>
        getPageHeadings(id).map((heading) => [heading.id, href] as const),
      ),
    );

    for (const [section, href] of Object.entries(legacySectionRoutes)) {
      // 見出しをなくしたアンカーは、移動先の章だけを保つ
      if (hrefByHeading.has(section)) expect(href, section).toBe(hrefByHeading.get(section));
    }
  });
});
