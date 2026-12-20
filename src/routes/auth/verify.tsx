import { createFileRoute } from '@tanstack/react-router'
import { VerifyPage } from '@/components/auth/verify-page'

export const Route = createFileRoute('/auth/verify')({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === 'string' ? search.token : '',
  }),
  head: () => ({
    meta: [
      { title: 'Signing you in — Thankful' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: VerifyRoute,
})

function VerifyRoute() {
  const { token } = Route.useSearch()
  return <VerifyPage token={token} />
}
