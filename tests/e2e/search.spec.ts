import { expect, type Page, test } from "playwright/test";

/** 検索にかかる時間を語ごとに決め、語と同じ題名の記事を1件返す */
async function openSearchWithDelays(page: Page, delays: Record<string, number>) {
  await page.route("**/pagefind/pagefind.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const delays = ${JSON.stringify(delays)};
        export async function search(query) {
          await new Promise((resolve) => setTimeout(resolve, delays[query] ?? 0));
          if (!(query in delays)) return { results: [] };
          const data = { url: "/posts", meta: { title: query }, content: query, excerpt: query };
          return { results: [{ data: async () => data }] };
        }
      `,
    }),
  );
  await page.goto("/?search=open");
  const dialog = page.locator("dialog.command-palette-dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

test("検索が終わるまで、結果がないと表示しない", async ({ page }) => {
  const dialog = await openSearchWithDelays(page, { デッドロック: 300 });
  const list = dialog.getByRole("listbox");

  // 一瞬だけ出る表示も拾えるよう、変わるたびに記録する
  const shownTexts = await list.evaluateHandle((element) => {
    const texts: string[] = [];
    new MutationObserver(() => texts.push(element.textContent ?? "")).observe(element, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return texts;
  });
  await dialog.getByRole("combobox").fill("デッドロック");
  await expect(dialog.getByRole("option")).toContainText("デッドロック");

  const texts = await shownTexts.jsonValue();
  expect(texts[0]).toBe("検索しています…");
  expect(texts).not.toContain("検索結果が見つかりませんでした");

  await dialog.getByRole("combobox").fill("記事にない語");
  await expect(list).toHaveText("検索結果が見つかりませんでした");
});

test("遅れて届いた前の語の結果で、いまの語の結果を上書きしない", async ({ page }) => {
  const dialog = await openSearchWithDelays(page, { 遅い語: 1_500, 速い語: 0 });
  const input = dialog.getByRole("combobox");

  await input.fill("遅い語");
  // 入力が止まってから検索を始めるまでの0.2秒を過ぎ、遅い検索が始まってから次を入力する
  await page.waitForTimeout(500);
  await input.fill("速い語");
  await expect(dialog.getByRole("option")).toContainText("速い語");

  await page.waitForTimeout(1_500);
  await expect(dialog.getByRole("option")).toContainText("速い語");
});
