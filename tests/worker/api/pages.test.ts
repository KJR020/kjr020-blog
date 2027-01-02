/** @vitest-environment node */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handlePagesRequest } from "../../../worker/api/pages";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function mockSuccessfulScrapboxFetch() {
  return vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        projectName: "KJR020",
        skip: 0,
        limit: 100,
        count: 1,
        pages: [
          {
            id: "p1",
            title: "page-1",
            image: null,
            descriptions: ["desc"],
            updated: 1_700_000_000,
            created: 1_700_000_000,
            views: 10,
            linked: 2,
            linesCount: 20,
            pin: 0,
          },
        ],
      }),
      { status: 200 },
    ),
  );
}

function createArgs(
  project: string,
  options?: { origin?: string; scrapboxSid?: string; url?: string },
) {
  const headers = new Headers();
  if (options?.origin) headers.set("Origin", options.origin);
  const url = options?.url ?? `https://kjr020.dev/api/pages/${project}`;
  return {
    request: new Request(url, { headers }),
    // biome-ignore lint/suspicious/noExplicitAny: minimum Env for testing
    env: { SCRAPBOX_SID: options?.scrapboxSid ?? "test-sid" } as any,
    // biome-ignore lint/suspicious/noExplicitAny: minimum ExecutionContext for testing
    exec: { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as any,
    project,
  };
}

/** Worker のルーティングを経由せず、API ハンドラを直接呼ぶ。 */
function callHandler(args: ReturnType<typeof createArgs>) {
  return handlePagesRequest(args.request, args.env, args.exec, args.project);
}

/** 応答を返したあとに続く処理（共有キャッシュへの保存と取り直し）が終わるまで待つ。 */
async function waitForBackground(args: ReturnType<typeof createArgs>) {
  await Promise.all(args.exec.waitUntil.mock.calls.map(([task]: [Promise<unknown>]) => task));
}

/** 1人がAPIを呼び、応答のあとに続く処理まで終わらせる。 */
async function visit() {
  const args = createArgs("KJR020");
  const response = await callHandler(args);
  await waitForBackground(args);
  return response;
}

function upstreamPages(title: string) {
  return Response.json({
    pages: [{ id: "p1", title, image: null, descriptions: [], updated: 1_700_000_000 }],
  });
}

async function readTitles(response: Response) {
  const pages: { title: string }[] = await response.json();
  return pages.map((page) => page.title);
}

/**
 * 保存した応答を取り出せるCache API。本番ドメインと同じく、取り出すときにmax-ageを4時間へ延ばす。
 * 保存期間は再現しない。1日で消えることは`pnpm test:cache`で確かめる。
 */
function createMemoryCache() {
  const entries = new Map<string, Response>();
  return {
    match: vi.fn(async (key: Request) => {
      const cached = entries.get(key.url)?.clone();
      cached?.headers.set("Cache-Control", "public, max-age=14400");
      return cached;
    }),
    put: vi.fn(async (key: Request, response: Response) => {
      entries.set(key.url, response);
    }),
  };
}

describe("GET /api/pages/:project", () => {
  describe("共有キャッシュ", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
    });

    it("一覧がない場合、上流から取得して返し、固定のキーで1日のあいだ保存する", async () => {
      const cache = createMemoryCache();
      vi.stubGlobal("caches", { default: cache });
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(upstreamPages("最初の一覧")));
      const args = createArgs("KJR020", {
        url: "https://preview.example.dev/api/pages/KJR020?limit=1&unknown=x",
      });

      const response = await callHandler(args);
      await waitForBackground(args);

      expect(response.status).toBe(200);
      expect(await readTitles(response)).toEqual(["最初の一覧"]);
      const [key, stored] = cache.put.mock.calls[0];
      expect(key.url).toBe("https://preview.example.dev/api/pages/KJR020?limit=100");
      expect(stored.headers.get("Cache-Control")).toBe("public, s-maxage=86400");
      expect(args.exec.waitUntil).toHaveBeenCalledTimes(1);
    });

    it("一覧がないときに2つのリクエストが重なった場合、どちらにも上流から取得した一覧を返し、次からは上流へ接続せずに返す", async () => {
      vi.stubGlobal("caches", { default: createMemoryCache() });
      let respond: () => void = () => {};
      const upstreamReady = new Promise<void>((resolve) => {
        respond = resolve;
      });
      const fetchMock = vi.fn(async () => {
        await upstreamReady;
        return upstreamPages("最初の一覧");
      });
      vi.stubGlobal("fetch", fetchMock);

      const overlapping = [createArgs("KJR020"), createArgs("KJR020")];
      const pending = overlapping.map((args) => callHandler(args));
      // 上流が応答するまで一覧は保存されない。両方の読み取りを先に終わらせ、どちらもMISSにする。
      await vi.advanceTimersByTimeAsync(0);
      respond();
      const responses = await Promise.all(pending);
      await Promise.all(overlapping.map((args) => waitForBackground(args)));

      expect(responses.map((response) => response.status)).toEqual([200, 200]);
      expect(await Promise.all(responses.map(readTitles))).toEqual([
        ["最初の一覧"],
        ["最初の一覧"],
      ]);

      fetchMock.mockClear();
      expect(await readTitles(await visit())).toEqual(["最初の一覧"]);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("取得から600秒たっていない一覧がある場合、上流へ接続せずに返す", async () => {
      vi.stubGlobal("caches", { default: createMemoryCache() });
      const fetchMock = vi.fn().mockResolvedValue(upstreamPages("最初の一覧"));
      vi.stubGlobal("fetch", fetchMock);
      await visit();
      vi.advanceTimersByTime(599_000);

      expect(await readTitles(await visit())).toEqual(["最初の一覧"]);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("取得から600秒たった一覧がある場合、上流を待たずに返し、次からは取り直した一覧を返す", async () => {
      vi.stubGlobal("caches", { default: createMemoryCache() });
      let respond: (response: Response) => void = () => {};
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(upstreamPages("最初の一覧"))
        .mockReturnValueOnce(
          new Promise<Response>((resolve) => {
            respond = resolve;
          }),
        );
      vi.stubGlobal("fetch", fetchMock);
      await visit();
      vi.advanceTimersByTime(600_000);

      const args = createArgs("KJR020");
      const beforeUpstreamResponds = await callHandler(args);
      expect(await readTitles(beforeUpstreamResponds)).toEqual(["最初の一覧"]);

      respond(upstreamPages("取り直した一覧"));
      await waitForBackground(args);
      expect(await readTitles(await visit())).toEqual(["取り直した一覧"]);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("取り直しに失敗した場合、保存済みの一覧を返し続け、失敗を記録する", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.stubGlobal("caches", { default: createMemoryCache() });
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValueOnce(upstreamPages("最初の一覧"))
          .mockImplementation(async () => new Response("Unauthorized", { status: 401 })),
      );
      await visit();
      vi.advanceTimersByTime(600_000);

      expect(await readTitles(await visit())).toEqual(["最初の一覧"]);
      expect(await readTitles(await visit())).toEqual(["最初の一覧"]);
      expect(JSON.parse(consoleError.mock.calls[0][0])).toMatchObject({
        type: "auth_expired",
        upstream_status: 401,
      });
    });

    it.each([
      { elapsedSeconds: 58 },
      { elapsedSeconds: 10_800 },
    ])("$elapsedSeconds秒前の一覧を返す場合、ブラウザには300秒の再利用期間と取得からの秒数を伝える", async ({
      elapsedSeconds,
    }) => {
      vi.stubGlobal("caches", { default: createMemoryCache() });
      vi.stubGlobal(
        "fetch",
        vi.fn().mockImplementation(async () => upstreamPages("最初の一覧")),
      );
      await visit();
      vi.advanceTimersByTime(elapsedSeconds * 1000);

      expect(Object.fromEntries((await visit()).headers)).toEqual({
        "content-type": "application/json",
        "cache-control": "public, max-age=300",
        age: String(elapsedSeconds),
      });
    });

    it("読み取りに失敗した場合、上流から取得した一覧を返す", async () => {
      vi.stubGlobal("caches", {
        default: {
          match: vi.fn().mockRejectedValue(new Error("cache unavailable")),
          put: vi.fn().mockResolvedValue(undefined),
        },
      });
      const fetchMock = mockSuccessfulScrapboxFetch();
      vi.stubGlobal("fetch", fetchMock);

      expect((await visit()).status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("保存に失敗した場合も、上流から取得した一覧を返す", async () => {
      vi.stubGlobal("caches", {
        default: {
          match: vi.fn().mockResolvedValue(undefined),
          put: vi.fn().mockImplementation(() => {
            throw new Error("write unavailable");
          }),
        },
      });
      vi.stubGlobal("fetch", mockSuccessfulScrapboxFetch());

      expect((await visit()).status).toBe(200);
    });
  });

  it("KJR020以外の有効なprojectを400で拒否し、上流へ接続しない", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await callHandler(createArgs("other-project"));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("入力queryを無視し、上流にはlimit=100だけを送る", async () => {
    const fetchMock = mockSuccessfulScrapboxFetch();
    vi.stubGlobal("fetch", fetchMock);
    const res = await callHandler(
      createArgs("KJR020", {
        url: "https://kjr020.pages.dev/api/pages/KJR020?limit=1&skip=5",
      }),
    );
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls[0][0]).toBe("https://scrapbox.io/api/pages/KJR020?limit=100");
  });
  it("不正なプロジェクト名 (path traversal) を 400 で拒否する", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const args = createArgs("../../users");
    const res = await callHandler(args);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid project name" });
  });

  it("URL エンコードされたパストラバーサル (%2e%2e%2f) を 400 で拒否する", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const args = createArgs("%2e%2e%2fetc");
    const res = await callHandler(args);
    expect(res.status).toBe(400);
  });

  it("制御文字入りのプロジェクト名を 400 で拒否する", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const args = createArgs("abc\ndef");
    const res = await callHandler(args);
    expect(res.status).toBe(400);
  });

  it("極端に長いプロジェクト名 (10KB) を 400 で拒否する", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const args = createArgs("a".repeat(10_000));
    const res = await callHandler(args);
    expect(res.status).toBe(400);
  });

  it("SCRAPBOX_SID 未設定時は 500 を返す", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const args = createArgs("KJR020", { scrapboxSid: "" });
    const res = await callHandler(args);
    expect(res.status).toBe(500);
  });

  it("エラーレスポンスは Cache-Control: no-store", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const args = createArgs("../../users");
    const res = await callHandler(args);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("上流から取得した一覧を返す場合、ブラウザに300秒の再利用を許可する", async () => {
    vi.stubGlobal("fetch", mockSuccessfulScrapboxFetch());
    const args = createArgs("KJR020");
    const res = await callHandler(args);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
  });

  it("許可済みOriginからでもCORSヘッダーを付与しない", async () => {
    vi.stubGlobal("fetch", mockSuccessfulScrapboxFetch());
    const res = await callHandler(createArgs("KJR020", { origin: "https://kjr020.dev" }));
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(res.headers.get("Vary")).toBeNull();
  });

  it("上流4xxを502へ正規化する", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Unauthorized", { status: 401 })),
    );
    const res = await callHandler(createArgs("KJR020"));
    expect(res.status).toBe(502);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("上流が5秒応答しない場合は504を返す", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockImplementation(
          (_url, options) =>
            new Promise((_resolve, reject) => {
              options.signal.addEventListener("abort", () =>
                reject(new DOMException("aborted", "AbortError")),
              );
            }),
        ),
      );
      const responsePromise = callHandler(createArgs("KJR020"));
      await vi.advanceTimersByTimeAsync(5_000);
      const res = await responsePromise;
      expect(res.status).toBe(504);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
    } finally {
      vi.useRealTimers();
    }
  });

  it("上流のJSON bodyが5秒完了しない場合も504を返す", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockImplementation((_url, options) =>
          Promise.resolve({
            ok: true,
            status: 200,
            json: () =>
              new Promise((_resolve, reject) => {
                options.signal.addEventListener("abort", () =>
                  reject(new DOMException("aborted", "AbortError")),
                );
              }),
          }),
        ),
      );
      const responsePromise = callHandler(createArgs("KJR020"));
      await vi.advanceTimersByTimeAsync(5_000);
      const res = await responsePromise;
      expect(res.status).toBe(504);
    } finally {
      vi.useRealTimers();
    }
  });

  it("不正な上流データを502で返し、キャッシュしない", async () => {
    const put = vi.fn();
    vi.stubGlobal("caches", { default: { match: vi.fn().mockResolvedValue(undefined), put } });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ pages: null }), { status: 200 })),
    );
    const res = await callHandler(createArgs("KJR020"));
    expect(res.status).toBe(502);
    expect(put).not.toHaveBeenCalled();
  });

  it("型が不正なページを200として共有保存しない", async () => {
    const put = vi.fn();
    vi.stubGlobal("caches", { default: { match: vi.fn().mockResolvedValue(undefined), put } });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            projectName: "KJR020",
            pages: [
              {
                id: "p1",
                title: { unexpected: "object" },
                image: null,
                descriptions: ["説明"],
                updated: 1_700_000_000,
              },
            ],
          }),
          { status: 200 },
        ),
      ),
    );
    const res = await callHandler(createArgs("KJR020"));
    expect(res.status).toBe(502);
    expect(put).not.toHaveBeenCalled();
  });

  it("上流リダイレクトは502として扱い、Locationも保存もしない", async () => {
    const put = vi.fn();
    vi.stubGlobal("caches", { default: { match: vi.fn().mockResolvedValue(undefined), put } });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, {
          status: 302,
          headers: { Location: "https://example.org/collect" },
        }),
      ),
    );
    const res = await callHandler(createArgs("KJR020"));
    expect(res.status).toBe(502);
    expect(res.headers.get("Location")).toBeNull();
    expect(put).not.toHaveBeenCalled();
  });

  it.each([
    "https://kjr020.dev",
    "http://localhost:4321",
    "https://kjr020.github.io",
  ])("Origin %s にCORSヘッダーを付与しない", async (origin) => {
    vi.stubGlobal("fetch", mockSuccessfulScrapboxFetch());
    const args = createArgs("KJR020", { origin });
    const res = await callHandler(args);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("レスポンスには SCRAPBOX_SID 値が含まれない", async () => {
    const secret = "s:super-secret-sid.signature";
    vi.stubGlobal("fetch", mockSuccessfulScrapboxFetch());
    const args = createArgs("KJR020", { scrapboxSid: secret });
    const res = await callHandler(args);
    const body = await res.text();
    expect(body).not.toContain(secret);
  });

  it("エラーレスポンスの body に SCRAPBOX_SID 値 / connect.sid 文字列が含まれない", async () => {
    const secret = "s:super-secret-sid.signature";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Unauthorized", { status: 401 })),
    );
    const args = createArgs("KJR020", { scrapboxSid: secret });
    const res = await callHandler(args);
    const body = await res.text();
    expect(body).not.toContain(secret);
    expect(body).not.toContain("connect.sid");
  });

  it("エラーレスポンスの body は汎用メッセージのみ (内部実装を露出しない)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Unauthorized", { status: 401 })),
    );
    const args = createArgs("KJR020");
    const res = await callHandler(args);
    const body = await res.json();
    expect(body).toEqual({ error: "Internal server error" });
  });

  it("Upstream エラー時も Cache-Control: no-store", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Server Error", { status: 500 })),
    );
    const args = createArgs("KJR020");
    const res = await callHandler(args);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
