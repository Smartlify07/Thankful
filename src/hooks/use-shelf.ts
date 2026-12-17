import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ShelfMessage } from '@/lib/contracts'
import { deleteMyMessage, listMyMessages } from '@/server/functions/messages'

/** Sent notes for this device's owner key, newest first. */
export function useShelf(ownerKey: string | null) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['shelf', ownerKey],
    queryFn: () => listMyMessages({ data: { ownerKey: ownerKey as string } }),
    enabled: Boolean(ownerKey),
    staleTime: 10_000,
  })
  const removeMutation = useMutation({
    mutationFn: (input: { ownerKey: string; id: string }) =>
      deleteMyMessage({ data: input }),
  })

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['shelf', ownerKey] })
  }

  const messages: ShelfMessage[] = query.data ?? []

  return {
    messages,
    isLoading: Boolean(ownerKey) && query.isPending,
    isError: query.isError,
    invalidate,
    removeMessage: async (id: string) => {
      if (!ownerKey) return { ok: false }
      return removeMutation.mutateAsync({ ownerKey, id })
    },
  }
}
