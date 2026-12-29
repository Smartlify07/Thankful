import { getRequest } from '@tanstack/react-start/server'

const LOCAL_HOSTS = [
  'localhost:4310',
  'localhost:4311',
  '127.0.0.1:4310',
  '127.0.0.1:4311',
]

function first(value: string | null): string | null {
  return value?.split(',')[0]?.trim() || null
}

function isAllowedHost(host: string): boolean {
  if (LOCAL_HOSTS.includes(host) || host.endsWith('.vercel.app')) return true
  try {
    return process.env.APP_URL
      ? new URL(process.env.APP_URL).host === host
      : false
  } catch {
    return false
  }
}

/**
 * Public origin of the current request: proxy headers first, then the
 * request URL, then the fallback. Unknown hosts are never trusted so links
 * (such as magic-link sign-in) only point at a Thankful origin.
 */
export function resolveAppOrigin(
  input: { headers: Headers; url: string },
  fallback = 'http://localhost:4310',
): string {
  const proto = first(input.headers.get('x-forwarded-proto'))
  const host = first(input.headers.get('x-forwarded-host'))
  if ((proto === 'https' || proto === 'http') && host && isAllowedHost(host)) {
    return `${proto}://${host}`
  }
  try {
    const url = new URL(input.url)
    if (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      isAllowedHost(url.host)
    ) {
      return url.origin
    }
  } catch {
    // Not a parseable URL: use the fallback.
  }
  return fallback
}

export function requestOrigin(): string {
  const fallback = process.env.APP_URL || 'http://localhost:4310'
  try {
    const request = getRequest()
    return resolveAppOrigin(
      { headers: request.headers, url: request.url },
      fallback,
    )
  } catch {
    return fallback
  }
}
