import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const root = process.cwd()
const audio = join(root, 'launch-video', 'audio')
const vo = (name) => join(audio, 'vo', name)

const voices = [
  ['vo1.mp3', 550],
  ['vo2.mp3', 4280],
  ['vo3.mp3', 12120],
  ['vo4.mp3', 16150],
  ['vo5b.mp3', 24020],
  ['vo6.mp3', 28800],
  ['vo7c.mp3', 36120],
]

const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', join(audio, 'music-bed.wav')]
for (const [file] of voices) args.push('-i', vo(file))

const f = []
f.push('[0:a]aresample=48000,volume=0.62[m]')
voices.forEach(([, ms], idx) => {
  const j = idx + 1
  f.push(
    `[${j}:a]aresample=48000,highpass=f=85,acompressor=threshold=-18dB:ratio=2:attack=12:release=120:makeup=1.5,volume=1.38,adelay=${ms}|${ms}[v${j}]`,
  )
})
f.push(
  `[m]${voices.map((_, i) => `[v${i + 1}]`).join('')}amix=inputs=${voices.length + 1}:duration=first:normalize=0:dropout_transition=0,alimiter=limit=0.95:attack=5:release=60,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[out]`,
)

args.push(
  '-filter_complex',
  f.join(';'),
  '-map',
  '[out]',
  '-t',
  '40',
  '-c:a',
  'pcm_s16le',
  join(audio, 'final-mix.wav'),
)

const res = spawnSync('ffmpeg', args, { stdio: 'inherit' })
if (res.status !== 0) process.exit(res.status ?? 1)
console.log('wrote', join(audio, 'final-mix.wav'))
