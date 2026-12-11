#!/usr/bin/env python3
"""cronosevar-plugins の正本（format.md / templates/*.md）から
dandori 入口版アプリ用のカタログ（app/data/catalog.js）を自動生成するスクリプト。
"""

from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

DANDORI_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_PLUGIN_DIR = DANDORI_ROOT.parent / "cronosevar-plugins" / "plugins" / "dandori"
OUTPUT_JS = DANDORI_ROOT / "app" / "data" / "catalog.js"
OUTPUT_ICONS_JS = DANDORI_ROOT / "app" / "data" / "icons.js"
ICONS_DIR = DANDORI_ROOT / "assets" / "icons"

APP_ICON_MAP = {
    "Gmail": "gmail.png",
    "Google カレンダー": "google-calendar.png",
    "Google ドライブ": "google-drive.png",
    "Google Meet": "google-meet.png",
    "Google ドキュメント": "google-docs.png",
    "Google スプレッドシート": "google-sheets.png",
    "Microsoft 365": "microsoft365.svg",
    "Zoom": "zoom.svg",
    "Slack": "slack.png",
    "Discord": "discord.svg",
    "LINE公式アカウント": "line.svg",
    "X": "x.svg",
    "Instagram": "instagram.svg",
    "Threads": "threads.svg",
    "YouTube": "youtube.svg",
    "TikTok": "tiktok.svg",
    "Facebook": "facebook.svg",
    "note": "note.svg",
    "Dropbox": "dropbox.svg",
    "Box": "box.svg",
    "Notion": "notion.svg",
    "Trello": "trello.svg",
    "Asana": "asana.svg",
    "HubSpot": "hubspot.svg",
    "Canva": "canva.png",
}

TEMPLATE_ORDER = [
    "inquiry-triage",
    "minutes-to-tasks",
    "one-source-three-posts",
    "morning-brief",
]

TEMPLATE_META = {
    "inquiry-triage": {
        "summary": "種類と緊急度を付け、急ぎだけ返信の下書きを作って表にする",
        "sampleInput": (
            "【1通目】\n件名：ログインできなくなりました\n差出人：山田商事 佐藤\n"
            "本文：先ほどから管理画面にログインできず、本日の出荷確認が止まっています。至急確認をお願いします。\n\n"
            "【2通目】\n件名：10名利用のお見積り依頼\n差出人：高橋企画 鈴木\n"
            "本文：来月から10名で導入を検討しています。年払いの料金表と見積書をいただけますか。\n\n"
            "【3通目】\n件名：展示会出展のご案内\n差出人：イベント事務局\n"
            "本文：秋のビジネス展示会のご出展案内です。資料請求はこちらから。"
        ),
    },
    "minutes-to-tasks": {
        "summary": "決定・宿題・未決を抜き出し、5行のまとめを作る",
        "sampleInput": (
            "12/10 週次定例メモ（参加：代表、田中、佐藤）\n"
            "- 展示会チラシの価格表を最新版に差し替えることで合意。田中が金曜までに更新する。\n"
            "- 更新後のデザイン確認は代表が月曜午前中に行う。\n"
            "- 配布用QRコードの読み込みテストは佐藤が担当。期限は印刷入稿日に合わせて後ほど決める。\n"
            "- 来月のセミナー開催場所はまだ決まっておらず、候補3か所を比較中。"
        ),
    },
    "one-source-three-posts": {
        "summary": "X の反応を読み、X・Instagram・note の3媒体向け案を作って確認のうえ X へ投稿・予約（SNS 連携見本）",
        "sampleInput": (
            "毎朝30分かかっていた問い合わせメールの仕分けを、Claude で「分類→急ぎだけ返信下書き→一覧表」の型にしたら、"
            "確認込みで5分になった。全部を自動送信せず『下書きまで』で止めるのが安心して続けるコツ。"
        ),
    },
    "morning-brief": {
        "summary": "Google カレンダーと Gmail を読み、10行のまとめを Slack へ（アプリ連携見本）",
        "sampleInput": (
            "【今日の予定（見本）】\n"
            "- 10:00〜11:00 A社 定例ミーティング\n"
            "- 15:00〜15:30 見積り確認（社内）\n\n"
            "【昨日の夕方からの未読メール（見本）】\n"
            "- B社 鈴木様：納品日程の調整について（本日中に返信希望）\n"
            "- 会計ソフト通知：今月の請求書が確定しました（返信不要）"
        ),
    },
}

KIND_NAME_TO_ID = {
    "起動": "trigger",
    "受け取る": "input",
    "AIで処理": "ai",
    "分ける": "branch",
    "出力": "output",
}


def parse_apps(format_md: Path) -> list[dict]:
    text = format_md.read_text(encoding="utf-8")
    apps: dict[str, dict] = {}
    order: list[str] = []

    in_conn = False
    for line in text.splitlines():
        if line.startswith("| 分け | アプリ | つなぎ方 |"):
            in_conn = True
            continue
        if in_conn:
            if not line.startswith("|"):
                break
            if line.startswith("|---"):
                continue
            parts = [p.strip() for p in line.strip("|").split("|")]
            if len(parts) == 3:
                category, name, connect = parts
                icon = APP_ICON_MAP.get(name)
                if not icon:
                    raise ValueError(f"アイコン未定義のアプリ: {name}")
                apps[name] = {
                    "id": Path(icon).stem,
                    "name": name,
                    "category": category,
                    "icon": icon,
                    "connect": connect,
                    "readOnly": name == "Microsoft 365",
                    "draftOnly": name == "note",
                    "hasOfficialConnector": not any(
                        kw in connect for kw in ("公式コネクタは無い", "コネクタは無い")
                    ),
                    "readExample": "",
                    "writeExample": "",
                }
                order.append(name)

    in_ex = False
    for line in text.splitlines():
        if line.startswith("| アプリ | 受け取る | 出力 |"):
            in_ex = True
            continue
        if in_ex:
            if not line.startswith("|"):
                break
            if line.startswith("|---"):
                continue
            parts = [p.strip() for p in line.strip("|").split("|")]
            if len(parts) == 3:
                name, read_ex, write_ex = parts
                if name in apps:
                    apps[name]["readExample"] = read_ex.replace("<br>", "\n")
                    apps[name]["writeExample"] = (
                        "" if write_ex.startswith("（作らない") else write_ex.replace("<br>", "\n")
                    )

    return [apps[n] for n in order]


def parse_template(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n\n(.*)$", text, re.S)
    if not m:
        raise ValueError(f"frontmatter が不正: {path}")
    fm, body = m.group(1), m.group(2)
    skill_name = re.search(r"^name:\s*(.+)$", fm, re.M).group(1).strip()
    wf_name = re.search(r"^# (.+)$", body, re.M).group(1).strip()

    steps_block = re.search(r"## 手順\n\n(.*?)\n\n## ", body, re.S).group(1)
    steps: list[dict] = []
    current: dict | None = None
    for line in steps_block.splitlines():
        hm = re.match(r"^(\d+)\. \*\*(.+?)\*\*（(.+?)）$", line)
        if hm:
            if current:
                current["prompt"] = "\n".join(current.pop("_lines"))
                steps.append(current)
            meta = hm.group(3)
            if "・" in meta:
                kind_ja, app_name = meta.split("・", 1)
            else:
                kind_ja, app_name = meta, ""
            current = {
                "kind": KIND_NAME_TO_ID[kind_ja],
                "name": hm.group(2).strip(),
                "app": app_name,
                "_lines": [],
            }
        elif current is not None and line.startswith("   "):
            current["_lines"].append(line[3:])
    if current:
        current["prompt"] = "\n".join(current.pop("_lines"))
        steps.append(current)

    meta_extra = TEMPLATE_META.get(skill_name, {})
    return {
        "id": skill_name,
        "skillName": skill_name,
        "name": wf_name,
        "summary": meta_extra.get("summary", ""),
        "sampleInput": meta_extra.get("sampleInput", ""),
        "steps": steps,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="cronosevar-plugins 正本から dandori catalog.js を生成")
    parser.add_argument("--plugin-dir", type=Path, default=DEFAULT_PLUGIN_DIR)
    parser.add_argument("--check", action="store_true", help="差分がある場合に非ゼロ終了")
    args = parser.parse_args()

    plugin_dir: Path = args.plugin_dir
    plugin_json = json.loads((plugin_dir / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
    format_md = plugin_dir / "skills" / "dandori" / "references" / "format.md"
    templates_dir = plugin_dir / "skills" / "dandori" / "templates"

    apps = parse_apps(format_md)
    template_files = {p.stem: p for p in templates_dir.glob("*.md")}
    ordered_keys = [k for k in TEMPLATE_ORDER if k in template_files] + sorted(
        k for k in template_files if k not in TEMPLATE_ORDER
    )
    templates = [parse_template(template_files[k]) for k in ordered_keys]

    catalog = {
        "pluginVersion": plugin_json["version"],
        "apps": apps,
        "templates": templates,
    }

    js_content = (
        "// 自動生成ファイル: scripts/sync-from-plugin.py により cronosevar-plugins 正本から同期\n"
        "// 手動編集せず、プラグイン側を変更したうえで sync-from-plugin.py を再実行してください。\n"
        "(function (root, factory) {\n"
        "  const data = factory();\n"
        "  if (typeof module === 'object' && module.exports) {\n"
        "    module.exports = data;\n"
        "  }\n"
        "  root.DANDORI_CATALOG = data;\n"
        "})(typeof globalThis !== 'undefined' ? globalThis : this, function () {\n"
        "  return " + json.dumps(catalog, ensure_ascii=False, indent=2) + ";\n"
        "});\n"
    )

    icons_map: dict[str, str] = {}
    for app in apps:
        icon_file = ICONS_DIR / app["icon"]
        if not icon_file.exists():
            raise FileNotFoundError(f"アイコンが見つかりません: {icon_file}")
        mime, _ = mimetypes.guess_type(icon_file.name)
        if not mime:
            mime = "image/svg+xml" if icon_file.suffix == ".svg" else "image/png"
        b64 = base64.b64encode(icon_file.read_bytes()).decode("ascii")
        icons_map[app["icon"]] = f"data:{mime};base64,{b64}"

    icons_js_content = (
        "// 自動生成ファイル: scripts/sync-from-plugin.py により assets/icons/ から同期\n"
        "(function (root, factory) {\n"
        "  const data = factory();\n"
        "  if (typeof module === 'object' && module.exports) {\n"
        "    module.exports = data;\n"
        "  }\n"
        "  root.DANDORI_INLINE_ICONS = data;\n"
        "})(typeof globalThis !== 'undefined' ? globalThis : this, function () {\n"
        "  return " + json.dumps(icons_map, ensure_ascii=False) + ";\n"
        "});\n"
    )

    if args.check:
        cat_ok = OUTPUT_JS.exists() and OUTPUT_JS.read_text(encoding="utf-8") == js_content
        icons_ok = OUTPUT_ICONS_JS.exists() and OUTPUT_ICONS_JS.read_text(encoding="utf-8") == icons_js_content
        if not (cat_ok and icons_ok):
            print("ERROR: app/data/ が正本と同期されていません。", file=sys.stderr)
            print("実行してください: python3 scripts/sync-from-plugin.py", file=sys.stderr)
            return 1
        print(f"OK: catalog.js / icons.js は cronosevar-plugins v{catalog['pluginVersion']} と完全同期済みです。")
        return 0

    OUTPUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JS.write_text(js_content, encoding="utf-8")
    OUTPUT_ICONS_JS.write_text(icons_js_content, encoding="utf-8")
    print(
        f"同期完了: {OUTPUT_JS} & {OUTPUT_ICONS_JS} "
        f"(v{catalog['pluginVersion']}, アプリ {len(apps)}件, ひな形 {len(templates)}件)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
