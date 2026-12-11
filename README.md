# dandori by クロノスエバー

無料ワークフロー作成ツール「dandori（ダンドリ）」の公式ランディングページおよび Web アプリ本体リポジトリです。

- 公式 LP: https://airy13magellan-max.github.io/dandori/
- 動くアプリ本体（入口版）: `app/index.html`（公開後 URL: `https://airy13magellan-max.github.io/dandori/app/`）

## 構成

- `index.html` / `assets/`: 公式 LP と25アプリ（SNS 7種含む）のアイコン素材
- `app/`: 動く dandori アプリ本体（縦の路線図ビルダー・5種手順・25アプリ連携〔X・Instagram・Threads・YouTube・TikTok・Facebook・note 含む〕・SKILL.md/チャット版/試運転・SKILL.md 逆インポート・複数ワークフロー保存・ライト/ダーク両対応）
- `scripts/sync-from-plugin.py`: 本格版プラグイン（`cronosevar-plugins`）の正本 `format.md`・`templates/` から `app/data/catalog.js` を自動同期
- `scripts/verify-app.mjs`: 書き出し形式・逆インポート・バリデーションの自動検証テスト
- `scripts/build-artifact.py`: Claude.ai アーティファクトへそのまま貼れる単一自己完結 HTML（`dist/dandori-artifact.html`）を自動生成

## 開発・自動化コマンド

```bash
# 本格版プラグイン（../cronosevar-plugins）の正本からアプリ用データを自動同期
python3 scripts/sync-from-plugin.py

# 自動テスト（本格版テンプレートとの1文字単位一致・逆インポート・バリデーション）
node scripts/verify-app.mjs

# Claude.ai アーティファクト用の単一 HTML を自動生成
python3 scripts/build-artifact.py
```
