# Thankful — launch film

A 40-second, 1080p launch film for Thankful, built in the **Paper Arcade** brand world: cobalt cutting-mat stage, butter-yellow gift box, coral ribbon, die-cut stickers, ink outlines and hard shadows.

## Deliverables

| File | What it is |
| --- | --- |
| `thankful-launch-film.mp4` | Master film: 40s, 1920×1080, 30 fps, H.264 + AAC stereo, −14 LUFS |
| `thankful-launch-poster.jpg` | 1920×1080 end-card poster / video cover |
| `thankful-launch-cover.jpg` | 1920×1080 cover using the four favorite-people cards |
| `thankful-launch-film.srt` | Sidecar captions matching the voiceover |

## What the film says

1. **0–4s · Hook** — *"Some people deserve more than a text."* A plain "thanks!!" bubble gets crossed out and replaced with a butter gift box.
2. **4–12s · Your favorite people** — four sticker-taped cards pop in one by one: **your favorite creator**, **your oldest friend**, **your family**, **your favorite celebrity**.
3. **12–16s · Brand reveal** — *"Some things are worth saying properly. Say it with Thankful."* Title lockup on a cobalt panel over butter.
4. **16–24s · Write it on paper** — the real product flow as motion design: a ruled sheet types *"To Maya, …"*, then a wax seal and a taped photo land on the paper while the stamp / photo / box-for-the-moment cards arrive. Copy: *"No forms. No fuss."*
5. **24–28s · Seal it and send it** — the cursor seals the sheet, confetti pops, and the delivery card shows the two ways it arrives: **share a link** or **send the self-contained `.html` gift file** (works offline).
6. **28–36s · The recipient moment** — the 3D box, stickers, "To Ada", hop, confetti and rising sheet are captured from the **real gift runtime** (`src/gift-runtime/`). The sticky note lands: *"Made Ada's day."*
7. **36–40s · End card** — *"Thankful. Write it on paper. Send it as a gift."* CTA: *"Start a note — link in bio."* No domain is hard-coded because no public production URL is recorded in the repo.

Current product copy is respected: the film says **"Classic notes free"**, **"No account needed"**, **"No subscription"**, **"Link or offline file"** and **"Works offline"** — it does not claim paid extras (occasion boxes, wax & foil stamps, photos) are free.

## Voiceover script

> Some people deserve more than a text.
>
> Your favorite creator. Your oldest friend. Your family. And yes, even your favorite celebrity.
>
> Some things are worth saying properly. Say it with Thankful.
>
> Write it straight on paper. Add a stamp, a photo, a box for the moment. No forms. No fuss.
>
> Seal it. Send a link, or an offline gift file. No account needed.
>
> They get a mystery box, covered in stickers. Tap it open, and your words rise out.
>
> Thankful. Write it on paper. Send it as a gift.

Voice: `en-US-EmmaMultilingualNeural` (Edge TTS, neural), generated at +8% rate / +3 Hz pitch (line 5 at +12%).

## Brand system used

| Token | Value | Use in film |
| --- | --- | --- |
| Paper | `#FFF7E8` | Warm paper scenes, type on cobalt |
| Card | `#FFFDF6` | Sheets, cards, pills |
| Ink | `#17141C` | Type, 2–4px outlines, hard shadows |
| Cobalt | `#2F55E8` | Main stage, actions, links, title panel |
| Butter | `#FFD34E` | Gift box, highlights, title stage, CTA |
| Coral | `#FF5A4A` | "Seal it" stage, ribbon, energy |
| Mint | `#74E0B5` | Stickers, badge accents |
| Sky | `#62C8FF` | Stickers, badge accents |

- **Type:** Bricolage Grotesque 800 (display), Space Grotesk 500–700 (UI/body), Caveat 700 (handwritten notes), system mono for the small "saved on this device" stamp. Fonts are copied from the repo's `@fontsource` packages into `assets/fonts/`.
- **Surfaces:** 2–3px ink borders, hard offset shadows (no blur), 10–30px radii, die-cut stickers (-18°…+20°), washi tape strips, dotted grids.
- **Motion:** bouncy overshoot for card/sticker pops, 500–700ms UI entrances, one confetti pop per moment, 0.72s paper wipe between scenes.
- **Gift box:** captured from the actual three.js gift runtime — not a redrawn imitation.

## How it was built

```
launch-video/
  film.html / film.css / film.js   deterministic 1920×1080 timeline (window.__film.seek(t))
  assets/
    fonts/                         Bricolage Grotesque, Space Grotesk, Caveat
    gift/gift-ada.html             self-contained gift runtime, custom "To Ada" note
    clips/gift/frame-0001…0240.jpg 240-frame opening clip captured from the real gift runtime
  audio/
    vo/*.mp3                       neural voiceover lines
    music-bed.wav                  original 120 BPM / C-major toy-box pop score + synced SFX + VO ducking
    final-mix.wav                  40s master audio, −14 LUFS / −1.5 dBTP
  scripts/
    make-gift.ts                   renders gift-ada.html from src/gift-runtime
    capture-gift.mjs               Playwright recording of the real 3D box opening
    capture-gift-frames.mjs        Slow-motion CDP capture that writes the 240 clip frames
    make_vo.py / make_vo2.py       Edge TTS voiceover generation
    make_music.mjs                 synthesis of the score and sound effects
    mix-audio.mjs                  VO + music mix and loudness master
    preview-stills.mjs             quick QA stills at chosen timestamps
    render-film.mjs                30fps frame renderer (4 parallel Chrome pages)
  frames/                          rendered JPEG frames (generated, safe to delete)
  review/                          QA stills and contact sheets (generated)
```

The gift scene is a 30fps frame sequence embedded in the film timeline: 11 idle frames are slowed across 2.0s to let the box land, frames 11–37 play the real hop/lid pop with a brand confetti burst, then the timeline cuts to the open sheet (frame 76) at ~30.9s. The 3D canvas is oversized and zoom-compensated so the flying lid stays fully in frame through the whole hop, with no edge clipping. The box opens at ~30.0s and the note lands at ~31.1s, with "Made Ada's day." at 32.0s.

## Rebuild

```powershell
# 1. Voiceover (needs edge-tts + Python 3.12 in the environment used here)
py launch-video\scripts\make_vo.py
py launch-video\scripts\make_vo2.py

# 2. Gift scene (optional — assets/clips/gift is already committed-ready)
pnpm exec tsx launch-video\scripts\make-gift.ts
node launch-video\scripts\capture-gift-frames.mjs
# writes 240 frames to assets/clips/gift/; film.js renderS6() maps them onto the timeline

# 3. Music + final audio mix
node launch-video\scripts\make_music.mjs
node launch-video\scripts\mix-audio.mjs

# 4. Frames + MP4
node launch-video\scripts\render-film.mjs
ffmpeg -y -framerate 30 -i launch-video\frames\frame-%05d.jpg -i launch-video\audio\final-mix.wav `
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -profile:v high -level 4.2 `
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart `
  -c:a aac -b:a 192k -ar 48000 -shortest launch-video\thankful-launch-film.mp4
```

QA a still: `node launch-video\scripts\preview-stills.mjs 1.2 10.5 14.25 21.8 27.2 30.4 31.8 38.8`

## Notes

- This folder is production tooling, not part of the TanStack Start app bundle; no app source was modified to make the film.
- The gift runtime file in `assets/gift/` is 715 KB, within the product's 900 KB offline budget; the clip uses the exact fonts, palette, sticker SVGs, stamps and 3D box shipped by the app.
- Music and sound effects are 100% original and synthesized in `make_music.mjs` — no third-party samples or licensing dependencies.
