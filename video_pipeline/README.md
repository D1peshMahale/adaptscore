# AdaptScore Video & Audio Pipeline (Step 3)

100% **copyright-safe**, zero-watermark, ₹0 software pipeline for Banking Prelims lessons:
- **Animations:** Manim Community Edition (**MIT License**) — zero LaTeX required on Windows.
- **Voiceover:** Kokoro-82M (**Apache 2.0 License**) — runs locally on laptop CPU.
- **Stitching:** FFmpeg — builds **individual targeted fix clips** (`output/clips/*.mp4`) AND stitches them seamlessly into the **1st-visit full lesson** (`output/full_lessons/*.mp4`).

## One-Time Windows Setup (PowerShell)

1. Install **FFmpeg** (if not already installed):
```powershell
winget install Gyan.FFmpeg
```
*(Restart PowerShell after installing FFmpeg so `ffmpeg -version` works.)*

2. Create a Python virtual environment and install dependencies:
```powershell
cd "D:\Projects\AdaptScore IBPS & SBI Prep\video_pipeline"
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Run Your First Test (Fast 480p Preview)

Test animation + FFmpeg stitching in ~30 seconds without downloading TTS weights yet:
```powershell
python build_lesson.py --quality low --silent-test
```

## Run Full HD Production With Kokoro-82M Voiceover (1080p MP4)

```powershell
python build_lesson.py --quality high
```

## Outputs Generated
- `output/clips/bodmas_basics.mp4` — Targeted fix clip for 2nd+ visits
- `output/clips/squares_identities.mp4` — Targeted fix clip for 2nd+ visits
- `output/full_lessons/simplification_full.mp4` — Stitched full lesson for 1st visits
- `output/manifest.json` — Ready to upload to Cloudflare R2 / Supabase Storage and store in `content_assets.video_url`
