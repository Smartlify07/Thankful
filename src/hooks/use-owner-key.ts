import { useEffect, useState } from 'react'
import { readOwnerKey } from '@/lib/owner-key-client'

/** Device owner key, resolved after mount so SSR renders the same HTML. */
export function useOwnerKey(): string | null {
  const [ownerKey, setOwnerKey] = useState<string | null>(null)

  useEffect(() => {
    setOwnerKey(readOwnerKey())
  }, [])

  return ownerKey
}
