# Voice Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> Execution note: those sub-skills are not installed in this workspace, so this plan is executed inline in the planning session.

**Goal:** A sender can record up to 30 seconds of voice that plays when the recipient taps the box open. Voice is the second paid option and reuses the ₦500 premium seal from Batch 4.

**Architecture (subject to the spike):** The recording is stored with the note and travels inside the gift document as a `data:` audio URL, so the link version and the offline `.html` behave identically and the gift runtime keeps making no network requests.

**Tech Stack:** `MediaRecorder`, `getUserMedia`, an inline `<audio>` element in the gift runtime, zod v4, Drizzle/Neon, Vitest, Playwright.

## Why this plan starts with a spike

Phones do not agree on a recording format, and a voice note is useless if the recipient's phone cannot play it. What is known today (checked 2026-12-17 against published browser notes):

- Chrome and Firefox record WebM with Opus. They write MP4 only when the operating system offers an encoder.
- Safari on iOS and macOS wrote only MP4 with AAC until Safari 18.4, which added WebM.
- Sources disagree on whether iOS Safari plays WebM with Opus in a plain `<audio>` element.

So the open questions can only be answered on real devices:

| Question | How the spike answers it |
|---|---|
| Which formats can each target browser record? | `MediaRecorder.isTypeSupported` table, plus the real `mimeType` of a recording |
| Can an iPhone play a note recorded on an Android phone? | Play the Android file on the iPhone |
| Can an Android phone play a note recorded on an iPhone? | Play the iPhone file on the Android phone |
| How large is 30 seconds? | File size reported per device |

The answers pick the encoding path. Writing step-level implementation tasks before that would mean guessing at code that may be thrown away, so this document fully specifies the spike and lists the build tasks by file and interface. The build tasks are expanded to step level once the spike's table is filled in.

## Global Constraints

- Voice is **premium**: it needs the same verified, unused ₦500 order as an occasion box. The server decides this, never the client.
- **Only the sender pays.** The recipient never sees a price.
- Gift runtime stays **dependency-free**: no network requests, no external URLs, strict CSP. Audio arrives as a `data:` URL inside the document.
- Every animation and the recording UI respect `prefers-reduced-motion`.
- Microphone access is asked for only when the sender taps the record button, and only while recording.
- Component files stay under **100 lines**.

---

### Task V1: Spike — recording and playback matrix on real devices

**Files:**
- Create (temporary, never shipped): `public/voice-spike.html`
- Create: `docs/notes/voice-spike-results.md`

**Interfaces:**
- Produces: a filled results table and one decision from the table below.

- [ ] **Step 1: Write the spike page**

`public/voice-spike.html` — plain HTML and script, no build step:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Thankful voice spike</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 16px; line-height: 1.5; }
      button, input { font: inherit; font-size: 16px; margin: 4px 0; }
      pre { background: #f4f4f4; padding: 8px; overflow: auto; white-space: pre-wrap; }
      table { border-collapse: collapse; }
      td, th { border: 1px solid #ccc; padding: 4px 8px; text-align: left; }
    </style>
  </head>
  <body>
    <h1>Voice spike</h1>
    <p id="agent"></p>
    <h2>Can record</h2>
    <table id="record"><tr><th>type</th><th>isTypeSupported</th></tr></table>
    <h2>Can play</h2>
    <table id="play"><tr><th>type</th><th>canPlayType</th></tr></table>
    <h2>Record 8 seconds</h2>
    <button id="start">Record</button>
    <button id="stop" disabled>Stop</button>
    <pre id="result">not recorded yet</pre>
    <audio id="player" controls></audio>
    <h2>Play a file from another device</h2>
    <input id="file" type="file" accept="audio/*" />
    <pre id="fileResult">no file chosen</pre>
    <h2>Summary to copy</h2>
    <pre id="summary"></pre>
    <script>
      const TYPES = [
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
        'audio/webm;codecs=opus',
        'audio/webm',
      ]
      const recordRows = document.getElementById('record')
      const playRows = document.getElementById('play')
      const canRecord = {}
      const canPlay = {}
      for (const type of TYPES) {
        canRecord[type] = window.MediaRecorder ? MediaRecorder.isTypeSupported(type) : false
        const r = recordRows.insertRow(-1)
        r.insertCell(-1).textContent = type
        r.insertCell(-1).textContent = String(canRecord[type])
        const probe = document.createElement('audio')
        canPlay[type] = probe.canPlayType(type) || 'no'
        const p = playRows.insertRow(-1)
        p.insertCell(-1).textContent = type
        p.insertCell(-1).textContent = canPlay[type]
      }
      document.getElementById('agent').textContent = navigator.userAgent

      let recorder = null
      let chunks = []
      let startedAt = 0
      let recorded = null
      const result = document.getElementById('result')

      function paintSummary() {
        document.getElementById('summary').textContent = JSON.stringify(
          { userAgent: navigator.userAgent, canRecord, canPlay, recorded }, null, 2)
      }
      paintSummary()

      document.getElementById('start').onclick = async () => {
        chunks = []
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mimeType = TYPES.find((type) => canRecord[type]) || ''
        recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
        recorder.onstop = () => {
          for (const track of stream.getTracks()) track.stop()
          const blob = new Blob(chunks, { type: recorder.mimeType || 'application/octet-stream' })
          recorded = {
            mimeType: recorder.mimeType || '(none)',
            bytes: blob.size,
            seconds: Math.round((Date.now() - startedAt) / 100) / 10,
          }
          result.textContent = JSON.stringify(recorded, null, 2)
          document.getElementById('player').src = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = document.getElementById('player').src
          link.download = 'voice-spike-' + (blob.type.includes('mp4') ? 'iphone-or-mp4' : 'android-or-webm')
          link.textContent = 'Download this recording to test on the other device'
          result.after(link)
          paintSummary()
        }
        startedAt = Date.now()
        recorder.start()
        document.getElementById('stop').disabled = false
      }

      document.getElementById('stop').onclick = () => {
        if (recorder && recorder.state !== 'inactive') recorder.stop()
        document.getElementById('stop').disabled = true
      }

      document.getElementById('file').onchange = (event) => {
        const file = event.target.files[0]
        const out = document.getElementById('fileResult')
        if (!file) return
        const player = document.getElementById('player')
        player.src = URL.createObjectURL(file)
        player.play().then(
          () => { out.textContent = 'PLAYS  (' + file.type + ', ' + file.size + ' bytes)' },
          (error) => { out.textContent = 'DOES NOT PLAY  (' + file.type + ', ' + file.size + ' bytes) ' + error.message })
      }
    </script>
  </body>
</html>
```

- [ ] **Step 2: Put the page where phones can reach it**

The microphone needs a secure context, so the page is served over HTTPS from a preview deployment.

```bash
git add public/voice-spike.html
git commit -m "spike: voice recording format test page (temporary)"
vercel deploy
```

Expected: a preview URL ending in `.vercel.app`. Open `<preview>/voice-spike.html` on each device.

- [ ] **Step 3: Run the matrix and write it down**

On each device: tap **Record**, speak for about 8 seconds, tap **Stop**, note the reported `mimeType`, bytes and seconds, then use **Download this recording** to keep the file.

| Device | Browser and version | Records (`mimeType`) | Size of 8 s | Plays iPhone file | Plays Android file |
|---|---|---|---|---|---|
| iPhone (iOS Safari) | | | | own file | |
| Android (Chrome) | | | | | own file |
| Android (Firefox), if available | | | | | |
| Desktop (Chromium) | | | | | |

Move each downloaded file to the other device (AirDrop, WhatsApp to yourself, a cable) and play it with **Play a file from another device**. Record "PLAYS" or "DOES NOT PLAY" for every cell in `docs/notes/voice-spike-results.md`, together with the summary JSON from each device.

- [ ] **Step 4: Decide the encoding path**

Pick the first row whose condition is met, and write the choice at the top of the results file.

| Condition | Path |
|---|---|
| Every target browser records `audio/mp4` with AAC | **A.** Record MP4/AAC everywhere. Store the mime type. No transcoding. |
| iOS Safari plays the WebM/Opus file recorded on Android, and Android plays the MP4 file recorded on iOS | **B.** Record whatever the device supports best (WebM/Opus first, MP4 as fallback). Store the mime type next to the audio. No transcoding. |
| Neither | **C.** Transcode to MP4/AAC before sealing. The tool is chosen from the failing cells: a server-side transcode in the server function, or a browser-side re-encode before upload. |

- [ ] **Step 5: Remove the spike page**

```bash
git rm public/voice-spike.html
git commit -m "spike: remove voice format test page"
```

---

### Build tasks (expanded to step level after Task V1)

These are listed by file and interface so the shape of the feature is fixed now. Each one ships as its own vertical slice, in this order.

**V2 — Record a voice note (no payment yet)**

| File | Responsibility |
|---|---|
| `src/lib/voice.ts` | Limits (`VOICE_MAX_MS = 30_000`, `VOICE_MIN_MS = 1_000`, `VOICE_MAX_BYTES = 200_000`), the mime preference list from the spike decision, `pickRecordingMimeType(isSupported)` |
| `src/hooks/use-voice-recorder.ts` | Start, stop, cancel, elapsed time, the resulting `{ dataUrl, mime, durationMs }` |
| `src/components/desk/voice-sticker.tsx` | A die-cut mic sticker on the sheet: tap to record, a growing ink ring for elapsed time, tap again to stop, then play / re-record / remove |
| `src/lib/draft-schema.ts` | Optional `voice` on a draft so the recording survives a reload |
| `tests/unit/voice.test.ts` | Limits and mime choice |

**V3 — Carry the voice into the gift**

| File | Responsibility |
|---|---|
| `src/lib/contracts.ts` | `voice: { mime, data, durationMs }` on `createMessageInputSchema`, `giftViewSchema` and `shelfMessageSchema`, with the size limit enforced |
| `src/db/schema.ts` + a migration | `messages.voice jsonb` |
| `src/lib/occasions.ts` | `isPremiumNote` counts a voice note as premium |
| `src/gift-runtime/types.ts`, `design.ts`, `template.ts`, `scene.ts`, `scene.css` | A "voice" marker on the box, an inline `<audio>` fed from a `data:` URL, playback started inside the tap gesture, and a "Play again" button on the sheet |
| `src/gift-runtime/index.ts` | CSP gains `media-src data:`; the size budget becomes 250 KB plus the voice allowance |
| `tests/unit/gift-runtime.test.ts` | CSP string, size ceiling, escaping with an audio payload |

**V4 — Take the ₦500 and ship**

| File | Responsibility |
|---|---|
| `src/hooks/use-desk.ts` | A note with voice follows the same checkout as an occasion box |
| `src/components/desk/checkout-sheet.tsx` | Title names what is being paid for: a box, a voice note, or both |
| `tests/e2e/voice.spec.ts` | Record with Chromium's fake microphone, pay with the simulated Paystack, open the gift, assert the audio element is present and has a duration |

One product question stays open until V2: whether voice can be added to a Classic box on its own, or only together with an occasion kit. The credit model supports either, so the decision does not block the spike.
