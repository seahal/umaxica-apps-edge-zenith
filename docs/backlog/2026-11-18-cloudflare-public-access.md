# Cloudflare の公開経路と実効設定の確認

5 Worker とも通常の workers.dev URL は無効だが、Version URL は有効。開発 Tunnel に求める Access ポリシーと、各バージョンの URL を保護する設定は別に管理される。11 月 18 日の調査で確認したのはリポジトリ内の宣言までで、現在の閲覧者や本番での保護範囲は未確認。[調査記録](../../evidence/2026-11-18-apex-security-review.md#L45)・[Wrangler 設定](../../app/apex/wrangler.jsonc#L24)・[Tunnel の Access 方針](../operations/cloudflare-access.md)・[ビルドトリガーの記録](../../evidence/2026-11-14-zenith-apex-workers-builds-triggers.md#L14)

## 後日判断すること

- **開発 Tunnel と Version URL**　各経路の想定閲覧者を決め、Access の適用範囲と照合する。Tunnel はホスト全体が保護対象で、開発ツールやヘルスチェックの経路も含む。
- **本番カスタムドメイン**　初回 HTTP の HTTPS 転送、TLS、WAF の実効設定を確認する。Worker のレート制限から除外した 3 つの監視用パスについては、監視を維持しながら呼び出し量をどう扱うかを判断する。[除外の意図](../../app/apex/src/create-apex-app.ts#L95)
- **公開データと運用ログ**　revision タグは公開 API に現れる。タグに許容する情報と、Cloudflare 側でログ・トレースを閲覧できる範囲が運用上の想定に合うかを確認する。[revision の公開仕様](../development/edge-revision-api.md)・[観測設定](../../app/apex/wrangler.jsonc#L27)
