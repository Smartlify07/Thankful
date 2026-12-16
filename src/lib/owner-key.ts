export const OWNER_KEY_BYTES = 32
export const OWNER_KEY_LENGTH = 43
export const OWNER_KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return globalThis
    .btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = ''
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0')
  }
  return hex
}

/** Generate a fresh device secret: 32 random bytes as 43-char base64url. */
export function generateOwnerKey(): string {
  const bytes = new Uint8Array(OWNER_KEY_BYTES)
  globalThis.crypto.getRandomValues(bytes)
  return bytesToBase64Url(bytes)
}

export function isOwnerKeyFormat(value: unknown): value is string {
  return typeof value === 'string' && OWNER_KEY_PATTERN.test(value)
}

/** SHA-256 hex digest of the owner key. Uses Web Crypto only (client + server safe). */
export async function hashOwnerKey(key: string): Promise<string> {
  const encoded = new TextEncoder().encode(key)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded)
  return bytesToHex(new Uint8Array(digest))
}
