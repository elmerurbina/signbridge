"""SignBridge brand mark: one geometry, exported as SVG and every PNG size.

    python tools/brand/logo.py            # writes into apps/landing/public and apps/web/public
    python tools/brand/logo.py --preview  # also writes tools/brand/preview.png (not committed)

The mark is a bridge: an arch joining a yellow dot (the person who signs) and
a blue dot (the person who speaks). The small joints along the arch echo the
hand landmarks the model tracks. Designed on a 64-unit grid.
"""
from __future__ import annotations

import argparse
import io
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
TARGETS = [ROOT / "apps" / "landing" / "public", ROOT / "apps" / "web" / "public"]

INK, SUN, SKY, WHITE = "#0b2545", "#ffb703", "#8ecae6", "#ffffff"
G = 64
# cubic bezier with high, wide control points -> a round bridge arch (apex y=20)
P0, C1, C2, P1 = (13.0, 39.0), (17.0, 17.0), (47.0, 17.0), (51.0, 39.0)
DECK_Y, DECK_X0, DECK_X1, DECK_W = 47.0, 10.0, 54.0, 3.5  # the road under the arch
STROKE = 5.5
END_R = 5.5
JOINTS = (0.28, 0.5, 0.72)
JOINT_R = 1.9
TILE_R = 15.0


def bez(t: float):
    a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3
    return (a * P0[0] + b * C1[0] + c * C2[0] + d * P1[0],
            a * P0[1] + b * C1[1] + c * C2[1] + d * P1[1])


def svg(tile: bool = True, mono: str | None = None) -> str:
    arc = WHITE if tile else (mono or INK)
    joint = INK if tile else WHITE
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {G} {G}" role="img" aria-label="SignBridge">']
    if tile:
        parts.append(f'<rect width="{G}" height="{G}" rx="{TILE_R}" fill="{INK}"/>')
    gid = "sbDeck" + ("T" if tile else "M")
    parts.append(f'<defs><linearGradient id="{gid}" x1="{DECK_X0}" x2="{DECK_X1}" y1="0" y2="0" gradientUnits="userSpaceOnUse">'
                 f'<stop offset="0" stop-color="{SUN}"/><stop offset="1" stop-color="{SKY}"/></linearGradient></defs>')
    parts.append(f'<path d="M{DECK_X0} {DECK_Y} H{DECK_X1}" stroke="url(#{gid})" '
                 f'stroke-width="{DECK_W}" stroke-linecap="round"/>')
    parts.append(f'<path d="M{P0[0]} {P0[1]} C{C1[0]} {C1[1]} {C2[0]} {C2[1]} {P1[0]} {P1[1]}" fill="none" stroke="{arc}" '
                 f'stroke-width="{STROKE}" stroke-linecap="round"/>')
    for t in JOINTS:
        x, y = bez(t)
        parts.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{JOINT_R}" fill="{joint}"/>')
    parts.append(f'<circle cx="{P0[0]}" cy="{P0[1]}" r="{END_R}" fill="{SUN}"/>')
    parts.append(f'<circle cx="{P1[0]}" cy="{P1[1]}" r="{END_R}" fill="{SKY}"/>')
    parts.append("</svg>")
    return "".join(parts)


def png(size: int, tile: bool = True) -> Image.Image:
    ss = 8
    S = size * ss
    k = S / G
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if tile:
        d.rounded_rectangle((0, 0, S - 1, S - 1), TILE_R * k, fill=INK)
    arc = WHITE if tile else INK
    # deck: a yellow -> blue road joining the two people
    dw = DECK_W * k
    x0, x1 = DECK_X0 * k - dw / 2, DECK_X1 * k + dw / 2
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((x0, DECK_Y * k - dw / 2, x1, DECK_Y * k + dw / 2), dw / 2, fill=255)
    grad = Image.new("RGBA", (S, 1))
    a, b = (255, 183, 3), (142, 202, 230)
    for x in range(S):
        f = min(1.0, max(0.0, (x - x0) / (x1 - x0)))
        grad.putpixel((x, 0), tuple(int(a[i] + (b[i] - a[i]) * f) for i in range(3)) + (255,))
    im.paste(grad.resize((S, S)), (0, 0), mask)
    pts = [bez(i / 400) for i in range(401)]
    w = STROKE * k
    for x, y in pts:  # round-capped thick curve
        d.ellipse((x * k - w / 2, y * k - w / 2, x * k + w / 2, y * k + w / 2), fill=arc)
    for t in (JOINTS if size >= 32 else ()):  # too small to read below 32 px
        x, y = bez(t)
        r = JOINT_R * k
        d.ellipse((x * k - r, y * k - r, x * k + r, y * k + r), fill=INK if tile else WHITE)
    for (x, y), col in ((P0, SUN), (P1, SKY)):
        r = END_R * k
        d.ellipse((x * k - r, y * k - r, x * k + r, y * k + r), fill=col)
    return im.resize((size, size), Image.LANCZOS)


def og_image() -> Image.Image:
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), INK)
    mark = png(220)
    im.paste(mark, (150, (H - 220) // 2), mark)
    d = ImageDraw.Draw(im)
    fonts = Path("C:/Windows/Fonts")
    bold = ImageFont.truetype(str(fonts / "segoeuib.ttf"), 108) if (fonts / "segoeuib.ttf").exists() else ImageFont.load_default(108)
    reg = ImageFont.truetype(str(fonts / "segoeui.ttf"), 38) if (fonts / "segoeui.ttf").exists() else ImageFont.load_default(38)
    d.text((420, 230), "SignBridge", font=bold, fill=WHITE)
    d.text((424, 370), "Real-time sign language  ↔  speech", font=reg, fill=SKY)
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args()
    for out in TARGETS:
        out.mkdir(parents=True, exist_ok=True)
        (out / "logo.svg").write_text(svg(tile=True))
        (out / "logo-mark.svg").write_text(svg(tile=False))
        (out / "favicon.svg").write_text(svg(tile=True))
        for name, size in [("favicon-16x16.png", 16), ("favicon-32x32.png", 32), ("apple-touch-icon.png", 180),
                           ("android-chrome-192x192.png", 192), ("android-chrome-512x512.png", 512)]:
            png(size).save(out / name)
        png(256).save(out / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
        og_image().save(out / "og.png")
    if args.preview:
        sheet = Image.new("RGB", (1200, 700), "#f7f9fc")
        sheet.paste(og_image().resize((800, 420)), (20, 20))
        for i, s in enumerate((512, 180, 64, 32, 16)):
            m = png(s).resize((min(s, 240),) * 2, Image.NEAREST if s < 64 else Image.LANCZOS)
            sheet.paste(m, (850, 20 + i * 0), m) if i == 0 else None
        x = 20
        for s in (128, 64, 32, 16):
            m = png(s)
            sheet.paste(m, (x, 480), m)
            x += s + 40
        mk = png(160, tile=False)
        sheet.paste(mk, (x + 20, 470), mk)
        big = png(300)
        sheet.paste(big, (860, 360), big)
        sheet.save(HERE / "preview.png") if (HERE := Path(__file__).parent) else None
    print("Brand assets written to", ", ".join(str(t.relative_to(ROOT)) for t in TARGETS))


if __name__ == "__main__":
    main()
