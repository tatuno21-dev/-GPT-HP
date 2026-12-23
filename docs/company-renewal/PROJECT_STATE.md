# 会社紹介ページ　工程6
2026-12-23　redesign/company 専用。工程7の実機検証、最終承認、本番反映は未実施。

## 起動
作業用ブランチのリポジトリのルートから、Range対応の静的サーバーで配信する。Node.jsのある環境なら npx http-server . -p 8080 -c-1 で起動し http://localhost:8080/company/ を開く。試験時は既存のGA4タグへの通信を遮断する。単体確認版はローカルブラウザで動作し、計測を外している。

## 変更一覧
- company/index.html　既存の検索情報、OGP、構造化データ、GA4、本文、事業と会社情報のアンカーを継承。移動用の文言、画像の注記、問い合わせ導線を更新。
- company/experience.css　固定ヘッダー、スマホ下端の操作、画面に固定する映像、事業と会社情報のレイアウト。
- company/experience.js　標準スクロール、画面の向き、先読みと解放、停止と再開、動きの軽減、停留ループ。
- company/flight/　縦横各7本、各3本の停留用動画、冒頭2枚、街の静止画1枚。
- docs/company-renewal/　PROJECT_STATE、DECISIONS、QA_LOG、VISUAL_BIBLE、ASSET_LOG、SHOTLIST。

## 計測案・未実装
flight_clouds はフレーム172への初回到達時、flight_arrival は飛行経由で最終フレームが見えた時、contact_click はメール・電話などの手段を選んだ時。ページ内移動で飛行を省略した場合は到達に含めない。個人情報は送らない。追加には承認が必要。

## 工程7　2026-12-23
確認版V2。回転時の進行率、画像読込時のレイアウト、操作部の視認性、本文リンクを調整。動画、会社情報の本文、電話・メールによる連絡方法は維持。QA_LOG.mdとFIRST_VIEW.mdを参照。承認5待ち。本番未反映。
