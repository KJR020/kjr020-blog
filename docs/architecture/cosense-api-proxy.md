# Cosense API Proxy

Cosenseの記事情報を、秘密情報をブラウザへ公開せずブログに提供するための構成を定義する。

## 概要

ブログはAstroで静的生成し、Cosenseの記事情報だけをブラウザから動的に取得する。

- ブラウザはCosense APIを直接呼び出さず、同一オリジンのCosense API Proxy(Cloudflare Workers上で実行)を介する
- Cosense API Proxyは入力検証、認証付きの上流取得、公開用データへの変換、共有キャッシュを担当する
  - ブログの再ビルドなしで記事情報を更新し、Cosense APIへの呼び出しと上流待ち時間を抑える
  - 更新の即時反映やデータセンター間でのキャッシュ同期は要求しない

## データフロー

```mermaid
sequenceDiagram
    autonumber
    participant Browser as ブラウザ
    participant Function as Cosense API Proxy
    participant Cache as Cache API
    participant Cosense as Cosense API

    Browser->>Function: GET /api/pages/KJR020?limit=100
    Function->>Function: projectを検証し、キャッシュキーを固定URLに統一
    Function->>Cache: 固定URLでmatch
    alt HIT(取得から600秒未満)
        Cache-->>Function: 変換済みJSON
        Function-->>Browser: 200
    else HIT(取得から600秒以上)
        Cache-->>Function: 変換済みJSON
        Function-->>Browser: 200
        Function->>Cosense: GET /api/pages/KJR020?limit=100
        Cosense-->>Function: 記事情報
        Function->>Function: 公開用データへ変換
        Function->>Cache: 保存済みのレスポンスを入れ替え
    else MISS(未保存、または取得から1日を過ぎた)
        Function->>Cosense: GET /api/pages/KJR020?limit=100
        Cosense-->>Function: 記事情報
        Function->>Function: 公開用データへ変換
        Function->>Cache: 200レスポンスを保存
        Function-->>Browser: 200
    end
```

## コンポーネントと責務

- React Query
  - ブラウザ内のデータ取得状態と再取得を管理する
- ブラウザHTTPキャッシュ
  - 同じブラウザからの再取得を抑制する
- Cosense API Proxy
  - 入力を検証し、上流APIからデータを取得する。取得したレスポンスを変換し、エラー応答を制御する
- Cloudflare Cache API
  - 変換済みレスポンスをデータセンター単位で共有する
- Cosense API
  - 記事情報を提供する

## API仕様

```http
GET /api/pages/KJR020?limit=100
```

- HTTPメソッドは`GET`だけを受け付ける
- `project`は`KJR020`だけを受け付ける
- Cosenseからの取得件数は100件に固定する
  - ブラウザから受け取るクエリパラメーターはすべて無視する
  - 上流へ送る取得条件とキャッシュキーには、Cosense API Proxy側で固定した`limit=100`を使用する
- 応答は公開用ページデータの配列とし、[PageData](../../worker/_lib/cms-proxy.ts)を型の正本とする
  - `KJR020`から取得したページはすべて公開対象とし、`PageData`に定義した項目だけを返す
  - 0件なら空配列を返し、順序はCosense APIの取得順を維持する
  - 変換に必要な項目の型が不正なページが1件でもあれば、部分的な成功にはせず全体をエラーとする

## キャッシュ

- React Query: `staleTime`は300秒
  - 同じQueryClientとクエリキーを使うブラウザ内でデータをfreshとみなす期間
  - 期限切れや定期更新の設定ではなく、画面を開いたままにしても自動更新は保証しない
  - ウィンドウ復帰時の再取得は無効とする
- ブラウザHTTPキャッシュ: `max-age=300`
  - 各ブラウザで再利用する
  - 共有キャッシュから返すときは取得からの秒数を`Age`で伝える。ブラウザは取得から300秒以上たったレスポンスを再利用せず、APIへ再びリクエストする
- Cloudflare Cache API: `s-maxage=86400`
  - Cloudflareの各データセンターで共有する
  - 取得から600秒以上たったレスポンスは、読者へ返した後に取り直す。リクエストがなければ取り直さない

ブラウザへ返すレスポンスと共有キャッシュに保存するレスポンスには、別の`Cache-Control`を付ける。

```http
# ブラウザへ返すレスポンス
Cache-Control: public, max-age=300

# 共有キャッシュに保存するレスポンス
Cache-Control: public, s-maxage=86400
```

Cache APIのキーは次のURLに正規化する。

```text
https://<deployment-host>/api/pages/KJR020?limit=100
```

- ブラウザから受け取った不要なクエリパラメーターはキーに含めない
- ProductionとPreviewはホスト名ごとに別のキャッシュを使用する
- HIT時はCosense APIの応答を待たずに保存済みのJSONを返す
  - 取得から600秒未満なら、Cosense APIを呼び出さない
  - 取得から600秒以上なら、返した後にCosense APIから取り直し、保存済みのレスポンスを入れ替える
  - 取り直しに失敗したら、保存済みのレスポンスを残し、失敗を記録する
- HIT時も`Cache-Control`はブラウザへ返す値にする
  - 本番ドメインでは、CloudflareのBrowser Cache TTL(既定4時間)が、共有キャッシュから取り出したレスポンスの`max-age`を延ばすため
- MISS時はCosense APIから取得して返す
  - 取得から1日を過ぎたレスポンスは返さず、MISSとして扱う
  - 1日は保存期間の上限とする。Cloudflareは読まれていないレスポンスをその前に消すことがある
- 公開用JSONへの変換に成功した200レスポンスだけを保存する
- 同時のリクエストによる上流取得の重複は許容する
- キャッシュは取得処理の最適化として扱う
  - 読み取りに失敗した場合はMISSとして上流取得へ進む
  - 保存に失敗しても、取得・変換済みの200レスポンスを返す
  - キャッシュ操作の失敗は秘密情報を含めずに記録する
- Cache APIのHITでもCosense API Proxyは実行される
  - 削減するのはCosenseへの通信と変換処理であり、Cloudflare Workersへの呼び出し回数ではない
- 更新は各キャッシュの状態とブラウザの再取得契機に応じて反映される
  - 更新反映までの厳密な上限時間は保証しない
- 残存リスク: 取得から600秒以上たったレスポンスを受け取った読者には、取得した後に追加したページが表示されず、削除したページが表示される
  - 取り直した後のリクエストには新しいレスポンスを返す
  - 待たせずに返す理由は[共有キャッシュの古い一覧を先に返す](adr/0010-serve-stale-notes-while-refreshing.md)に記録する

## エラー処理

- 400: 不正なproject
- 500: `SCRAPBOX_SID`が未設定
- 502: 共有キャッシュに1日以内のレスポンスがなく、Cosense APIから正常な公開用データを取得できない
  - 上流が4xx・5xxまたはリダイレクトを返す、通信に失敗する、JSONを変換できない場合
  - 上流のリダイレクトは追跡しない
- 504: 共有キャッシュに1日以内のレスポンスがなく、Cosense APIが5秒以内に応答しない
  - 上流への接続開始からJSON本文の読み取り完了までを制限する
- エラーレスポンスは保存せず、`Cache-Control: no-store`を付与する
  - Cosenseの応答本文、内部エラー、`SCRAPBOX_SID`をブラウザへ返さない

## セキュリティ境界

### 秘密情報

- `SCRAPBOX_SID`はCloudflare Workersのsecretとして管理し、Cosense APIへの接続だけに使う
- 本APIは公開APIとし、呼び出し元を認証しない。閲覧者によらず同じレスポンスを返す
  - Cosense APIのレスポンスはそのまま返さず、第三者に公開してよいページデータだけへ変換する

### CORS

- ブラウザはページと同じオリジンの相対URL`/api/pages/...`を呼び出す
- APIレスポンスに`Access-Control-Allow-Origin`は付与せず、別オリジンのブラウザJavaScriptからの読み取りを許可しない
  - CORSはAPI自体へのアクセスを制限する認証・認可の仕組みではない

## 環境設定

- Production
  - 公開オリジン: `https://kjr020.dev`
  - `SCRAPBOX_SID`: Cloudflare Workers secret
  - 実行経路: Cloudflare Workers上のCosense API Proxy
- workers.dev
  - 公開オリジン: `https://kjr020-blog.johnjiro1114.workers.dev`
  - 本番と同じデプロイ先`kjr020-blog`とSecretを使用する。PRごとの自動Previewデプロイは行っていない
- Local
  - 公開オリジン: `http://localhost:8788`
  - `SCRAPBOX_SID`: `.dev.vars`
  - `pnpm build`後に`pnpm exec wrangler dev --port 8788`を実行する
  - Wranglerのオリジンから開き、`/api/*`はCosense API Proxy、それ以外はビルド済み`dist/`を配信する

設定方法は[Cloudflare Workers運用手順](../development/workers-operations.md)を参照する。

## 関連ファイル

- [アーキテクチャ概要](overview.md) - ブログ全体の構成
- [Cosense APIエンドポイント](../../worker/api/pages.ts) - Cosense API Proxyのハンドラ
- [Cosense Proxy](../../worker/_lib/cms-proxy.ts) - Cosense API接続とレスポンス変換
- [HTTPレスポンス](../../worker/_lib/http.ts) - Cache-Controlとエラーレスポンス
- [Cosenseデータ取得](../../src/components/scrapbox/useScrapboxData.ts) - ブラウザからのAPI呼び出し
- [React Query設定](../../src/components/scrapbox/queryClient.ts) - ブラウザ内の再取得ポリシー

## 参考資料

- [Cloudflare Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/)
- [Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
