#!/usr/bin/env python3
"""Render a carousel spec (JSON) into 1080x1350 PNG slides in Narrativee's brand.

Usage: render.py carousel.json [--out ./out]

Spec:
{
  "handle": "@narrativee",
  "slides": [
    {"type": "cover", "kicker": "Creative strategy", "title": "Your *next winning ad* is in the comments"},
    {"type": "point", "number": 1, "title": "...", "body": "..."},
    {"type": "stat", "value": "64", "label": "copies of one ad, still running after 73 days"},
    {"type": "image", "image": "path/or/url.jpg", "caption": "..."},
    {"type": "anatomy", "title": "...", "image": "ad.jpg",
     "pins": [{"x": 20, "y": 12, "label": "what this part does"}]},  # x/y in % of the image
    {"type": "compare", "title": "...", "rows": [{"label": "Beauty", "from": "20%", "to": "50%"}]},
    {"type": "cta", "title": "Want this for your market?", "keyword": "CROSS"}
  ]
}
Wrap words in *stars* to highlight them in pink.
"""
import argparse
import html
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

WIDTH, HEIGHT = 1080, 1350
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FONT = Path(__file__).resolve().parents[4] / "apps/web/app/fonts/GeistVF.woff"
LOGO = Path(__file__).resolve().parents[4] / "apps/web/public/logo.png"
MARK = LOGO.with_name("icon.svg")
RENDER_TIMEOUT_S = 60

CSS = """
@font-face { font-family: Geist; src: url('%(font)s'); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
body { width: %(w)dpx; height: %(h)dpx; background: #0a0a0a; color: #ffffff;
  font-family: Geist, -apple-system, sans-serif; padding: 96px 88px; display: flex;
  flex-direction: column; position: relative; overflow: hidden; }
body::before { content: ""; position: absolute; inset: 0; opacity: .35;
  background-image: radial-gradient(#262626 2px, transparent 2px); background-size: 36px 36px; }
main { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 40px; }
.hl { color: #ff00c8; }
.kicker { font-size: 34px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #ff00c8; }
.cover h1 { font-size: 104px; line-height: 1.02; font-weight: 750; letter-spacing: -.03em; }
.cover .swipe { font-size: 34px; color: #a1a1aa; }
.number { font-size: 40px; font-weight: 700; color: #ffffff; background: #ff00c8; width: 84px; height: 84px;
  border-radius: 50%%; display: flex; align-items: center; justify-content: center; }
h2 { font-size: 76px; line-height: 1.06; font-weight: 720; letter-spacing: -.02em; }
.body { font-size: 42px; line-height: 1.38; color: #d4d4d8; white-space: pre-line; }
.value { font-size: 300px; line-height: .9; font-weight: 800; letter-spacing: -.05em; color: #ff00c8; }
.label { font-size: 52px; line-height: 1.2; font-weight: 600; }
.image img { width: 100%%; max-height: 820px; object-fit: contain; border-radius: 24px; border: 2px solid #262626; }
.caption { font-size: 38px; line-height: 1.35; color: #d4d4d8; }
.keyword { display: inline-block; font-size: 120px; font-weight: 800; color: #ffffff; background: #ff00c8;
  padding: 12px 48px; border-radius: 24px; letter-spacing: .02em; }
main.anatomy { gap: 28px; padding-bottom: 40px; }
.anatomy h2 { font-size: 64px; }
.shot { position: relative; width: 580px; align-self: center; }
.shot img { width: 100%%; display: block; border-radius: 20px; border: 2px solid #262626; }
.pin, .legend .n { width: 56px; height: 56px; border-radius: 50%%; background: #ff00c8; color: #ffffff;
  font-size: 30px; font-weight: 800; display: flex; align-items: center; justify-content: center; flex: none; }
.pin { position: absolute; transform: translate(-50%%, -50%%); box-shadow: 0 0 0 6px #0a0a0a; }
.legend { display: flex; flex-direction: column; gap: 14px; }
.legend div { display: flex; align-items: center; gap: 24px; font-size: 38px; line-height: 1.2; font-weight: 560; }
.rows { display: flex; flex-direction: column; }
.rows div { display: grid; grid-template-columns: 1fr 190px 70px 190px; align-items: baseline; padding: 26px 0;
  border-bottom: 2px solid #262626; font-size: 44px; color: #d4d4d8; }
.rows b { font-size: 76px; font-weight: 800; text-align: right; color: #ffffff; } .rows b.hl { color: #ff00c8; }
.rows i { font-style: normal; text-align: center; color: #a1a1aa; }
footer { position: relative; display: flex; justify-content: space-between; font-size: 30px; color: #a1a1aa; }
footer { align-items: center; } footer img { height: 44px; display: block; } footer img.mark { height: 52px; margin-right: 4px; }
"""


def rich(text: str) -> str:
    """Escape text, then turn *words* into a pink highlight."""
    return re.sub(r"\*(.+?)\*", r'<span class="hl">\1</span>', html.escape(text))


def image_src(value: str, spec_dir: Path) -> str:
    if re.match(r"https?://", value):
        return html.escape(value)
    path = (spec_dir / value).resolve()
    if not path.is_file():
        sys.exit(f"Image not found: {path}")
    return path.as_uri()


def slide_body(slide: dict, spec_dir: Path) -> str:
    kind = slide.get("type")
    if kind == "cover":
        kicker = f'<div class="kicker">{rich(slide["kicker"])}</div>' if slide.get("kicker") else ""
        return f'{kicker}<h1>{rich(slide["title"])}</h1><div class="swipe">Swipe →</div>'
    if kind == "point":
        number = f'<div class="number">{int(slide["number"])}</div>' if "number" in slide else ""
        body = f'<div class="body">{rich(slide["body"])}</div>' if slide.get("body") else ""
        return f'{number}<h2>{rich(slide["title"])}</h2>{body}'
    if kind == "stat":
        return f'<div class="value">{rich(slide["value"])}</div><div class="label">{rich(slide["label"])}</div>'
    if kind == "image":
        caption = f'<div class="caption">{rich(slide["caption"])}</div>' if slide.get("caption") else ""
        return f'<img src="{image_src(slide["image"], spec_dir)}" alt="">{caption}'
    if kind == "anatomy":
        pins = slide["pins"]
        dots = "".join(f'<span class="pin" style="left:{float(p["x"])}%;top:{float(p["y"])}%">{i}</span>'
                       for i, p in enumerate(pins, 1))
        legend = "".join(f'<div><span class="n">{i}</span>{rich(p["label"])}</div>' for i, p in enumerate(pins, 1))
        return (f'<h2>{rich(slide["title"])}</h2>'
                f'<div class="shot"><img src="{image_src(slide["image"], spec_dir)}" alt="">{dots}</div>'
                f'<div class="legend">{legend}</div>')
    if kind == "compare":
        rows = "".join(f'<div><span>{rich(r["label"])}</span><b>{rich(r["from"])}</b><i>→</i><b class="hl">{rich(r["to"])}</b></div>'
                       for r in slide["rows"])
        return f'<h2>{rich(slide["title"])}</h2><div class="rows">{rows}</div>'
    if kind == "cta":
        return (f'<h2>{rich(slide["title"])}</h2><div class="body">Comment</div>'
                f'<div><span class="keyword">{html.escape(slide["keyword"])}</span></div>')
    sys.exit(f"Unknown slide type: {kind!r}")


def slide_html(slide: dict, index: int, total: int, handle: str, spec_dir: Path) -> str:
    css = CSS % {"font": FONT.as_uri(), "w": WIDTH, "h": HEIGHT}
    return (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css}</style></head>'
            f'<body class="{slide["type"]}"><main class="{slide["type"]}">{slide_body(slide, spec_dir)}</main>'
            f'<footer><span style="display:flex;align-items:center;gap:16px"><img class="mark" src="{MARK.as_uri()}" alt=""><img src="{LOGO.as_uri()}" alt="narrativee">{html.escape(handle)}</span><span>{index}/{total}</span></footer>'
            f'</body></html>')


def render(spec_path: Path, out_dir: Path) -> list[Path]:
    spec = json.loads(spec_path.read_text())
    slides = spec["slides"]
    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    with tempfile.TemporaryDirectory() as tmp:
        for index, slide in enumerate(slides, 1):
            page = Path(tmp) / f"{index:02d}.html"
            page.write_text(slide_html(slide, index, len(slides), spec.get("handle", ""), spec_path.parent))
            png = out_dir / f"{index:02d}.png"
            subprocess.run(
                [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                 "--allow-file-access-from-files", "--virtual-time-budget=3000",
                 f"--window-size={WIDTH},{HEIGHT}", f"--screenshot={png}", page.as_uri()],
                check=True, capture_output=True, timeout=RENDER_TIMEOUT_S,
            )
            written.append(png)
    return written


def self_check() -> None:
    assert rich("a *b* <c>") == 'a <span class="hl">b</span> &lt;c&gt;'
    page = slide_html({"type": "cta", "title": "Go", "keyword": "X<"}, 1, 1, "@h", Path("."))
    assert "X&lt;" in page and "1/1" in page
    pins = {"type": "anatomy", "title": "t", "image": "https://x/a.jpg", "pins": [{"x": 10, "y": 20, "label": "a"}]}
    rows = {"type": "compare", "title": "t", "rows": [{"label": "a", "from": "1", "to": "2"}]}
    assert '<b class="hl">2</b>' in slide_html(rows, 1, 1, "@h", Path("."))
    assert "left:10.0%;top:20.0%" in slide_html(pins, 1, 1, "@h", Path("."))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("spec", nargs="?")
    parser.add_argument("--out")
    parser.add_argument("--self-check", action="store_true")
    args = parser.parse_args()
    if args.self_check:
        self_check()
        print("ok")
        return
    if not args.spec:
        parser.error("spec is required")
    if not os.path.exists(CHROME):
        sys.exit("Google Chrome is required to render slides.")
    spec = Path(args.spec).resolve()
    for png in render(spec, Path(args.out).resolve() if args.out else spec.parent / "slides"):
        print(png)


if __name__ == "__main__":
    main()
