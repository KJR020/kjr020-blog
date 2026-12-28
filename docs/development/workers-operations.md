# Cloudflare Workers運用手順

Cloudflare Workersへのデプロイと、配信・APIの確認手順を定義する。

Cosense API Proxyとビルドした静的ファイルを一緒にデプロイする。デプロイ先のWorker名と静的ファイルの配信設定は[Wrangler設定](../../wrangler.toml)を正本とする。APIの入口は[Workerのエントリーポイント](../../worker/index.ts)とする。

## ローカル確認

`.dev.vars.example`を参考に、リポジトリルートの`.dev.vars`に保管済みの`SCRAPBOX_SID`を設定する。値はコミットしない。

```shell
pnpm build
pnpm exec wrangler dev --port 8788
```

`http://localhost:8788`からページを開く。APIと静的ファイルを同じOriginで確認できる。静的ファイルの変更後は再ビルドする。`pnpm dev`と`pnpm preview`はCosense API Proxyを起動しない。

## Secretとデプロイ権限

- `SCRAPBOX_SID`: Cosenseのセッション情報。Cloudflare WorkersのランタイムSecretとして登録する
- `CLOUDFLARE_API_TOKEN`: GitHub ActionsからCloudflare Workersへデプロイするためのトークン。対象アカウントの`Workers Scripts: Edit`権限を付け、GitHub Actions Secretに登録する
- `CLOUDFLARE_ACCOUNT_ID`: 対象アカウントのIDをGitHub Actions Secretに登録する

Cloudflare Workers上に`kjr020-blog`を作成した後に、認証済みのWranglerから次を実行し、対話入力で値を渡す。

```shell
pnpm exec wrangler secret put SCRAPBOX_SID
```

ダッシュボードから登録する場合は、次の手順を使う。

1. Workers & Pages → `kjr020-blog`(Cloudflare Workers) → 設定 → Runtime variables and secrets → プロダクションを開く
2. タイプをSecret、名前を`SCRAPBOX_SID`として、値を登録する
3. 登録した設定をデプロイする

暗号化済みの値は後から読み出せない。元の値は別途保管する。

## デプロイ

`main`へのpushで[Deploy workflow](../../.github/workflows/deploy.yml)がビルド、型検査、テストを実行する。検査の成功後、`wrangler deploy`でデプロイする。デプロイ後はHTTPの疎通確認を実行する。Pull Requestからの自動Previewデプロイは行わない。

手動デプロイが必要な場合も、同じ確認を行う。

```shell
pnpm build
pnpm typecheck
pnpm test:run
pnpm exec wrangler deploy
```

デプロイ後は、本番サイト`https://kjr020.dev`とworkers.devの`https://kjr020-blog.johnjiro1114.workers.dev`を確認する。

- CIの疎通確認が成功したことを確認する
- Cosense APIのGETを数秒あけて2回実行し、2回目が200とJSON配列を返し、`Age`がないか600未満であることを確認する
  - Cosenseから取り直せないときも、共有キャッシュに残る1日以内の一覧を200で返すため。この場合は`Age`が600以上になる
- 画面上のNotesを確認する

CIの疎通確認はSecretに依存しない項目だけを検査する。Cosense APIとNotesは別途確認する。

## カスタムドメイン

`kjr020.dev`はダッシュボードのWorkers & Pages → `kjr020-blog` → ドメインで管理する。`wrangler.toml`にドメインは定義していない。この運用ではCDトークンにZone権限を追加しない。

ドメインの変更後は、次を確認する。

- HTTPSで接続できる
- ホームと記事を表示できる
- 画像、CSS、JavaScriptを取得できる
- 検索を利用できる
- 存在しないページには404を表示する
- 旧記事URLからリダイレクトできる
- `/posts`は307で`/posts/`へ転送する
- Cosense APIのGETは200を返す
- Cosense APIのGETを数秒あけて2回実行すると、2回目も`Cache-Control`に`max-age=300`を返し、`Age`に取得からの秒数を返す
  - ドメインの設定による`max-age`の上書きがworkers.devでは起きないため
  - `Age`が取得からの秒数と合わなければ、共有キャッシュが取得時刻を保てていない。この場合はリクエストのたびにCosense APIを呼び出す
- Cosense APIのHEADは静的404を返す
- Cosense APIのPOSTは405と`Allow: GET`を返す

## キャッシュ

静的ファイルはStatic Assetsが配信する。ブラウザのキャッシュ期間は、CSS、JavaScript、ビルド時に縮小した画像、検索の索引、一部のWebフォントにだけ定める。どれもファイル名に内容のハッシュが入る。指定は、ビルドの最後に[assetCacheHeaders.ts](../../src/integrations/assetCacheHeaders.ts)が`_headers`へ書き出す。ほかのファイルは、Static Assetsの既定どおり毎回更新を確認させる。

- 1時間は、更新を確認せずにキャッシュを使わせる
  - 毎回確認させると、ページを移るたびにWebフォントの表示が遅れ、代わりの書体から切り替わるときに文字の位置が動くため
- その後の24時間は、キャッシュを使いながら更新を確認させる
- キャッシュ期間を1年にしない
  - `_headers`の指定は404の応答にも付き、デプロイの切り替わりで起きた404がブラウザに残り続けるため
- 検索の索引はPagefindの`pf_meta`、`pf_index`、`pf_fragment`を対象にする
  - 毎回確認させると、ページを移って検索し直すたびに、変わっていない索引の確認を順に待つため
- Webフォントの`@font-face`は、ページに埋め込まず1つのCSSにまとめ、ほかのCSSと同じ期間キャッシュさせる
  - HTMLはページを移るたびに受け取り直す。埋め込むと、同じ定義が毎回届くまで描画が始まらないため
  - 残存リスク: Chromium 149以前では、前のページで使った書体まで展開し直してから描画するため、ページの移動が約40ms遅くなる
- Webフォントは、英数字、空白、記事の題名などに出る記号を含むファイルだけを対象にする
  - 漢字は代わりの書体と字幅が同じで、切り替わっても文字の位置が動かないため
  - 対象を増やすと、ブラウザが前のページで使った書体まで展開し直し、見たページが増えるほど最初の描画が遅れるため

`_headers`には、コメント欄のiframe(`https://giscus.app`)から`/comments/`のCSSとWebフォントを読み込む許可も書き出す。理由は[コメント機能](../architecture/comment-architecture.md#見た目)を参照する。`/comments/`のCSSはファイル名にハッシュが入らないため、キャッシュ期間を定めない。

Cosense API ProxyはCloudflare Cache APIを使う。成功した公開用JSONは、データセンター単位で1日保存する。取得から600秒以上たったJSONは、読者へ返した後に取り直す。ブラウザ向けのキャッシュ期間は300秒とする。ホスト名が異なる場合は、別のキャッシュを使う。エラーレスポンスは保存しない。詳細は[Cosense API Proxy](../architecture/cosense-api-proxy.md)を参照する。

`CF-Cache-Status`だけではCosense API Proxy内の`caches.default.match`のHIT/MISSを断定しない。実装は診断用ヘッダーを公開していない。応答時間だけでもHIT/MISSを判定できない。

取り直しと期限切れを確認するときは、[Cosenseキャッシュの検証](cosense-cache-verification.md)に従う。ローカルの実行環境とCloudflare上の観測結果は分けて記録する。

## 関連ファイル

- [Wrangler設定](../../wrangler.toml) - デプロイ先とStatic Assetsの配信設定
- [assetCacheHeaders.ts](../../src/integrations/assetCacheHeaders.ts) - 静的ファイルのキャッシュ期間と、コメント欄からの読み込みの許可
- [fontFaceStylesheet.ts](../../src/integrations/fontFaceStylesheet.ts) - `@font-face`を1つのCSSにまとめる処理
- [Deploy workflow](../../.github/workflows/deploy.yml) - デプロイと疎通確認
- [Cosense API Proxy](../architecture/cosense-api-proxy.md) - APIの入力、応答、キャッシュ仕様
