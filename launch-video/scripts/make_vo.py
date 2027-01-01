import asyncio
import os
import sys

sys.path.insert(0, os.path.join(os.environ.get("TEMP", ""), "opencode", "edge-tts"))
import edge_tts

OUT = os.path.join(os.getcwd(), "launch-video", "audio", "vo")
os.makedirs(OUT, exist_ok=True)

VOICE = "en-US-EmmaMultilingualNeural"
RATE = "+8%"
PITCH = "+3Hz"

LINES = {
    "vo1": "Some people deserve more than a text.",
    "vo2": "Your favorite creator. Your oldest friend. Your family. And yes, even your favorite celebrity.",
    "vo3": "Some things are worth saying properly. Say it with Thankful.",
    "vo4": "Write it straight on paper. Add a stamp, a photo, a box for the moment. No forms. No fuss.",
    "vo5": "Seal it. Send a link, or an offline gift file. Free, and no account needed.",
    "vo6": "They get a mystery box, covered in stickers. Tap it open, and your words rise out.",
    "vo7": "Thankful. Write it on paper. Send it as a gift. Link in bio.",
}


async def one(name: str, text: str) -> None:
    out = os.path.join(OUT, f"{name}.mp3")
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
    await communicate.save(out)
    print("wrote", out, os.path.getsize(out))


async def main() -> None:
    await asyncio.gather(*(one(name, text) for name, text in LINES.items()))


asyncio.run(main())
