import { createFileRoute } from '@tanstack/react-router'
import { getDbStatus } from '@/server/functions/health'

export const Route = createFileRoute('/')({
  loader: async () => await getDbStatus(),
  component: DeskPlaceholder,
})

function DeskPlaceholder() {
  const status = Route.useLoaderData()

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="max-w-md space-y-3 text-center">
        <h1 className="font-display text-4xl">Thankful</h1>
        <p className="text-muted-foreground text-sm">
          The desk is being rebuilt. New paper arrives in the next batch.
        </p>
        <p className="text-muted-foreground font-mono text-xs">
          database connected · {status.messages} notes
        </p>
      </div>
    </main>
  )
}
