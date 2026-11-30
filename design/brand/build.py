#!/usr/bin/env python3
"""Build every reward-lens logo file from one geometry.

The mark is the one the site header draws inline (src/components/nav-shell.astro):
an aperture bracket, an origin dot, and two rays leaving it, the objective as
written (blue, up) and the objective as realized (red, down). The wordmark is
"reward-lens" in IBM Plex Mono Medium, converted to outlines so no file depends
on a font being installed. The lockup reproduces the header's layout: a 24 px
mark box, a 12 px gap, 15 px type, both centred on one line.

Colours are the site's light and dark tokens (src/styles/tokens.css). The sage
field used for the avatar, app icons and social cards is the homepage hero's
ground (src/styles/lab-hero.css). The logo itself has no background.

Run from the site root:  python3 design/brand/build.py
Needs fontTools with brotli, rsvg-convert and Pillow.
"""

from __future__ import annotations

import io
import json
import subprocess
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image

SITE = Path(__file__).resolve().parents[2]
PUBLIC = SITE / "public"
BRAND = PUBLIC / "brand"
FONTS = PUBLIC / "fonts"

LIGHT = {"ink": "#1a201d", "ink2": "#4f5854", "written": "#006c98", "realized": "#bf3d27"}
DARK = {"ink": "#e2e7e5", "ink2": "#a3a9a7", "written": "#7cc1e9", "realized": "#ed7761"}
SAGE = "#c9dcd9"
GROUND_DARK = "#080b0a"

NAME = "reward-lens"

# ---------------------------------------------------------------------------
# The mark, in the header's 32-unit box.

STROKE = 2.4
# The header draws the origin as r=1.6 with the default 1-unit stroke (it sits
# outside the 2.4 stroke group), so its visible radius is 2.1. Here it is a
# plain filled disc of that radius.
DOT_R = 2.1
APERTURE = "M7 8.5 L4 8.5 L4 23.5 L7 23.5"
ORIGIN = (8.8, 16.0)
WRITTEN_END = (27.0, 10.5)
REALIZED_END = (27.0, 21.5)


def mark_bounds(stroke: float = STROKE, dot_r: float = DOT_R):
    """Visible extent of the mark, strokes and round caps included."""
    h = stroke / 2
    x0 = 4 - h
    x1 = WRITTEN_END[0] + h
    y0 = min(8.5, WRITTEN_END[1]) - h
    y1 = max(23.5, REALIZED_END[1]) + h
    x0 = min(x0, ORIGIN[0] - dot_r)
    return x0, y0, x1, y1


def mark_group(c: dict | None, transform: str = "", stroke: float = STROKE, dot_r: float = DOT_R,
               ends=(WRITTEN_END, REALIZED_END)) -> str:
    """The mark as SVG. c=None emits classes for a stylesheet to colour."""
    t = f' transform="{transform}"' if transform else ""
    ox, oy = ORIGIN
    w_end, r_end = ends
    if c is None:
        ink = 'class="ink"'
        wr = 'class="written"'
        re_ = 'class="realized"'
        dot = 'class="dot"'
    else:
        ink = f'stroke="{c["ink"]}"'
        wr = f'stroke="{c["written"]}"'
        re_ = f'stroke="{c["realized"]}"'
        dot = f'fill="{c["ink"]}"'
    return (
        f'<g{t} fill="none" stroke-width="{stroke:g}" stroke-linecap="round" stroke-linejoin="round">'
        f'<path {ink} d="{APERTURE}"/>'
        f'<path {wr} d="M{ox:g} {oy:g} L{w_end[0]:g} {w_end[1]:g}"/>'
        f'<path {re_} d="M{ox:g} {oy:g} L{r_end[0]:g} {r_end[1]:g}"/>'
        f'<circle {dot} stroke="none" cx="{ox:g}" cy="{oy:g}" r="{dot_r:g}"/>'
        "</g>"
    )


# ---------------------------------------------------------------------------
# The wordmark, outlined from the self-hosted Plex Mono faces.


def outline(text: str, face: str, size: float, x: float, baseline: float, track_em: float = 0.0):
    """Return (svg path d, (x0, y0, x1, y1)) for text set at size px."""
    font = TTFont(FONTS / face)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    s = size / upm
    pen = SVGPathPen(gs)
    bounds = BoundsPen(gs)
    pen_x = 0.0
    for ch in text:
        g = gs[cmap[ord(ch)]]
        m = (s, 0, 0, -s, x + pen_x * s, baseline)
        g.draw(TransformPen(pen, m))
        g.draw(TransformPen(bounds, m))
        pen_x += g.width + track_em * upm
    return pen.getCommands(), bounds.bounds


# Header layout (nav-shell.astro, tokens.css): mark box 24 px, gap 12 px,
# type 15 px at line-height 1.0, letter-spacing -0.004em, items centred.
MARK_BOX = 24.0
GAP = 12.0
TYPE = 15.0
TRACK = -0.004


def header_baseline() -> float:
    font = TTFont(FONTS / "ibm-plex-mono-latin-500-normal.woff2")
    hh = font["hhea"]
    upm = font["head"].unitsPerEm
    asc, desc = hh.ascent / upm, -hh.descent / upm
    line = TYPE * 1.0
    top = MARK_BOX / 2 - line / 2
    half_leading = (line - (asc + desc) * TYPE) / 2
    return top + half_leading + asc * TYPE


def lockup(c: dict | None, pad: float = 0.0):
    """The horizontal logo in header px. Returns (inner svg, viewBox tuple)."""
    k = MARK_BOX / 32
    mx0, my0, mx1, my1 = (v * k for v in mark_bounds())
    d, (tx0, ty0, tx1, ty1) = outline(
        NAME, "ibm-plex-mono-latin-500-normal.woff2", TYPE, MARK_BOX + GAP, header_baseline(), TRACK
    )
    x0, y0 = min(mx0, tx0) - pad, min(my0, ty0) - pad
    x1, y1 = max(mx1, tx1) + pad, max(my1, ty1) + pad
    word = f'<path class="word" d="{d}"/>' if c is None else f'<path fill="{c["ink"]}" d="{d}"/>'
    body = mark_group(c, f"scale({k:g})") + word
    return body, (x0, y0, x1 - x0, y1 - y0)


# ---------------------------------------------------------------------------
# Files.


def fmt_box(b):
    return " ".join(f"{v:.3f}".rstrip("0").rstrip(".") for v in b)


def adaptive_style(extra_word: bool) -> str:
    word_l = f".word{{fill:{LIGHT['ink']}}}" if extra_word else ""
    word_d = f".word{{fill:{DARK['ink']}}}" if extra_word else ""
    return (
        "<style>"
        f".ink{{stroke:{LIGHT['ink']}}}.dot{{fill:{LIGHT['ink']}}}"
        f".written{{stroke:{LIGHT['written']}}}.realized{{stroke:{LIGHT['realized']}}}{word_l}"
        "@media (prefers-color-scheme:dark){"
        f".ink{{stroke:{DARK['ink']}}}.dot{{fill:{DARK['ink']}}}"
        f".written{{stroke:{DARK['written']}}}.realized{{stroke:{DARK['realized']}}}{word_d}"
        "}</style>"
    )


def mono_colours():
    return {"ink": "currentColor", "written": "currentColor", "realized": "currentColor"}


def svg(view, body, width=None, height=None, title=NAME):
    wh = ""
    if width is not None:
        wh = f' width="{width:g}" height="{height:g}"'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fmt_box(view)}"{wh} role="img" aria-label="{title}">'
        f"<title>{title}</title>{body}</svg>\n"
    )


def write(path: Path, text: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)
    print(f"  {path.relative_to(SITE)}  {len(text.encode()):,} B")


def rasterize(svg_text: str, w: int, h: int) -> Image.Image:
    png = subprocess.run(
        ["rsvg-convert", "-w", str(w), "-h", str(h), "-f", "png"],
        input=svg_text.encode(),
        capture_output=True,
        check=True,
    ).stdout
    return Image.open(io.BytesIO(png)).convert("RGBA")


def save_png(path: Path, img: Image.Image):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, optimize=True)
    print(f"  {path.relative_to(SITE)}  {img.width}x{img.height}  {path.stat().st_size:,} B")


def mark_only_svg(c, pad=0.6):
    x0, y0, x1, y1 = mark_bounds()
    view = (x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)
    if c == "adaptive":
        body = adaptive_style(False) + mark_group(None)
    else:
        body = mark_group(c)
    return svg(view, body, view[2] * 2, view[3] * 2, f"{NAME} mark")


def logo_svg(c, scale=3.0):
    if c == "adaptive":
        body, view = lockup(None, pad=0.5)
        body = adaptive_style(True) + body
    elif c == "mono":
        body, view = lockup(mono_colours(), pad=0.5)
    else:
        body, view = lockup(c, pad=0.5)
    return svg(view, body, view[2] * scale, view[3] * scale)


def tile_svg(size: float, field: str, c: dict, mark_frac: float, radius: float = 0.0,
             stroke: float = STROKE, dot_r: float = DOT_R, nudge: float = 0.0) -> str:
    """The mark centred on a square field. mark_frac is the mark's visible
    width as a share of the side. nudge moves it right, as a share of the side,
    to balance the heavy left (bracket and dot) against the thin rays."""
    x0, y0, x1, y1 = mark_bounds(stroke, dot_r)
    w, h = x1 - x0, y1 - y0
    k = size * mark_frac / w
    tx = (size - w * k) / 2 - x0 * k + nudge * size
    ty = (size - h * k) / 2 - y0 * k
    rect = f'<rect width="{size:g}" height="{size:g}" rx="{radius:g}" fill="{field}"/>'
    return svg((0, 0, size, size), rect + mark_group(c, f"translate({tx:.3f} {ty:.3f}) scale({k:.4f})", stroke, dot_r),
               size, size, f"{NAME} mark")


def favicon_svg(c: dict | None = None) -> str:
    """The tab icon, a small-size master of the mark.

    At 16 px the header geometry blurs: the bracket straddles pixel columns and
    the rays smear into each other. So the bracket is snapped to whole pixels
    (its 15-unit height becomes 16 units, its stroke 2 px at 16 px and 4 px at
    32 px) and the rays open slightly, 9.6 and 22.4 instead of 10.5 and 21.5,
    to keep a visible gap between blue and red. c=None follows the reader's
    colour scheme; a palette gives a fixed-colour copy for the PNG and ICO.
    """
    k = 16 / 15
    tx, ty = 4 - 4 * k, 8 - 8.5 * k
    ends = ((WRITTEN_END[0], 9.6), (REALIZED_END[0], 22.4))
    g = mark_group(c, f"translate({tx:.4f} {ty:.4f}) scale({k:.5f})", 4 / k, 2.6, ends)
    body = (adaptive_style(False) + g) if c is None else g
    return svg((0, 0, 32, 32), body, 32, 32, NAME)


def card_svg(w: int, h: int, sub: str | None, field: str = SAGE, c: dict = LIGHT) -> str:
    """Social preview: the lockup centred on the field, a quiet line below."""
    body, (vx, vy, vw, vh) = lockup(c)
    k = w * 0.62 / vw
    sub_size = 34.0
    gap = 60.0
    block_h = vh * k + (gap + sub_size * 0.72 if sub else 0)
    top = (h - block_h) / 2
    tx = (w - vw * k) / 2 - vx * k
    ty = top - vy * k
    out = f'<rect width="{w}" height="{h}" fill="{field}"/>'
    out += f'<g transform="translate({tx:.3f} {ty:.3f}) scale({k:.4f})">{body}</g>'
    if sub:
        d, (sx0, _, sx1, _) = outline(sub, "ibm-plex-mono-latin-400-normal.woff2", sub_size, 0, 0)
        sw = sx1 - sx0
        base = top + vh * k + gap + sub_size * 0.72
        out += f'<path fill="{c["ink2"]}" transform="translate({(w - sw) / 2 - sx0:.3f} {base:.3f})" d="{d}"/>'
    return svg((0, 0, w, h), out, w, h)


def main():
    print("logo and mark (public/brand)")
    write(BRAND / "logo.svg", logo_svg("adaptive"))
    write(BRAND / "logo-light.svg", logo_svg(LIGHT))
    write(BRAND / "logo-dark.svg", logo_svg(DARK))
    write(BRAND / "logo-mono.svg", logo_svg("mono"))
    write(BRAND / "mark.svg", mark_only_svg("adaptive"))
    write(BRAND / "mark-light.svg", mark_only_svg(LIGHT))
    write(BRAND / "mark-dark.svg", mark_only_svg(DARK))
    write(BRAND / "mark-mono.svg", mark_only_svg(mono_colours()))

    print("raster logo")
    for name, c in (("logo-light", LIGHT), ("logo-dark", DARK)):
        s = logo_svg(c)
        _, (_, _, vw, vh) = lockup(c, pad=0.5)
        width = 1200
        save_png(BRAND / f"{name}.png", rasterize(s, width, round(width * vh / vw)))

    print("avatar and app icons")
    avatar = tile_svg(1024, SAGE, LIGHT, 0.64, nudge=0.012)
    write(BRAND / "avatar.svg", avatar)
    save_png(BRAND / "avatar.png", rasterize(avatar, 1024, 1024))
    avatar_dark = tile_svg(1024, GROUND_DARK, DARK, 0.64, nudge=0.012)
    save_png(BRAND / "avatar-dark.png", rasterize(avatar_dark, 1024, 1024))
    # Home-screen icons: platforms apply their own mask, so the field is a full
    # square and the mark stays inside the maskable safe circle (80%).
    save_png(PUBLIC / "apple-touch-icon.png", rasterize(tile_svg(180, SAGE, LIGHT, 0.62, nudge=0.012), 180, 180).convert("RGB"))
    save_png(PUBLIC / "favicon-512.png", rasterize(tile_svg(512, SAGE, LIGHT, 0.60, nudge=0.012), 512, 512).convert("RGB"))

    print("favicons")
    write(PUBLIC / "favicon.svg", favicon_svg())
    # PNG and ICO cannot follow the colour scheme. They carry the light-scheme
    # colours; browsers that read favicon.svg never use them.
    fixed = favicon_svg(LIGHT)
    small = {px: rasterize(fixed, px, px) for px in (16, 32, 48)}
    save_png(PUBLIC / "favicon-16.png", small[16])
    save_png(PUBLIC / "favicon-32.png", small[32])
    ico = PUBLIC / "favicon.ico"
    small[48].save(ico, sizes=[(16, 16), (32, 32), (48, 48)], append_images=[small[16], small[32]])
    print(f"  {ico.relative_to(SITE)}  16/32/48  {ico.stat().st_size:,} B")

    print("social previews (GitHub repository cards, 1280x640)")
    for name, sub in (
        ("social-preview", "reward-lens.github.io"),
        ("social-preview-grpo-reward-trace", "grpo-reward-trace"),
    ):
        s = card_svg(1280, 640, sub)
        save_png(BRAND / f"{name}.png", rasterize(s, 1280, 640).convert("RGB"))

    manifest = {
        "palette": {"light": LIGHT, "dark": DARK, "sage": SAGE, "ground_dark": GROUND_DARK},
        "geometry": {
            "box": 32,
            "stroke": STROKE,
            "aperture": APERTURE,
            "origin": ORIGIN,
            "origin_r": DOT_R,
            "written_end": WRITTEN_END,
            "realized_end": REALIZED_END,
        },
        "wordmark": {"face": "IBM Plex Mono Medium", "size_px": TYPE, "gap_px": GAP, "mark_box_px": MARK_BOX},
    }
    write(BRAND / "brand.json", json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
