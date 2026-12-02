# 開発依存の監査結果と CI での扱い

2026-11-18 の監査では `picomatch@4.0.7` の正規表現によるサービス拒否が High と判定され、CI と同じ監査条件で終了コード 1 になった。Vitest やファイル探索・静的解析が依存し、PR の設定変更は glob の入力になり得る。一方、当日の本番依存監査は 0 件で、5 Worker の本番バンドルにも当該パッケージは含まれていなかった。[調査記録](../../evidence/2026-11-18-apex-security-review.md#L54)・[lockfile](../../pnpm-lock.yaml#L3030)・[CI ジョブ](../../.github/workflows/integration.yaml#L40)・[アドバイザリ](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)

## 後日判断すること

- 判断時点の修正版と依存元の更新状況を確認する。監査結果には全依存と本番依存の両方を記録し、CI の入力経路を踏まえて対応を選ぶ。
- 既存の `extract-zip@2.0.1` の例外 2 件には別の適用理由がある。Hurl のインストーラーがチェックサム照合後に使う Windows ZIP 展開処理が対象で、Ubuntu CI は tar.gz を使う。依存更新時には、この前提と例外を外せるかも確認する。[監査例外](../../pnpm-workspace.yaml#L87)
