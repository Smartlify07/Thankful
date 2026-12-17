import { spawn } from 'node:child_process'

// Serves the production build for Playwright on port 4311.
// (`pnpm test:e2e` builds first, then Playwright starts this script.)
const PORT = '4311'
const env = { ...process.env, PORT }

const server = spawn(
  process.execPath,
  ['--env-file-if-exists=.env', '.output/server/index.mjs'],
  { stdio: 'inherit', env },
)

server.on('exit', (code) => process.exit(code ?? 0))
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.kill(signal))
}
