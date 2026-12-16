import { createFileRoute } from '@tanstack/react-router'
import { DesignKitPage } from '@/components/studio/design-kit-page'

export const Route = createFileRoute('/design')({
  head: () => ({
    meta: [{ title: 'Design kit — Thankful' }],
  }),
  component: DesignKitPage,
})
