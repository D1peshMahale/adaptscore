"""
AdaptScore Master Lesson Builder (Step 3)
1. Renders each modular micro-clip using Manim CE (MIT License)
2. Generates commercial-safe narration using Kokoro-82M (Apache 2.0) or silent test track
3. Merges video + audio with FFmpeg into individual targeted fix clips (output/clips/*.mp4)
4. Stitches all topic clips seamlessly into a single 1st-visit full lesson (output/full_lessons/*.mp4)
5. Writes output/manifest.json ready to link into AdaptScore backend content_assets.video_url
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

from tts_kokoro import generate_kokoro_wav, generate_silent_wav

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "output"
CLIPS_DIR = OUTPUT_DIR / "clips"
FULL_DIR = OUTPUT_DIR / "full_lessons"
AUDIO_DIR = OUTPUT_DIR / "audio"

# Topic 1: Simplification & Approximation (2 starter micro-clips; add Clips 3-6 for full 10-15m lesson)
TOPIC_CONFIG = {
    "topic_slug": "simplification-approximation",
    "full_lesson_filename": "simplification_full.mp4",
    "clips": [
        {
            "subconcept_tag": "bodmas_basics",
            "clip_order": 1,
            "scene_file": "scenes/simplification_bodmas.py",
            "scene_class": "BodmasBasicsClip",
            "output_mp4": "bodmas_basics.mp4",
            "script": (
                "Welcome to AdaptScore IBPS and SBI Prelims. "
                "In every Banking Prelims exam, five to ten marks come directly from Simplification—speed and zero silly mistakes win here. "
                "Always follow the BODMAS priority ladder: Brackets first, then Of and Orders like percentages and squares, "
                "then Division and Multiplication from left to right, and Addition and Subtraction always last. "
                "Watch this common negative-marking trap: eighteen plus twenty four divided by six times two. "
                "Students who rush left-to-right add eighteen plus twenty four first and get fourteen—which is always Option A as a decoy. "
                "Using BODMAS, divide twenty four by six to get four, multiply by two to get eight, and add eighteen to get twenty six. "
                "Now use parallel chunking on twenty four times five plus eighty four divided by seven minus eighteen. "
                "Split at the plus and minus signs. For times five, halve twenty four to twelve and add a zero to get one hundred twenty mentally. "
                "At the same time, eighty four divided by seven is twelve. Combine them: one hundred twenty plus twelve minus eighteen equals one hundred fourteen. "
                "Finally, try a real Prelims Level-2 problem: twenty percent of one fifty, plus forty eight divided by six times four, minus twelve. "
                "Convert twenty percent to one fifth of one fifty, which is thirty. "
                "Inside the bracket, forty eight divided by six is eight, times four is thirty two. "
                "Thirty plus thirty two minus twelve gives fifty in under fifteen seconds. "
                "Remember: clear brackets and of first, chunk multiply and divide in parallel, and now take your instant ten-question mock!"
            ),
        },
        {
            "subconcept_tag": "squares_identities",
            "clip_order": 2,
            "scene_file": "scenes/squares_shortcut.py",
            "scene_class": "SquaresShortcutClip",
            "output_mp4": "squares_identities.mp4",
            "script": (
                "Here is the two-second a squared minus b squared shortcut for IBPS and SBI Prelims. "
                "Instead of calculating twenty seven squared and thirteen squared separately, "
                "use a minus b multiplied by a plus b. "
                "Twenty seven minus thirteen is fourteen, and twenty seven plus thirteen is forty. "
                "Fourteen times forty is five hundred sixty. "
                "Subtract once, add once, and multiply—zero rough work needed."
            ),
        },
    ],
}


def run_cmd(cmd: list[str]):
    print(f">>> {' '.join(cmd)}")
    subprocess.run(cmd, check=True)


def find_rendered_mp4(scene_file: str, scene_class: str, quality_dir: str) -> Path:
    stem = Path(scene_file).stem
    candidate = BASE_DIR / "media" / "videos" / stem / quality_dir / f"{scene_class}.mp4"
    if not candidate.exists():
        raise FileNotFoundError(f"Expected Manim render not found: {candidate}")
    return candidate


def merge_video_audio(video_path: Path, audio_path: Path, out_mp4: Path):
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    # Pad/trim cleanly so full animation plays with crisp AAC audio
    run_cmd([
        "ffmpeg", "-y",
        "-i", str(video_path),
        "-i", str(audio_path),
        "-c:v", "copy",
        "-c:a", "aac",
        "-strict", "-2",
        "-b:a", "128k",
        "-shortest",
        str(out_mp4),
    ])


def stitch_full_lesson(clip_paths: list[Path], out_mp4: Path):
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    concat_file = OUTPUT_DIR / "concat_list.txt"
    lines = [f"file '{p.resolve().as_posix()}'" for p in clip_paths]
    concat_file.write_text("\n".join(lines), encoding="utf-8")
    run_cmd([
        "ffmpeg", "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", str(concat_file),
        "-c", "copy",
        str(out_mp4),
    ])


def main():
    parser = argparse.ArgumentParser(description="Build AdaptScore micro-clips & stitched full lesson")
    parser.add_argument("--quality", choices=["low", "high"], default="low", help="low=480p fast preview, high=1080p production")
    parser.add_argument("--silent-test", action="store_true", help="Use silent WAV instead of Kokoro TTS for quick local test")
    args = parser.parse_args()

    q_flag = "-ql" if args.quality == "low" else "-qh"
    q_dir = "480p15" if args.quality == "low" else "1080p60"

    CLIPS_DIR.mkdir(parents=True, exist_ok=True)
    FULL_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    built_clips = []
    manifest_clips = []

    for clip in TOPIC_CONFIG["clips"]:
        scene_path = BASE_DIR / clip["scene_file"]
        run_cmd([sys.executable, "-m", "manim", q_flag, str(scene_path), clip["scene_class"]])

        raw_mp4 = find_rendered_mp4(clip["scene_file"], clip["scene_class"], q_dir)
        wav_path = AUDIO_DIR / f"{clip['subconcept_tag']}.wav"

        if args.silent_test:
            generate_silent_wav(wav_path, duration_sec=30.0)
        else:
            generate_kokoro_wav(clip["script"], wav_path)

        final_clip = CLIPS_DIR / clip["output_mp4"]
        merge_video_audio(raw_mp4, wav_path, final_clip)
        built_clips.append(final_clip)
        manifest_clips.append({
            "subconcept_tag": clip["subconcept_tag"],
            "clip_order": clip["clip_order"],
            "local_file": str(final_clip.relative_to(BASE_DIR)),
            "usage": "2nd+ visit targeted fix clip",
        })

    full_lesson_mp4 = FULL_DIR / TOPIC_CONFIG["full_lesson_filename"]
    stitch_full_lesson(built_clips, full_lesson_mp4)

    manifest = {
        "topic_slug": TOPIC_CONFIG["topic_slug"],
        "first_visit_full_lesson": str(full_lesson_mp4.relative_to(BASE_DIR)),
        "targeted_fix_clips": manifest_clips,
    }
    manifest_path = OUTPUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"\nDONE! Built {len(built_clips)} micro-clips + 1 stitched full lesson.")
    print(f"Manifest saved at: {manifest_path}")


if __name__ == "__main__":
    main()
