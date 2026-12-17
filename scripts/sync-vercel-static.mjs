import { access, cp } from 'node:fs/promises'

// Nitro's Vercel preset copies public files into .vercel/output/static during
// the client build, before vite-plugin-pwa emits sw.js and its workbox chunk
// into .output/public. Sync them across so the deployed worker actually exists.
const staticDir = '.vercel/output/static'

try {
  await access(staticDir)
} catch {
  // Local builds use the node-server preset and have no .vercel/output.
  process.exit(0)
}

await cp('.output/public', staticDir, { recursive: true, force: true })
