import { useQuery } from '@tanstack/react-query'
import type { SessionView } from '@/lib/contracts'
import { getSession } from '@/server/functions/auth'

export const SESSION_QUERY_KEY = ['session'] as const
export const SHELF_QUERY_KEY = ['shelf'] as const

/** The signed-in account for this browser, if any. */
export function useSession() {
  return useQuery<SessionView | null>({
    queryKey: [...SESSION_QUERY_KEY],
    queryFn: () => getSession(),
    staleTime: 30_000,
  })
}
