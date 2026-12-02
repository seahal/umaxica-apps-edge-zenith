# Zenith のセキュリティ調査（2026-11-18）

対象はコミット `3443ba13` の app、com、org、net、dev の各 apex Worker、開発ツール、CI、デプロイ設定。5 つのエントリーポイント、ミドルウェア、バインディング、ビルド成果物を確認した。本番やデプロイ先へのリクエスト、秘密ファイルの取得、負荷試験は行っていない。

## 優先して扱う指摘

### 開発サーバーの資格情報ファイル保護漏れ（到達可能なら影響大）

全 5 パッケージの `dev` は `--host` を指定し全インターフェースで待ち受ける。Vite と Cloudflare プラグインを含む実効設定を各パッケージで解決した。ファイル配信の許可範囲はワークスペースルートを含み、拒否判定は `.env` と `.dev.vars` に一致したが、ルートの `.envrc.credential` と `.envrc.local` には一致しなかった。前者は Tunnel トークンの指定保存先。開発ポートに到達できる利用者への漏えいにつながり得る。LAN からの到達性、Access の実効ポリシー、実際の漏えいは未確認。[開発コマンド](../app/apex/package.json#L7)、[Vite 設定](../app/apex/vite.config.ts#L32)、[direnv の読込](../.envrc#L4)、[Tunnel の構成](../compose.yaml#L11)、[Vite のファイル配信仕様](https://vite.dev/config/server-options#server-fs-deny)

対応として、既存の Tunnel はホストのループバックへ接続する構成なので、開発サーバーもループバックに限定する。既存の拒否規則を保ったまま direnv の秘密・上書きファイルを追加し、実効設定をテストする。

### 診断ログへの認証情報・運用者情報の出力（条件付き）

Git のチェックは SSH 形式以外の origin を拒否する際に URL を丸ごと標準エラーへ出す。資格情報を含む HTTPS remote を誤設定した場合、トークンまで端末や収集ログに残る。別の preview スクリプトはアカウント照合失敗時に Wrangler の `whoami` 出力全体を表示する。固定版 Wrangler は利用可能な場合、操作者のメール・所属アカウント・権限を表示する。現行 GitHub Actions からのこの診断の実行、実トークンの流出は確認していない。[Git 診断](../scripts/github-readonly-check#L50)、[preview の照合](../scripts/deploy-edge-preview#L34)、[手動の Cloudflare 診断](../scripts/check-cloudflare#L4)

対応として、remote URL とアカウント一覧の再出力をやめ、失敗したチェック名と期待する接続方式を返す。

### 開発者用 OAuth のコールバック待受が広い（低）

運用ガイドはループバックと説明するが、ブラウザーログインは一時サーバーを `0.0.0.0:8976` に bind する。Wrangler 4.162.0 のコードでは既定の redirect URI は localhost、認可応答の state を照合し、PKCE S256 を使用する。近隣ネットワークから待受に到達し得ることが指摘点。セッション取得や redirect URI の差し替えを示す結果はない。[ラッパー](../scripts/wrangler-login#L12)、[運用説明](../docs/development/wrangler-authentication.md#L14)

対応として、ブラウザーフローの待受をループバックに限定する。リモート作業向けの device フローはすでに用意されている。

## 本番の認証・認可と公開範囲

5 Worker とも Hono に登録するのは次の 9 本の GET ルート。固定版 Hono は HEAD を GET に委譲し、本文を省く。表の「公開」は Worker 自身が認証を要求しないという意味で、開発 Tunnel の Access は別に適用される。[共通ルート](../app/apex/src/create-apex-app.ts#L262)、[地域転送](../app/apex/src/index.tsx#L10)、[net のトップ](../net/apex/src/index.tsx#L14)、[dev のトップ](../dev/apex/src/index.tsx#L16)

- **`/`、`/about`**　app・com・org のトップは固定の地域サイトへの 302。net・dev のトップと全ドメインの about は公開 HTML。
- **`/health`、`/health/startups`、`/health/livenesses`、`/health/readinesses`、`/api/v0/health.json`**　Worker 自身の固定状態。外部サービス照会、環境変数一覧、利用者別データを含まない。[応答の生成](../app/apex/src/runtime-health.ts#L20)
- **`/revision`、`/api/v0/revision.json`**　前者はデプロイのバージョン ID、後者は ID・タグ・時刻を返す。タグは値をそのまま公開するため、内部情報をタグに入れると外部から読める。公開は仕様に明記されている。[ハンドラー](../app/apex/src/create-apex-app.ts#L267)、[公開仕様](../docs/development/edge-revision-api.md)
- **上記以外の静的配信**　favicon、robots.txt、sitemap.xml、ハッシュ付き CSS。静的アセットは Hono の手前で配信される。[Wrangler 設定](../app/apex/wrangler.jsonc#L12)

- **アカウントとトークン**　サインアップ、ログイン、メール確認・再送、リセット、招待、OTP、CAPTCHA、セッション、JWT、OIDC コールバック、API キーを発行・受理する Worker ルートはない。削除・無効化・パスワード変更・権限変更・ログアウト時の失効、署名・issuer・audience・期限・環境分離、招待やリセットトークンの乱数・期限・単回使用を判定できる実装はこのリポジトリにはない。地域サイトへはブラウザーを転送し、認証 API を中継しない。[入口](../app/apex/src/index.tsx#L11)、[バインディング](../app/apex/src/security-headers.ts#L58)
- **オブジェクト単位の認可（BOLA）と権限昇格**　URL・query・body の識別子から所有者やテナントのデータを検索・更新する経路、role・permission・admin を使う分岐、UI にだけ隠した管理操作は見つからなかった。Cookie は表示用の言語とテーマに使用する。RPC、Server Action、GraphQL、WebSocket、利用者向け Storage、DB、Redis、キューの入口・バインディングはない。[要求処理](../app/apex/src/create-apex-app.ts#L203)、[ルート終端](../app/apex/src/create-apex-app.ts#L284)、[テーマ](../app/apex/src/theme.ts#L34)
- **CSRF の信頼範囲**　preview の Host・Origin 判定はアカウントラベルを実アカウントに固定しておらず、本番でもその形式を許す。現在は状態変更ルートがなく、権限操作への影響は確認されなかった。将来そのようなルートを追加する場合は正確な origin と環境に限定する。[許可パターン](../app/apex/src/host-policy.ts#L16)、[Origin 判定](../app/apex/src/host-policy.ts#L50)、[CSRF](../app/apex/src/csrf.ts#L10)

## 外部入力の行き先

- **地域 query `ri`**　小文字化し、固定表に明示的に登録したキー `jp` / `us` に一致した場合だけその HTTPS URL を `Location` に使う。未知の値は既定の日本向け URL。文字列の連結による URL 指定やサーバー側 fetch はない。[固定表と照合](../app/apex/src/root-redirect.ts#L3)
- **`lang`、language Cookie、Accept-Language、theme Cookie**　言語はサポートする英語・日本語に正規化し、文言は固定値から選ぶ。テーマは light / dark のみ。通常のページは Hono JSX、エラー文書の生 HTML は固定のタイトル・リンク・正規化済みの表示値を使う。[言語設定](../app/apex/src/create-apex-app.ts#L219)、[テーマの検証](../app/apex/src/theme.ts#L36)、[HTML の補間と呼び出し元](../app/apex/src/status-page.ts#L32)
- **Host・転送ヘッダー・メソッド・パス・要求 ID**　Host 判定は要求 URL の hostname を使う。要求 ID は生成し直す。アプリログはメソッド・ルートを列挙値にし、結果・status・経過時間等を JSON 化。生の Cookie、Authorization、パス、query、本文・例外文字列をアプリログに入れる経路は見つからなかった。[入口](../app/apex/src/create-apex-app.ts#L184)、[ログ](../app/apex/src/structured-logger.ts#L93)
- **ファイル・コマンド・クエリ**　公開 Worker では要求本文を DB、SQL/NoSQL、検索、Markdown、メール、CSV、シェル、ファイル、デシリアライザーに渡す経路を確認できなかった。外部入力を取る `eval`、`new Function`、`innerHTML`、`dangerouslySetInnerHTML`、`document.write` も見つからなかった。`theme.ts` の `exec` は正規表現。Hurl の `spawn` は固定の実行名と引数配列で、接続先はテスト実行者の設定。Worker にユーザー指定 URL を取得する処理、アップロード、動的なファイル読み出しはなく、localhost・内部ネットワーク・メタデータサービスへ転送する経路も見つからなかった。[テーマ抽出](../app/apex/src/theme.ts#L40)、[テストランナー](../app/apex/api/run.mjs#L30)、[プロセス起動](../app/apex/api/run.mjs#L131)

## 濫用と情報露出

- 一般の Worker ルートは Cloudflare の `RATE_LIMITER` を使う。全 5 ユニットの本番・development・test は 2,000 回 / 60 秒、キーは Cloudflare の接続元 IP、欠落時は共有キー。バインディング自体がなければ処理を続ける。Cloudflare のカウンターは拠点単位・結果整合で、全体の厳密な上限は保証しない。startup、liveness、JSON self-health の 3 パスは除外され、呼び出しとログの資源を消費し得る。通常の Worker 入力には 64 KiB の本文制限と 3 秒の応答タイムアウトがある。メール・SMS・決済・LLM・外部 API・メディア処理など、リクエストごとの高額な下流操作は見つからなかった。[適用順序と除外](../app/apex/src/create-apex-app.ts#L228)、[キーと未設定時の処理](../app/apex/src/rate-limit.ts#L40)、[本番の値](../app/apex/wrangler.jsonc#L131)、[Cloudflare の制限精度](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/#accuracy)
- HTTP status、本文、長さ、転送先はルート・表示設定・制限結果で変わる。アカウント、招待コード、キー、決済情報の存在を照合する処理がないため、これらを識別する応答差やタイミング差の根拠は見つからなかった。タイミング分布の実測はしていない。
- 各 `umaxica.{app,com,org,net,dev}` が本番カスタムドメイン。通常の workers.dev は無効、**Version URL は全 5 つで有効**。Cloudflare は追加保護のない Version URL を公開する。development/test のカスタムルートは空。Tunnel の Access と Version URL のアクセス制御は別に確認が必要。過去のビルドトリガー記録では main 以外からも preview をアップロードする。[Wrangler](../app/apex/wrangler.jsonc#L24)、[トリガーの記録](2026-11-14-zenith-apex-workers-builds-triggers.md#L14)、[Access の管理範囲](../docs/operations/cloudflare-access.md)、[Cloudflare Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
- 開発 HTTP ポートは app 5401、com 5101、org 5301、net 5201、dev 5501。対応する inspector は 9401、9101、9301、9201、9501。開発プラグインにはデバッグ案内と既定で有効な Local Explorer（ローカルのログ・トレース等）がある。これらは本番の Hono ルート一覧には含まれない。Compose のサービスは任意起動の Tunnel のみで、metrics はコンテナ内のループバック 2000 に bind し、ポート公開の宣言はない。SSH サーバーや公開 DB の定義も見当たらない。[Compose](../compose.yaml#L27)、[Vite プラグイン](../app/apex/vite.config.ts#L33)、[Cloudflare Local Explorer](https://developers.cloudflare.com/workers/local-development/local-explorer/)
- 動的レスポンスと静的アセット双方に HSTS（1 年、サブドメイン、preload 指示）、CSP（同一オリジンのスクリプト、インライン属性禁止、frame と object 禁止）、no-referrer、nosniff を設定。Worker 自身にはスキームを HTTPS に強制する処理がなく、初回 HTTP の扱い・TLS の実効設定・preload リスト登録は未確認。Worker と静的ヘッダー設定に資格情報付きの cross-origin 読み取り許可は見当たらない。認証 Cookie の発行はなく、言語 Cookie の保存も無効。[動的ヘッダー](../app/apex/src/security-headers.ts#L18)、[静的ヘッダー](../app/apex/public/_headers#L1)、[言語設定](../app/apex/src/create-apex-app.ts#L219)
- ビルド後の全 5 `dist/client` を検査した。配信用の CSS・favicon・robots・sitemap および配信制御ファイルのみで、ブラウザー JS、ソースマップ、Git、環境ファイルはなかった。ソースマップは Worker 側に各 1 個あり、Wrangler へのアップロードは有効。プラットフォームの invocation logs と traces は有効で query の削除を指定している。生のパス等が実際の運用ログにどの範囲まで残るか、転送先と閲覧権限は未確認。調査開始時の Git 追跡ファイル 560 件について、秘密鍵・代表的なトークン形式の限定的なパターン検索は一致 0 件。履歴全体や任意形式の秘密の不存在を保証するものではない。[ビルド設定](../app/apex/vite.config.ts#L25)、[観測設定](../app/apex/wrangler.jsonc#L27)

## 依存関係・CI・検証結果

- `pnpm audit --prod --json` は 0 件・終了 0。全依存の監査および CI 相当の High 判定は終了 1。除外後に報告された個別アドバイザリは **picomatch 4.0.7 の正規表現によるサービス拒否（High）**。特定の glob パターンに対する正規表現処理が対象。依存経路は Vitest、ファイル探索、静的解析などで、本番ビルド 5 個のソースマップに記載された外部パッケージは Hono 4.13.18 と structured-logger 1.0.0 のみ。公開 HTTP 入力から当該 glob 処理に至る経路は見つからなかった。CI では PR が変更した設定や glob が入力になり得る。調査時点の公表情報に修正版の記載はない。[lockfile](../pnpm-lock.yaml#L3030)、[CI の監査](../.github/workflows/integration.yaml#L40)、[GitHub Advisory](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
- 例外指定された extract-zip 2.0.1 の 2 件は展開先の外への書き込みに関するもの。固定版 Hurl 8.1.0 のインストーラーを読み、プラットフォームごとの固定リリース・同梱 SHA-256 を照合後、Windows ZIP のみ extract-zip を呼ぶことを確認した。Ubuntu CI は tar.gz 分岐。本番 Worker や利用者アップロードからその処理に至る経路はない。[例外](../pnpm-workspace.yaml#L87)、[Hurl の依存](../pnpm-lock.yaml#L3988)、[GHSA-jmr9-qjv8-65gv](https://github.com/advisories/GHSA-jmr9-qjv8-65gv)、[GHSA-7pqw-9j4j-h8q3](https://github.com/advisories/GHSA-7pqw-9j4j-h8q3)
- ビルド用 Node は 26.13.1（26 系は LTS）、pnpm は 12.21.0。本番ランタイムは Cloudflare Workers で、Wrangler の互換日付は 2026-10-06。ローカルの workerd の版から Cloudflare 側の適用パッチは判定できない。GitHub Actions は原則 contents 読取、外部 Actions は SHA 固定、インストールは frozen lockfile。CodeQL、Gitleaks、依存レビューのジョブ定義を確認した。Cloudflare 側のビルドトークン権限、ブランチ保護、実デプロイへの CI 必須化は未確認。[Node・pnpm](../package.json#L49)、[Node 公式リリース表](https://nodejs.org/en/about/previous-releases)、[CI セットアップ](../.github/actions/setup/action.yml#L18)、[CodeQL](../.github/workflows/codeql.yaml#L22)
- `pnpm run check:workers` は 5/5 成功。`pnpm run test` は Worker 545 件とルート 50 件の計 **595 件成功**。`pnpm run build` は全 5 件成功。`pnpm run test:api` はローカル preview で **60 ファイル・413 リクエスト成功**。ホストでは Hurl が必要とする libxml2.so.2 が欠けていたため、ローカルにあるパッケージのライブラリをパッケージ記録と照合し、テストプロセスだけで参照して再実行した。
