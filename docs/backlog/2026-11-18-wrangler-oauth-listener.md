# Wrangler ブラウザーログインのコールバック待受

開発者用の `pnpm run login` は OAuth コールバックを `0.0.0.0:8976` で待ち受ける。運用ガイドが想定する接続先はループバック。調査時の Wrangler 4.162.0 は localhost の redirect URI、state の照合、PKCE S256 を使用していた。判断対象は、ログイン中に一時的に開くポートの到達範囲。[調査記録](../../evidence/2026-11-18-apex-security-review.md#L19)・[起動スクリプト](../../scripts/wrangler-login#L12)・[ログイン手順](../development/wrangler-authentication.md)

## 後日判断すること

同一マシンでのブラウザーログインをループバックに限定できるか、SSH・コンテナ越しの運用を既存の `login:device` で満たせるかを判断する。対応を採用する場合の確認点は、ブラウザーフローの待受アドレスと、運用ガイドに記載するフローの選び方。
