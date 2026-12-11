// 自動生成ファイル: scripts/sync-from-plugin.py により cronosevar-plugins 正本から同期
// 手動編集せず、プラグイン側を変更したうえで sync-from-plugin.py を再実行してください。
(function (root, factory) {
  const data = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = data;
  }
  root.DANDORI_CATALOG = data;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
  "pluginVersion": "0.6.0",
  "apps": [
    {
      "id": "gmail",
      "name": "Gmail",
      "category": "Google",
      "icon": "gmail.png",
      "connect": "Claude の公式コネクタ「Gmail」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "メールを読む：Gmail で「〇〇」に当てはまる未読メールを探して読む。",
      "writeExample": "返信の下書きを作る：Gmail に返信の下書きを作る。送信はしない。"
    },
    {
      "id": "google-calendar",
      "name": "Google カレンダー",
      "category": "Google",
      "icon": "google-calendar.png",
      "connect": "Claude の公式コネクタ「Google Calendar」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "予定を読む：Google カレンダーで今日の予定を読む。",
      "writeExample": "予定を作る：Google カレンダーに予定を作る。作る前に日時と参加者を見せて確認を取る。"
    },
    {
      "id": "google-drive",
      "name": "Google ドライブ",
      "category": "Google",
      "icon": "google-drive.png",
      "connect": "Claude の公式コネクタ「Google Drive」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "ファイルを読む：Google ドライブで「〇〇」という名前のファイルを探して読む。",
      "writeExample": "ファイルに保存する：結果を Google ドライブに新しいファイルとして保存する。保存する前に確認を取る。"
    },
    {
      "id": "google-meet",
      "name": "Google Meet",
      "category": "Google",
      "icon": "google-meet.png",
      "connect": "Meet だけの公式コネクタは無い。会議のメモは「Google Drive」、会議の予定は「Google Calendar」のコネクタを使う",
      "readOnly": false,
      "hasOfficialConnector": false,
      "readExample": "会議のメモを読む：Google ドライブにある Google Meet の会議のメモ（文字起こし）を探して読む。",
      "writeExample": "Meet の会議を入れる：Google カレンダーに Google Meet つきの予定を作る。作る前に日時と参加者を見せて確認を取る。"
    },
    {
      "id": "google-docs",
      "name": "Google ドキュメント",
      "category": "Google",
      "icon": "google-docs.png",
      "connect": "Claude の公式コネクタ「Google Docs」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "文書を読む：Google ドキュメントで「〇〇」という文書を探して読む。",
      "writeExample": "文書に書く：結果を Google ドキュメントの新しい文書に書く。書く前に確認を取る。"
    },
    {
      "id": "google-sheets",
      "name": "Google スプレッドシート",
      "category": "Google",
      "icon": "google-sheets.png",
      "connect": "Claude の公式コネクタ「Google Sheets」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "表を読む：Google スプレッドシート「〇〇」の表を読む。",
      "writeExample": "表に行を足す：Google スプレッドシート「〇〇」の表の最後に1行足す。足す前に中身を見せて確認を取る。"
    },
    {
      "id": "microsoft365",
      "name": "Microsoft 365",
      "category": "メール・会議・チャット",
      "icon": "microsoft365.svg",
      "connect": "Claude の公式コネクタ「Microsoft 365」でつなぐ（Outlook・Teams・OneDrive・SharePoint。今は探す・読むだけ）",
      "readOnly": true,
      "hasOfficialConnector": true,
      "readExample": "Outlook のメールを読む：Outlook で「〇〇」に当てはまるメールを探して読む。\nTeams のメッセージを読む：Teams の「〇〇」のチャットやチャンネルのメッセージを読む。",
      "writeExample": ""
    },
    {
      "id": "zoom",
      "name": "Zoom",
      "category": "メール・会議・チャット",
      "icon": "zoom.svg",
      "connect": "Claude の公式コネクタ「Zoom」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "会議の記録を読む：Zoom の直近の会議の記録とまとめを読む。",
      "writeExample": "会議を入れる：Zoom の会議を作る。作る前に日時と参加者を見せて確認を取る。"
    },
    {
      "id": "slack",
      "name": "Slack",
      "category": "メール・会議・チャット",
      "icon": "slack.png",
      "connect": "Claude の公式コネクタ「Slack」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "チャンネルを読む：Slack の #〇〇 チャンネルの今日のメッセージを読む。",
      "writeExample": "メッセージを投稿する：Slack の #〇〇 チャンネルに投稿する。投稿する前に文面を見せて確認を取る。"
    },
    {
      "id": "discord",
      "name": "Discord",
      "category": "メール・会議・チャット",
      "icon": "discord.svg",
      "connect": "Claude の公式コネクタは無い。Zapier のコネクタか、Claude Code では Discord の MCP サーバー（非公式）を入れてつなぐ",
      "readOnly": false,
      "hasOfficialConnector": false,
      "readExample": "チャンネルを読む：Discord の #〇〇 チャンネルの新しいメッセージを読む。",
      "writeExample": "メッセージを送る：Discord の #〇〇 チャンネルに送る。送る前に文面を見せて確認を取る。"
    },
    {
      "id": "line",
      "name": "LINE公式アカウント",
      "category": "メール・会議・チャット",
      "icon": "line.svg",
      "connect": "claude.ai のコネクタは無い。Claude Code に LINE ヤフーが出している LINE Bot の MCP サーバーを入れてつなぐ",
      "readOnly": false,
      "hasOfficialConnector": false,
      "readExample": "友だちの情報を読む：LINE公式アカウントの友だちの数とプロフィールを読む。",
      "writeExample": "メッセージを送る：LINE公式アカウントからメッセージを送る。送る前に文面と送る相手を見せて確認を取る。一斉配信は頼まれたときだけ。"
    },
    {
      "id": "dropbox",
      "name": "Dropbox",
      "category": "ファイル",
      "icon": "dropbox.svg",
      "connect": "Claude の公式コネクタ「Dropbox」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "ファイルを読む：Dropbox で「〇〇」という名前のファイルを探して読む。",
      "writeExample": "ファイルに保存する：結果を Dropbox に新しいファイルとして保存する。保存する前に確認を取る。"
    },
    {
      "id": "box",
      "name": "Box",
      "category": "ファイル",
      "icon": "box.svg",
      "connect": "Claude の公式コネクタ「Box」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "ファイルを読む：Box で「〇〇」という名前のファイルを探して読む。",
      "writeExample": "ファイルに保存する：結果を Box に新しいファイルとして保存する。保存する前に確認を取る。"
    },
    {
      "id": "notion",
      "name": "Notion",
      "category": "タスク・メモ",
      "icon": "notion.svg",
      "connect": "Claude の公式コネクタ「Notion」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "ページを読む：Notion で「〇〇」というページを探して読む。",
      "writeExample": "ページを作る：Notion の「〇〇」の下に新しいページを作る。作る前に中身を見せて確認を取る。"
    },
    {
      "id": "trello",
      "name": "Trello",
      "category": "タスク・メモ",
      "icon": "trello.svg",
      "connect": "Claude の公式コネクタ「Trello」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "カードを読む：Trello のボード「〇〇」のカードを読む。",
      "writeExample": "カードを作る：Trello のボード「〇〇」のリスト「〇〇」にカードを作る。作る前に確認を取る。"
    },
    {
      "id": "asana",
      "name": "Asana",
      "category": "タスク・メモ",
      "icon": "asana.svg",
      "connect": "Claude の公式コネクタ「Asana」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "タスクを読む：Asana のプロジェクト「〇〇」のタスクを読む。",
      "writeExample": "タスクを作る：Asana のプロジェクト「〇〇」にタスクを作る。作る前に確認を取る。"
    },
    {
      "id": "hubspot",
      "name": "HubSpot",
      "category": "営業・デザイン",
      "icon": "hubspot.svg",
      "connect": "Claude の公式コネクタ「HubSpot」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "顧客と商談を読む：HubSpot で「〇〇」の会社・連絡先・商談の情報を読む。",
      "writeExample": "記録を更新する：HubSpot の「〇〇」の商談にメモを足す。足す前に中身を見せて確認を取る。"
    },
    {
      "id": "canva",
      "name": "Canva",
      "category": "営業・デザイン",
      "icon": "canva.png",
      "connect": "Claude の公式コネクタ「Canva」でつなぐ",
      "readOnly": false,
      "hasOfficialConnector": true,
      "readExample": "デザインを探す：Canva で「〇〇」のデザインを探して中身を読む。",
      "writeExample": "デザインを作る：Canva で「〇〇」のデザインを作る。公開や共有はしない。"
    }
  ],
  "templates": [
    {
      "id": "inquiry-triage",
      "skillName": "inquiry-triage",
      "name": "問い合わせメールの仕分け",
      "summary": "種類と緊急度を付け、急ぎだけ返信の下書きを作って表にする",
      "sampleInput": "【1通目】\n件名：ログインできなくなりました\n差出人：山田商事 佐藤\n本文：先ほどから管理画面にログインできず、本日の出荷確認が止まっています。至急確認をお願いします。\n\n【2通目】\n件名：10名利用のお見積り依頼\n差出人：高橋企画 鈴木\n本文：来月から10名で導入を検討しています。年払いの料金表と見積書をいただけますか。\n\n【3通目】\n件名：展示会出展のご案内\n差出人：イベント事務局\n本文：秋のビジネス展示会のご出展案内です。資料請求はこちらから。",
      "steps": [
        {
          "kind": "trigger",
          "name": "手で始める",
          "app": "",
          "prompt": "問い合わせが溜まったときに始める。"
        },
        {
          "kind": "input",
          "name": "メールを貼ってもらう",
          "app": "",
          "prompt": "問い合わせメールの本文を1通以上、まとめて貼ってもらう。"
        },
        {
          "kind": "ai",
          "name": "種類と緊急度を付ける",
          "app": "",
          "prompt": "各メールを「見積」「不具合」「その他」に分け、緊急度を高・中・低で付ける。理由を1行添える。"
        },
        {
          "kind": "branch",
          "name": "緊急度で分ける",
          "app": "",
          "prompt": "緊急度が「高」のものは手順5で返信の下書きを作る。それ以外は手順6の一覧に入れるだけ。"
        },
        {
          "kind": "ai",
          "name": "返信の下書きを作る",
          "app": "",
          "prompt": "緊急度「高」のメールに、丁寧な敬語で返信の下書きを作る。約束できない日付や金額は書かない。送信はしない。"
        },
        {
          "kind": "output",
          "name": "一覧の表にする",
          "app": "",
          "prompt": "件名・種類・緊急度・理由・返信案（あれば）の表で出す。"
        }
      ]
    },
    {
      "id": "minutes-to-tasks",
      "skillName": "minutes-to-tasks",
      "name": "議事録からタスクを作る",
      "summary": "決定・宿題・未決を抜き出し、5行のまとめを作る",
      "sampleInput": "12/10 週次定例メモ（参加：代表、田中、佐藤）\n- 展示会チラシの価格表を最新版に差し替えることで合意。田中が金曜までに更新する。\n- 更新後のデザイン確認は代表が月曜午前中に行う。\n- 配布用QRコードの読み込みテストは佐藤が担当。期限は印刷入稿日に合わせて後ほど決める。\n- 来月のセミナー開催場所はまだ決まっておらず、候補3か所を比較中。",
      "steps": [
        {
          "kind": "trigger",
          "name": "手で始める",
          "app": "",
          "prompt": "会議が終わったら始める。"
        },
        {
          "kind": "input",
          "name": "議事録を受け取る",
          "app": "",
          "prompt": "議事録か会議メモを貼ってもらう。"
        },
        {
          "kind": "ai",
          "name": "決定と宿題を抜き出す",
          "app": "",
          "prompt": "決まったこと、宿題（担当者・期限）、まだ決まっていないことに分けて抜き出す。期限が無いものは「未定」と書く。"
        },
        {
          "kind": "ai",
          "name": "共有用に5行でまとめる",
          "app": "",
          "prompt": "参加していない人向けに、会議の要点を5行で書く。"
        },
        {
          "kind": "output",
          "name": "表とまとめを出す",
          "app": "",
          "prompt": "宿題の表（内容・担当・期限）と、5行のまとめを出す。"
        }
      ]
    },
    {
      "id": "one-source-three-posts",
      "skillName": "one-source-three-posts",
      "name": "ひとつのネタを SNS 3本に",
      "summary": "X の投稿3案と note の見出し構成を作る",
      "sampleInput": "毎朝30分かかっていた問い合わせメールの仕分けを、Claude で「分類→急ぎだけ返信下書き→一覧表」の型にしたら、確認込みで5分になった。全部を自動送信せず『下書きまで』で止めるのが安心して続けるコツ。",
      "steps": [
        {
          "kind": "trigger",
          "name": "手で始める",
          "app": "",
          "prompt": "書きたいネタができたら始める。"
        },
        {
          "kind": "input",
          "name": "ネタのメモを受け取る",
          "app": "",
          "prompt": "自分で体験した話や数字のメモを貼ってもらう。"
        },
        {
          "kind": "ai",
          "name": "X の投稿を3案作る",
          "app": "",
          "prompt": "140字以内で3案。1案目は結論から、2案目は数字から、3案目は問いかけから始める。"
        },
        {
          "kind": "ai",
          "name": "note の見出しを作る",
          "app": "",
          "prompt": "note 記事のタイトル案3つと、見出し構成（5つ前後）を作る。"
        },
        {
          "kind": "output",
          "name": "案を並べて出す",
          "app": "",
          "prompt": "X の3案と note の構成を見出しつきで並べる。どれが良いか一言ずつ添える。投稿はしない。"
        }
      ]
    },
    {
      "id": "morning-brief",
      "skillName": "morning-brief",
      "name": "朝の予定とメールのまとめを Slack へ",
      "summary": "Google カレンダーと Gmail を読み、10行のまとめを Slack へ（アプリ連携見本）",
      "sampleInput": "【今日の予定（見本）】\n- 10:00〜11:00 A社 定例ミーティング\n- 15:00〜15:30 見積り確認（社内）\n\n【昨日の夕方からの未読メール（見本）】\n- B社 鈴木様：納品日程の調整について（本日中に返信希望）\n- 会計ソフト通知：今月の請求書が確定しました（返信不要）",
      "steps": [
        {
          "kind": "trigger",
          "name": "毎朝始める",
          "app": "",
          "prompt": "毎朝、仕事を始める前に始める（決まった時刻に動かすときは本格版の案内に沿って設定する）。"
        },
        {
          "kind": "input",
          "name": "今日の予定を読む",
          "app": "Google カレンダー",
          "prompt": "Google カレンダーで今日の予定を読む。"
        },
        {
          "kind": "input",
          "name": "未読メールを読む",
          "app": "Gmail",
          "prompt": "Gmail で昨日の夕方からの未読メールを読む。"
        },
        {
          "kind": "ai",
          "name": "朝のまとめを作る",
          "app": "",
          "prompt": "今日の予定を時間順に並べ、メールは返事が要るものとそうでないものに分けて、10行以内にまとめる。"
        },
        {
          "kind": "output",
          "name": "Slack に投稿する",
          "app": "Slack",
          "prompt": "Slack の自分あてのメッセージ（DM）にまとめを投稿する。投稿する前に文面を見せて確認を取る。"
        }
      ]
    }
  ]
};
});
