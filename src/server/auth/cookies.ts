import {
  deleteCookie,
  getCookie,
  setCookie,
} from '@tanstack/react-start/server'

export const SESSION_COOKIE = 'thankful_session'
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

/** Cookies are only marked secure when the app is served over https. */
export function secureCookies(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.APP_URL ?? '').startsWith('https://')
}

export function readSessionToken(): string | undefined {
  return getCookie(SESSION_COOKIE)
}

export function writeSessionCookie(
  token: string,
  env: NodeJS.ProcessEnv = process.env,
): void {
  setCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookies(env),
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  })
}

export function clearSessionCookie(): void {
  deleteCookie(SESSION_COOKIE, { path: '/' })
}
