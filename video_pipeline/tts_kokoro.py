"""
Commercial-safe English Voiceover Generator using Kokoro-82M (Apache 2.0 License).
- Supports kokoro-onnx (Python 3.13+ compatible) OR kokoro (Python 3.10-3.12).
- Includes a zero-dependency silent WAV fallback (--silent-test) for fast local previews.
"""
import argparse
import wave
from pathlib import Path


def generate_silent_wav(out_path: Path, duration_sec: float = 30.0, sample_rate: int = 24000):
    """Zero-dependency silent WAV generator using Python standard library only."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    n_samples = int(duration_sec * sample_rate)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * n_samples)
    print(f"[TTS dry-run] Wrote silent placeholder audio: {out_path}")


def generate_kokoro_wav(text: str, out_path: Path, voice: str = "af_heart", speed: float = 1.0):
    """Generate commercial-safe speech using Kokoro-82M (Apache 2.0)."""
    import numpy as np
    import soundfile as sf

    out_path.parent.mkdir(parents=True, exist_ok=True)

    # Try kokoro (Python 3.10-3.12) first
    try:
        from kokoro import KPipeline

        pipeline = KPipeline(lang_code="a")
        chunks = [audio for _gs, _ps, audio in pipeline(text, voice=voice, speed=speed)]
        if not chunks:
            raise RuntimeError("Kokoro generated no audio chunks.")
        sf.write(str(out_path), np.concatenate(chunks), 24000)
        print(f"[Kokoro TTS] Saved commercial-safe voiceover: {out_path}")
        return
    except ImportError:
        pass

    # Fallback: try kokoro-onnx (Python 3.13+ compatible)
    try:
        from kokoro_onnx import Kokoro

        model_dir = Path(__file__).resolve().parent / "models"
        model_path = model_dir / "kokoro-v1.0.onnx"
        voices_path = model_dir / "voices-v1.0.bin"
        if not model_path.exists() or not voices_path.exists():
            raise FileNotFoundError(
                f"Place kokoro-v1.0.onnx and voices-v1.0.bin inside {model_dir}, or run with --silent-test."
            )
        kokoro = Kokoro(str(model_path), str(voices_path))
        samples, sample_rate = kokoro.create(text, voice=voice, speed=speed, lang="en-us")
        sf.write(str(out_path), samples, sample_rate)
        print(f"[Kokoro-ONNX TTS] Saved commercial-safe voiceover: {out_path}")
        return
    except ImportError:
        raise RuntimeError(
            "Neither 'kokoro' (Python <=3.12) nor 'kokoro-onnx' (Python 3.13+) is installed. "
            "Run with --silent-test to preview animations now, or install kokoro-onnx."
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate commercial-safe Kokoro-82M voiceover WAV")
    parser.add_argument("--text", required=True, help="Narration script text")
    parser.add_argument("--out", required=True, help="Output .wav file path")
    parser.add_argument("--voice", default="af_heart", help="Kokoro preset voice")
    parser.add_argument("--speed", type=float, default=1.0, help="Speech speed multiplier")
    parser.add_argument("--silent-test", action="store_true", help="Write silent WAV without loading Kokoro")
    args = parser.parse_args()

    out = Path(args.out)
    if args.silent_test:
        generate_silent_wav(out)
    else:
        generate_kokoro_wav(args.text, out, voice=args.voice, speed=args.speed)
