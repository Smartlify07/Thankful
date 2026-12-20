/**
 * Bachs refuses localhost and private addresses for success/cancel URLs, in
 * the sandbox too. When the app is running locally we omit them and the payer
 * comes back to the desk by hand; the webhook still confirms the payment.
 */
export function publicReturnUrls(origin: string): {
  successUrl?: string
  cancelUrl?: string
} {
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return {}
  }
  if (url.protocol !== 'https:' || isLocalHost(url.hostname)) return {}
  return { successUrl: `${url.origin}/`, cancelUrl: `${url.origin}/` }
}

function isLocalHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname.endsWith('.local')
  )
}
