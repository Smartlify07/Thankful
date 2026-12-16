export const GIFT_TOKEN_BYTES = 16
export const GIFT_TOKEN_LENGTH = 22
export const GIFT_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/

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

/** Generate an unguessable gift link token: 16 random bytes as 22-char base64url. */
export function generateGiftToken(): string {
  const bytes = new Uint8Array(GIFT_TOKEN_BYTES)
  globalThis.crypto.getRandomValues(bytes)
  return bytesToBase64Url(bytes)
}

export function isGiftTokenFormat(value: unknown): value is string {
  return typeof value === 'string' && GIFT_TOKEN_PATTERN.test(value)
}
