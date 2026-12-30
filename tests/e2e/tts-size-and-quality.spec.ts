import { expect, test } from "playwright/test";

const path = "/posts/llm/tts-size-and-quality/";

test("声を選んでからモデル名を開き、混ぜ直すと選択と答えを隠す", async ({ page }) => {
  await page.goto(path);
  const group = page.locator("#kome");
  const show = group.getByRole("button", { name: "声のモデルとサイズを見る" });
  await expect(show).toBeVisible();
  const figures = group.locator(".article-audio");
  const first = figures.first();
  await expect(group).not.toContainText(/Nano版|Micro版/);
  const choices = group.getByRole("group");
  await choices.nth(0).getByRole("button", { name: "A", exact: true }).click();
  await choices.nth(1).getByRole("button", { name: "B", exact: true }).click();
  await show.click();
  const answer = group.locator(".figure-status");
  await expect(answer).toContainText(/A.+版/);
  await expect(answer).toContainText(/B.+版/);
  const firstAnswer = await answer.innerText();
  await group.getByRole("button", { name: "混ぜ直す" }).click();
  await expect(group).not.toContainText(/Nano版|Micro版/);
  await expect(group.locator("[aria-pressed=true]")).toHaveCount(0);
  await expect(first.getByRole("button")).toHaveAccessibleName("再生: 米粒 A");
  await expect(first.getByRole("slider")).toHaveAccessibleName("再生位置: 米粒 A");
  await show.click();
  const model = firstAnswer.includes("A　Nano版") ? "Micro版" : "Nano版";
  await expect(answer).toContainText(`A　${model}`);
});

test("順に聴くとAからCまで一つずつ再生し、途中で止められる", async ({ page }) => {
  await page.goto(path);
  const group = page.locator("#welcome");
  const start = group.getByRole("button", { name: "順に聴く" });
  await expect(start).toBeVisible();
  await expect(group.locator(".article-audio__toggle")).toHaveCount(3);
  const clips = group.locator("audio");
  const heard = await group.evaluateHandle((element) => {
    const audios = Array.from(element.querySelectorAll("audio"));
    const playing: string[][] = [];
    for (const audio of audios) {
      audio.defaultPlaybackRate = 4;
      audio.playbackRate = 4;
      audio.addEventListener(
        "playing",
        () => {
          playing.push(
            audios.filter((a) => !a.paused).map((a) => a.getAttribute("aria-label") ?? ""),
          );
        },
        { once: true },
      );
    }
    return playing;
  });
  await start.click();
  await expect
    .poll(() => heard.jsonValue(), { timeout: 12000 })
    .toEqual([["おかえり A"], ["おかえり B"], ["おかえり C"]]);
  await expect(start).toBeVisible();

  await start.click();
  await group.getByRole("button", { name: "連続再生を止める" }).click();
  await expect(start).toBeVisible();
  expect(await clips.evaluateAll((els) => els.every((el) => (el as HTMLAudioElement).paused))).toBe(
    true,
  );
});

test("52文を同じ順番で比べ、モデルを替えても選んだ文を保つ", async ({ page }) => {
  await page.goto(path);
  const figure = page.locator("[data-tts-errors]");
  const slider = figure.getByRole("slider");
  await expect(slider).toBeVisible();
  await expect(figure).toContainText("お米を研ぐときは");
  await expect(figure.getByRole("img")).toHaveAccessibleName("誤り数は旧QR版で12件、QR版で0件");
  await slider.press("Home");
  await expect(figure).toContainText("お会計の際に");
  await expect(figure).toContainText("減った文は50文");
  await figure.getByRole("button", { name: "Nano版 → Micro版" }).click();
  await expect(figure).toContainText("お会計の際に");
  await expect(figure).toContainText("減った文は11文");
  await slider.press("End");
  await expect(figure).toContainText("この席、空いてますか？");
});

test("JavaScriptが無効でも12本の再生と答え合わせができる", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto(path);
    await expect(page.locator("[data-tts-listen] audio[controls]")).toHaveCount(12);
    const group = page.locator("#welcome");
    await expect(group.getByText(/3,098,528/)).toBeHidden();
    await group.locator("summary").click();
    await expect(group.getByText(/3,098,528/)).toBeVisible();
    await expect(page.locator("[data-tts-errors] img")).toBeVisible();
  } finally {
    await page.close();
  }
});
