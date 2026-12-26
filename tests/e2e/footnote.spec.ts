import { expect, test } from "playwright/test";

test.describe("記事脚注スタイル", () => {
  test("GFM脚注が記事デザインに馴染むスタイルで表示される", async ({ page }) => {
    await page.goto("/posts/__test/article");

    const footnotes = page.locator(".prose [data-footnotes]");
    await expect(footnotes).toBeVisible();

    const label = footnotes.locator("#footnote-label");
    await expect(label).toHaveText("脚注");
    await expect(label).toBeVisible();

    const labelStyles = await label.evaluate((element) => {
      const styles = getComputedStyle(element);
      const iconStyles = getComputedStyle(element, "::before");

      return {
        display: styles.display,
        iconBackgroundColor: iconStyles.backgroundColor,
        iconBorderRadius: iconStyles.borderRadius,
        iconContent: iconStyles.content,
        iconFontSize: iconStyles.fontSize,
        position: styles.position,
      };
    });
    expect(labelStyles.display).toBe("flex");
    expect(labelStyles.iconBackgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(labelStyles.iconBorderRadius).toBe("0px");
    expect(labelStyles.iconContent).toBe('"※"');
    expect(Number.parseFloat(labelStyles.iconFontSize)).toBeGreaterThanOrEqual(20);
    expect(labelStyles.position).not.toBe("absolute");

    const sectionStyles = await footnotes.evaluate((element) => {
      const styles = getComputedStyle(element);

      return {
        borderTopStyle: styles.borderTopStyle,
        borderTopWidth: styles.borderTopWidth,
      };
    });
    expect(sectionStyles.borderTopStyle).toBe("solid");
    expect(Number.parseFloat(sectionStyles.borderTopWidth)).toBeGreaterThan(0);

    const reference = page.locator(".prose [data-footnote-ref]").first();
    await expect(reference).toBeVisible();

    const referenceStyles = await reference.evaluate((element) => {
      const styles = getComputedStyle(element);

      return {
        backgroundColor: styles.backgroundColor,
        borderRadius: styles.borderRadius,
        display: styles.display,
        fontSize: styles.fontSize,
        fontWeight: styles.fontWeight,
        prefix: getComputedStyle(element, "::before").content,
        suffix: getComputedStyle(element, "::after").content,
        textDecorationLine: styles.textDecorationLine,
      };
    });
    expect(referenceStyles.display).toBe("inline-flex");
    expect(referenceStyles.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(Number.parseFloat(referenceStyles.borderRadius)).toBeGreaterThan(0);
    expect(Number.parseFloat(referenceStyles.borderRadius)).toBeLessThan(8);
    expect(Number.parseFloat(referenceStyles.fontSize)).toBeGreaterThan(12);
    expect(referenceStyles.fontWeight).toBe("500");
    expect(referenceStyles.prefix).toBe('"["');
    expect(referenceStyles.suffix).toBe('"]"');
    expect(referenceStyles.textDecorationLine).toBe("none");

    const backReference = footnotes.locator("[data-footnote-backref]").first();
    await expect(backReference).toBeVisible();

    const backReferenceStyles = await backReference.evaluate((element) => {
      const styles = getComputedStyle(element);

      return {
        borderTopStyle: styles.borderTopStyle,
        backgroundColor: styles.backgroundColor,
        display: styles.display,
        fontWeight: getComputedStyle(element, "::before").fontWeight,
        symbol: getComputedStyle(element, "::before").content,
      };
    });
    expect(backReferenceStyles.display).toBe("inline-flex");
    expect(backReferenceStyles.borderTopStyle).toBe("none");
    expect(backReferenceStyles.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(backReferenceStyles.fontWeight).toBe("500");
    expect(backReferenceStyles.symbol).toContain("↩");
  });

  test("脚注内容を参照位置で確認し、戻る操作ではプレビューを開かない", async ({ page }) => {
    await page.goto("/posts/__test/article");

    const reference = page.locator(".prose [data-footnote-ref]").first();
    const referenceWrapper = reference.locator("xpath=..");
    const preview = referenceWrapper.locator('[role="tooltip"]');

    await expect(referenceWrapper).toHaveAttribute("id", "user-content-fnref-fixture");
    await expect(reference).not.toHaveAttribute("id", /.+/);
    await reference.hover();
    await expect(preview).toBeVisible();
    await expect(preview).toContainText("固定fixtureに含めた脚注の説明です");

    await reference.click();
    const backReference = page.locator(".prose [data-footnote-backref]").first();
    await backReference.click();

    await expect(page).toHaveURL(/#user-content-fnref-fixture$/);
    await expect(preview).toBeHidden();
  });

  for (const [position, textAlign] of [
    ["左", "left"],
    ["右", "right"],
  ] as const) {
    test(`狭い画面の${position}端にある脚注のプレビューを、画面の余白の内側に収める`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto("/posts/__test/article");

      const reference = page.locator(".prose [data-footnote-ref]").first();
      const wrapper = reference.locator("xpath=..");
      // 参照だけの段落にして、行の端へ寄せる
      await wrapper.evaluate((element, align) => {
        const paragraph = document.createElement("p");
        paragraph.style.textAlign = align;
        element.closest("p")?.after(paragraph);
        paragraph.append(element);
      }, textAlign);
      await reference.focus();

      const preview = wrapper.locator('[role="tooltip"]');
      await expect(preview).toBeVisible();
      await expect
        .poll(() => preview.evaluate((element) => element.getBoundingClientRect().left))
        .toBeGreaterThanOrEqual(15.5);
      await expect
        .poll(() => preview.evaluate((element) => element.getBoundingClientRect().right))
        .toBeLessThanOrEqual(304.5);
    });
  }

  for (const { place, distance, side } of [
    { place: "中ほど", distance: 300, side: "下" },
    { place: "下端", distance: 60, side: "上" },
  ] as const) {
    test(`画面の${place}にある脚注のプレビューは、番号の${side}に表示する`, async ({ page }) => {
      await page.goto("/posts/__test/article");
      const reference = page.locator(".prose [data-footnote-ref]").first();
      // 番号の下端から画面の下端までの距離を決める
      await reference.evaluate((element, rest) => {
        const { bottom } = element.getBoundingClientRect();
        window.scrollBy({ top: bottom - window.innerHeight + rest, behavior: "instant" });
        element.focus({ preventScroll: true });
      }, distance);

      const preview = reference.locator("xpath=..").locator('[role="tooltip"]');
      await expect(preview).toBeVisible();
      const [referenceBox, previewBox] = await Promise.all([
        reference.boundingBox(),
        preview.boundingBox(),
      ]);
      if (!referenceBox || !previewBox) throw new Error("脚注の番号かプレビューがありません");

      if (side === "下") {
        expect(previewBox.y).toBeGreaterThanOrEqual(referenceBox.y + referenceBox.height);
      } else {
        expect(previewBox.y + previewBox.height).toBeLessThanOrEqual(referenceBox.y);
      }
    });
  }

  test("横に動かせる表の中の脚注も、プレビューの全体を表示する", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/posts/__test/article");
    const scroller = page.locator(".article-table__scroll").first();
    // 表の右下の端のセルへ脚注を移し、はみ出しやすい位置にする
    const reference = page.locator(".prose [data-footnote-ref]").first();
    await reference.locator("xpath=..").evaluate((element) => {
      [...document.querySelectorAll(".article-table__scroll td")].at(-1)?.append(element);
    });

    // 閉じたプレビューが表の幅を押し広げると、動かす必要のない表に矢印が付く
    const hiddenWidth = await scroller.evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(hiddenWidth).toBeLessThanOrEqual(1);
    await expect(page.locator(".article-table .scroll-hint").first()).toBeHidden();

    await reference.focus();
    const preview = reference.locator("xpath=..").locator('[role="tooltip"]');
    await expect(preview).toBeVisible();
    await expect(preview).toHaveCSS("opacity", "1");
    // 四隅のすぐ内側で、いちばん手前に描かれているのがプレビュー自身か
    const uncovered = await preview.evaluate((element) => {
      element.style.pointerEvents = "auto";
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const xs = [left + 12, right - 12];
      const ys = [top + 4, bottom - 4];
      return xs.flatMap((x) => ys.map((y) => element.contains(document.elementFromPoint(x, y))));
    });
    expect(uncovered).toEqual([true, true, true, true]);

    await reference.blur();
    await expect(preview).toBeHidden();
  });

  test("開いたまま画面の幅を変えても、プレビューを番号のそばに置く", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/posts/__test/article");
    const reference = page.locator(".prose [data-footnote-ref]").first();
    await reference.focus();
    const preview = reference.locator("xpath=..").locator('[role="tooltip"]');
    await expect(preview).toHaveCSS("opacity", "1");

    await page.setViewportSize({ width: 375, height: 800 });
    await expect(async () => {
      const mark = await reference.boundingBox();
      const box = await preview.boundingBox();
      if (!mark || !box) throw new Error("番号かプレビューが表示されていない");
      expect(box.x).toBeGreaterThanOrEqual(15);
      expect(box.x + box.width).toBeLessThanOrEqual(361);
      const gap = box.y > mark.y ? box.y - (mark.y + mark.height) : mark.y - (box.y + box.height);
      expect(gap).toBeCloseTo(8, 0);
    }).toPass({ timeout: 3_000 });
  });

  test("Popoverに対応しないブラウザでも、番号にフォーカスしてエラーを出さない", async ({
    page,
  }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.addInitScript(() => Reflect.deleteProperty(HTMLElement.prototype, "togglePopover"));
    await page.goto("/posts/__test/article");
    const reference = page.locator(".prose [data-footnote-ref]").first();
    await expect(reference.locator("xpath=..").locator('[role="tooltip"]')).toBeAttached();

    await reference.focus();
    await reference.blur();

    expect(errors).toEqual([]);
  });

  test("脚注の番号を、直前の文字と同じ行に置く", async ({ page }) => {
    await page.goto("/posts/__test/article/");
    const anchor = page.locator(".footnote-anchor").first();
    await expect(anchor).toContainText("す");

    for (let width = 320; width <= 460; width += 10) {
      await page.setViewportSize({ width, height: 700 });
      const isOnOneLine = await anchor.evaluate((element) => {
        const character = document.createRange();
        character.selectNodeContents(element.firstChild as Node);
        const number = element.querySelector("[data-footnote-ref]") as Element;
        return character.getBoundingClientRect().right <= number.getBoundingClientRect().left + 1;
      });
      expect(isOnOneLine, `幅${width}px`).toBe(true);
    }
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`${colorScheme}の脚注のプレビューを、濃い罫線で本文と分ける`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/posts/__test/article");

      const colors = await page
        .locator(".footnote-preview")
        .first()
        .evaluate((element) => {
          const probe = document.body.appendChild(document.createElement("i"));
          probe.style.color = "var(--border-strong)";
          probe.style.backgroundColor = "var(--background)";
          const { color: strong, backgroundColor: page } = getComputedStyle(probe);
          const { borderTopColor: border, backgroundColor: surface } = getComputedStyle(element);
          return { strong, page, border, surface };
        });
      expect(colors.border).toBe(colors.strong);
      if (colorScheme === "dark") expect(colors.surface).not.toBe(colors.page);
    });
  }
});
