import asyncio
import os
import sys

sys.path.insert(0, os.path.join(os.environ.get("TEMP", ""), "opencode", "edge-tts"))
import edge_tts

OUT = os.path.join(os.getcwd(), "launch-video", "audio", "vo")
os.makedirs(OUT, exist_ok=True)
VOICE = "en-US-EmmaMultilingualNeural"

LINES = {
    "vo5b": ("Seal it. Send a link, or an offline gift file. No account needed.", "+12%"),
    "vo7c": ("Thankful. Write it on paper. Send it as a gift.", "+8%"),
}


async def one(name: str, text: str, rate: str) -> None:
    out = os.path.join(OUT, f"{name}.mp3")
    await edge_tts.Communicate(text, VOICE, rate=rate, pitch="+3Hz").save(out)
    print("wrote", out, os.path.getsize(out))


async def main() -> None:
    await asyncio.gather(*(one(n, t, r) for n, (t, r) in LINES.items()))


asyncio.run(main())
