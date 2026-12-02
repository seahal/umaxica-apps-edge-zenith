# Git・Wrangler の診断ログに残す情報

Git の確認スクリプトは、SSH 以外の origin を拒否するときに URL 全体を標準エラーへ出す。HTTPS URL に資格情報を含めた場合は、その値もログに残る。Wrangler の preview スクリプトはアカウント照合失敗時に `whoami` の結果全体を表示し、操作者のメールや所属・権限が出る場合がある。実際の流出は未確認。[調査記録](../../evidence/2026-11-18-apex-security-review.md#L13)・[Git の失敗分岐](../../scripts/github-readonly-check#L50)・[Wrangler の失敗分岐](../../scripts/deploy-edge-preview#L34)

## 後日判断すること

各エラーの解決に必要な表示を決める。候補は、失敗したチェック名、期待する接続方式、次に確認する設定名。手動の診断で必要な情報と、自動処理が収集ログに残す情報は個別に判断する。[手動の Cloudflare 診断](../../scripts/check-cloudflare#L4)

変更を採用する場合は、架空の remote URL と模擬のアカウント照合結果を使い、終了コードで失敗を判別できること、両出力に資格情報や操作者のメールが含まれないことを確認できる。
