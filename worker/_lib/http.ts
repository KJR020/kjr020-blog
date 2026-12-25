/**
 * HTTP レスポンス共通ヘルパー。
 *
 * Worker のJSONレスポンスとCache-Controlを統一する。
 */

/** 成功レスポンスのCache-Control。ブラウザは300秒のあいだ再利用する。 */
export const SUCCESS_CACHE_CONTROL = "public, max-age=300";

/**
 * JSON レスポンスをCache-Controlヘッダ付きで生成する。
 *
 * エラー (status >= 400) は `Cache-Control: no-store` で CDN に載せない。
 */
export function jsonResponse(body: unknown, status: number): Response {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    // エラーレスポンスをキャッシュすると回復後も影響するため、成功時のみキャッシュを許可
    "Cache-Control": status >= 400 ? "no-store" : SUCCESS_CACHE_CONTROL,
  };

  return new Response(JSON.stringify(body), { status, headers });
}
