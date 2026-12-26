import { expect, type Locator, type Page, test } from "playwright/test";
import { measureContrast, readPixels } from "./helpers/pixels";

const audioPath = "/posts/__test/audio";

type Point = { x: number; y: number };

/** 音声を読み込んで波形を描き終えるまで待ち、その音声の図を返す */
async function openAudio(page: Page, name: string): Promise<Locator> {
  await page.goto(audioPath);
  const figure = page.getByRole("figure", { name, exact: true });
  await expect(waveformOf(figure)).toHaveAttribute("data-waveform", "loaded");
  // 描き始めの動きが終わるまで待つ
  await waveformOf(figure).evaluate((waveform) =>
    Promise.all(waveform.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
  await figure.scrollIntoViewIfNeeded();
  return figure;
}

function waveformOf(figure: Locator): Locator {
  return figure.locator(".article-audio__track");
}

function currentTimeOf(figure: Locator): Promise<number> {
  return figure.locator("audio").evaluate((audio: HTMLAudioElement) => audio.currentTime);
}

/** ボタンの表示が切り替わるのを待たずに、再生を始めていないことを確かめるときに使う */
function isPaused(figure: Locator): Promise<boolean> {
  return figure.locator("audio").evaluate((audio: HTMLAudioElement) => audio.paused);
}

async function boxOf(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("要素が表示されていません");
  return box;
}

test("ボタンを押すと鳴り始め、もう一度押すと、その位置で止まる", async ({ page }) => {
  const figure = await openAudio(page, "ゆっくり");

  await figure.getByRole("button", { name: "再生: ゆっくり" }).click();
  await expect(figure.getByText(/^0:0\d \/ 0:06$/)).toBeVisible();
  await figure.getByRole("button", { name: "一時停止: ゆっくり" }).click();

  const stoppedAt = await currentTimeOf(figure);
  expect(stoppedAt).toBeGreaterThan(0);
  await expect(figure.getByRole("button", { name: "再生: ゆっくり" })).toBeVisible();
  expect(await currentTimeOf(figure)).toBe(stoppedAt);
});

test("波形の途中を押すと、その位置から鳴らす", async ({ page }) => {
  const figure = await openAudio(page, "ゆっくり");
  const { width, height } = await boxOf(waveformOf(figure));

  await waveformOf(figure).click({ position: { x: width / 2, y: height / 2 } });

  await expect(figure.getByRole("button", { name: "一時停止: ゆっくり" })).toBeVisible();
  // 6.6秒の音声の中央
  expect(await currentTimeOf(figure)).toBeGreaterThan(3.2);
});

test("読み込みを終える前に鳴らした音声も、波形の途中を押すと、その位置から鳴らす", async ({
  page,
}) => {
  let finishLoading = () => {};
  const loading = new Promise<void>((resolve) => {
    finishLoading = resolve;
  });
  // 本番のサーバーと同じく、Rangeリクエストにもファイル全体を返す
  await page.route("**/audio/design-system/slow-speed.mp3", async (route) => {
    const response = await route.fetch();
    const body = await response.body();
    if (route.request().resourceType() === "fetch") await loading;
    await route.fulfill({ status: 200, contentType: "audio/mpeg", body });
  });
  await page.goto(audioPath);
  const figure = page.getByRole("figure", { name: "ゆっくり", exact: true });
  await figure.getByRole("button", { name: "再生: ゆっくり" }).click();
  await expect.poll(() => currentTimeOf(figure)).toBeGreaterThan(0);
  finishLoading();
  await expect(waveformOf(figure)).toHaveAttribute("data-waveform", "loaded");

  const { width, height } = await boxOf(waveformOf(figure));
  await waveformOf(figure).click({ position: { x: width / 2, y: height / 2 } });

  await expect(figure).toHaveAttribute("data-status", "playing");
  // 6.6秒の音声の中央
  expect(await currentTimeOf(figure)).toBeGreaterThan(3.2);
});

test("波形をなぞると位置が動き、右端まで動かして離しても、最初から鳴り直さない", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "指の操作は、縦のスクロールの検証で確かめる");
  const figure = await openAudio(page, "標準の速さ");
  const { x, y, width } = await boxOf(waveformOf(figure));

  await page.mouse.move(x + 1, y + 10);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + 10);
  await expect(figure.getByText("0:02 / 0:04")).toBeVisible();
  await page.mouse.move(x + width + 40, y + 10);
  await page.mouse.up();

  await expect(figure.getByText("0:04 / 0:04")).toBeVisible();
  expect(await isPaused(figure)).toBe(true);
});

test("波形の上から指で縦にスクロールしても、再生位置は変わらない", async ({
  context,
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "指で操作する端末だけで起きる");
  const figure = await openAudio(page, "標準の速さ");
  const { x, y, width, height } = await boxOf(waveformOf(figure));
  const scrollBefore = await page.evaluate(() => window.scrollY);
  const client = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: Point[]) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  const start = { x: x + width / 2, y: y + height / 2 };

  // 横に少しずれながら、上へ払う
  await touch("touchStart", [start]);
  for (let step = 1; step <= 10; step++) {
    await touch("touchMove", [{ x: start.x + step * 4, y: start.y - step * 20 }]);
  }
  await touch("touchEnd", []);

  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore);
  expect(await currentTimeOf(figure)).toBe(0);
  expect(await isPaused(figure)).toBe(true);
});

for (const width of [320, 1280]) {
  test(`幅${width}pxの画面で、名前や時間の長さが違っても波形の両端が揃い、画面からはみ出さない`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    const figure = await openAudio(page, "ゆっくり");
    // 位置を進めると、時間の文字が増える
    await figure.getByRole("slider").fill("50");

    const edges = await page.locator(".article-audio__track").evaluateAll((waveforms) =>
      waveforms.map((waveform) => {
        const { left, right } = waveform.getBoundingClientRect();
        return `${Math.round(left)}-${Math.round(right)}`;
      }),
    );
    expect(edges).toHaveLength(3);
    expect(new Set(edges).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`${colorScheme}で、聴いた部分を濃く塗り、まだ聴いていない部分も背景と3:1以上のコントラストを保つ`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    const figure = await openAudio(page, "標準の速さ");
    // 鳴らさずに、中央まで進める
    await figure.getByRole("slider").fill("50");
    const { x, y, width, height } = await boxOf(waveformOf(figure));

    // 波形の中央の線は、無音の部分でも描かれる
    const rows = await readPixels(page, { x, y, width, height });
    const center = rows[Math.floor(rows.length / 2)];
    const background = rows[0][0];
    const heard = measureContrast(center[Math.floor(width / 4)], background);
    const unheard = measureContrast(center[Math.floor((width * 3) / 4)], background);

    expect(unheard).toBeGreaterThanOrEqual(3);
    expect(heard).toBeGreaterThan(unheard);
  });
}
