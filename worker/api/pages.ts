import { fetchPages, type PageData, type ProxyFailure, validateProject } from "../_lib/cms-proxy";
import { jsonResponse, SUCCESS_CACHE_CONTROL } from "../_lib/http";
import { logError } from "../_lib/logger";
import type { Env } from "../env";

/** 公開するCosenseプロジェクト。ほかのprojectは上流へ問い合わせずに拒否する。 */
const PUBLIC_PROJECT = "KJR020";
/** 上流へ送る取得条件。Browserのquery parameterは使わず、キャッシュキーもこの値に固定する。 */
const UPSTREAM_SEARCH = "?limit=100";
/** 取得からこの秒数がたった一覧は、読者へ返したあとで取り直す。リクエストがなければ取り直さない。 */
const REFRESH_AFTER_SECONDS = 600;
/** 共有キャッシュに一覧を残す期間。1日を過ぎた一覧は返さない。 */
const SHARED_CACHE_CONTROL = "public, s-maxage=86400";
/**
 * 一覧を取得した時刻（Unixミリ秒）を入れるヘッダー。共有キャッシュの中だけで使い、ブラウザへは返さない。
 *
 * Cache APIはstale-while-revalidateに対応しないため、取り直す時期を自分で判断するのに使う。
 */
export const FETCHED_AT_HEADER = "X-Fetched-At";

/**
 * Cosenseのページ一覧を返す。
 *
 * 共有キャッシュに一覧があれば、上流を待たずに返す。なければ上流から取得する。
 */
export async function handlePagesRequest(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  project: string,
): Promise<Response> {
  if (project !== PUBLIC_PROJECT || !validateProject(project)) {
    return jsonResponse({ error: "Invalid project name" }, 400);
  }
  if (!env.SCRAPBOX_SID) {
    return jsonResponse({ error: "Server misconfigured" }, 500);
  }

  // キャッシュは取得処理の最適化として扱う。読み取りに失敗してもMISSとして上流取得へ進む。
  const cacheKey = createCacheKey(request);
  let cache: Cache | undefined;
  try {
    cache = (caches as CacheStorage & { default: Cache }).default;
    const cached = await cache?.match(cacheKey);
    if (cached) {
      const ageSeconds = getAgeSeconds(cached);
      if (ageSeconds >= REFRESH_AFTER_SECONDS) {
        ctx.waitUntil(refreshCache(cache, cacheKey, env, project));
      }
      return toBrowserResponse(cached, ageSeconds);
    }
  } catch {
    logError({ type: "cache_read_error", project });
  }

  const result = await fetchPages(project, UPSTREAM_SEARCH, env.SCRAPBOX_SID);
  if (!result.ok) {
    logUpstreamFailure(result, project);
    return jsonResponse({ error: "Internal server error" }, result.code === "timeout" ? 504 : 502);
  }

  if (cache) {
    ctx.waitUntil(saveToCache(cache, cacheKey, result.pages, project));
  }
  return jsonResponse(result.pages, 200);
}

/** Browserから受け取ったqueryによらず、同じデプロイ先では同じキーになるよう正規化する。 */
function createCacheKey(request: Request): Request {
  const url = new URL(request.url);
  url.pathname = `/api/pages/${PUBLIC_PROJECT}`;
  url.search = UPSTREAM_SEARCH;
  return new Request(url.toString());
}

/** 保存済みの一覧を取得してからの秒数。取得時刻がなければ、取り直しが必要な大きい値になる。 */
function getAgeSeconds(cached: Response): number {
  const fetchedAt = Number(cached.headers.get(FETCHED_AT_HEADER));
  return Math.floor((Date.now() - fetchedAt) / 1000);
}

/**
 * 共有キャッシュから取り出した一覧を、ブラウザへ返すレスポンスにする。
 *
 * - Cache-Controlは設定し直す。本番ドメインでは、CloudflareのBrowser Cache TTL（既定4時間）が、
 *   取り出すときにmax-ageを延ばすため
 * - Ageで取得からの秒数を伝える。ブラウザが古い一覧を、受け取ってからさらに300秒使わないようにするため
 */
function toBrowserResponse(cached: Response, ageSeconds: number): Response {
  const response = new Response(cached.body, cached);
  response.headers.set("Cache-Control", SUCCESS_CACHE_CONTROL);
  response.headers.set("Age", String(ageSeconds));
  response.headers.delete(FETCHED_AT_HEADER);
  return response;
}

/** 上流から取り直し、共有キャッシュの一覧を入れ替える。失敗したら、保存済みの一覧を残す。 */
async function refreshCache(
  cache: Cache,
  cacheKey: Request,
  env: Env,
  project: string,
): Promise<void> {
  const result = await fetchPages(project, UPSTREAM_SEARCH, env.SCRAPBOX_SID);
  if (!result.ok) {
    logUpstreamFailure(result, project);
    return;
  }
  await saveToCache(cache, cacheKey, result.pages, project);
}

/** 上流取得の失敗を記録する。 */
function logUpstreamFailure(failure: ProxyFailure, project: string): void {
  // 401・403はSCRAPBOX_SIDの失効を疑えるよう、ほかの上流エラーと区別して記録する。
  const isAuthExpired =
    failure.code === "upstream_error" && (failure.status === 401 || failure.status === 403);
  logError({
    type: isAuthExpired ? "auth_expired" : failure.code,
    project,
    ...(failure.status ? { upstream_status: failure.status } : {}),
  });
}

/** 一覧を取得時刻とともに共有キャッシュへ保存する。失敗は記録するだけで、呼び出し元へ伝えない。 */
async function saveToCache(
  cache: Cache,
  cacheKey: Request,
  pages: PageData[],
  project: string,
): Promise<void> {
  const stored = jsonResponse(pages, 200);
  stored.headers.set("Cache-Control", SHARED_CACHE_CONTROL);
  stored.headers.set(FETCHED_AT_HEADER, String(Date.now()));
  try {
    await cache.put(cacheKey, stored);
  } catch {
    logError({ type: "cache_write_error", project });
  }
}
