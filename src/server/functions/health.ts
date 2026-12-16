import { createServerFn } from '@tanstack/react-start'
import { count } from 'drizzle-orm'
import { messages } from '@/db/schema'
import { getDb } from '@/server/db'

export const getDbStatus = createServerFn({ method: 'GET' }).handler(
  async () => {
    const db = getDb()
    const rows = await db.select({ value: count() }).from(messages)
    return { messages: Number(rows[0]?.value ?? 0) }
  },
)
