"""Publish a demo recorded with the live app to the landing page.

    python tools/demo-video/publish.py ~/Downloads/signbridge-demo.webm [--start 3.5] [--end 98]

The web app's "Grabar demo" button records the real conversation (screen +
microphone + the app's synthesised voice) and stops by itself at 1:55. This
script trims it, re-encodes it as web-friendly H.264/AAC 1080p, enforces the
1:55 limit and writes:

    apps/landing/public/demo/signbridge-demo.mp4
    apps/landing/public/demo/poster.jpg

Requires: pip install imageio-ffmpeg
"""
from __future__ import annotations

import argparse
import re
import subprocess
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "apps" / "landing" / "public" / "demo"
MAX_SECONDS = 115.0


def duration(ffmpeg: str, path: Path) -> float:
    # webm from MediaRecorder often has no duration header; decode to measure
    out = subprocess.run([ffmpeg, "-i", str(path), "-f", "null", "-"], capture_output=True, text=True).stderr
    times = re.findall(r"time=(\d+):(\d+):([\d.]+)", out)
    if not times:
        raise SystemExit(f"Could not read {path}")
    h, m, s = times[-1]
    return int(h) * 3600 + int(m) * 60 + float(s)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("recording", type=Path)
    ap.add_argument("--start", type=float, default=0.0, help="seconds to cut from the beginning")
    ap.add_argument("--end", type=float, default=None, help="cut everything after this second")
    ap.add_argument("--poster-at", type=float, default=None, help="second of the clip to use as the poster")
    args = ap.parse_args()

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    total = duration(ffmpeg, args.recording)
    end = min(args.end or total, total)
    length = end - args.start
    if length > MAX_SECONDS:
        print(f"Recording is {length:.1f}s; keeping the first {MAX_SECONDS:.0f}s (limit 1:55).")
        length = MAX_SECONDS

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / "signbridge-demo.mp4"
    subprocess.run([
        ffmpeg, "-y", "-loglevel", "error", "-ss", f"{args.start}", "-i", str(args.recording), "-t", f"{length}",
        "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x0b2545,fps=30",
        "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p",
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "128k", "-ar", "48000",
        "-movflags", "+faststart", str(out),
    ], check=True)
    poster_at = args.poster_at if args.poster_at is not None else min(20.0, length / 3)
    subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-ss", f"{poster_at}", "-i", str(out), "-frames:v", "1",
                    "-q:v", "3", str(OUT_DIR / "poster.jpg")], check=True)
    print(f"Wrote {out} ({out.stat().st_size / 1e6:.1f} MB, {length:.1f}s) and poster.jpg")


if __name__ == "__main__":
    main()
