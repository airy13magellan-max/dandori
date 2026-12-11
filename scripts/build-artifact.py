#!/usr/bin/env python3
"""Git 管理の app/ から、Claude.ai アーティファクトや単一ファイル配布にそのまま使える
自己完結 HTML（dist/dandori-artifact.html）を自動生成するスクリプト。
"""

from __future__ import annotations

import argparse
import base64
import json
import mimetypes
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP_DIR = ROOT / "app"
ICONS_DIR = ROOT / "assets" / "icons"
DEFAULT_OUT = ROOT / "dist" / "dandori-artifact.html"


def build_inline_icons() -> dict[str, str]:
    icons: dict[str, str] = {}
    for p in sorted(ICONS_DIR.iterdir()):
        if not p.is_file():
            continue
        mime, _ = mimetypes.guess_type(p.name)
        if not mime:
            mime = "image/svg+xml" if p.suffix == ".svg" else "image/png"
        b64 = base64.b64encode(p.read_bytes()).decode("ascii")
        icons[p.name] = f"data:{mime};base64,{b64}"
    return icons


def build_html() -> str:
    html = (APP_DIR / "index.html").read_text(encoding="utf-8")
    css = (APP_DIR / "styles.css").read_text(encoding="utf-8")
    catalog_js = (APP_DIR / "data" / "catalog.js").read_text(encoding="utf-8")
    exporter_js = (APP_DIR / "exporter.js").read_text(encoding="utf-8")
    app_js = (APP_DIR / "app.js").read_text(encoding="utf-8")
    inline_icons = build_inline_icons()

    html = html.replace(
        '<link rel="stylesheet" href="./styles.css">',
        f"<style>\n{css}\n</style>",
    )
    html = html.replace('href="../index.html"', 'href="#top"')

    bundle_scripts = (
        "<script>\n"
        f"window.DANDORI_INLINE_ICONS = {json.dumps(inline_icons, ensure_ascii=False)};\n"
        "</script>\n"
        f"<script>\n{catalog_js}\n</script>\n"
        f"<script>\n{exporter_js}\n</script>\n"
        f"<script>\n{app_js}\n</script>"
    )
    html = html.replace(
        '  <script src="./data/icons.js"></script>\n'
        '  <script src="./data/catalog.js"></script>\n'
        '  <script src="./exporter.js"></script>\n'
        '  <script src="./app.js"></script>',
        bundle_scripts,
    )
    return html


def main() -> int:
    parser = argparse.ArgumentParser(description="dandori 単一 HTML アーティファクトを生成")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()

    bundled = build_html()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(bundled, encoding="utf-8")
    size_kb = len(bundled.encode("utf-8")) / 1024
    print(f"生成完了: {args.out} ({size_kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
