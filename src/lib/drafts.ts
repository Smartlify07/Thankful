import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import { normalizeDraft } from './draft-schema'
import type { Draft } from './draft-schema'

const DB_NAME = 'thankful'
const DB_VERSION = 1
const STORE = 'drafts'

interface ThankfulDB extends DBSchema {
  drafts: {
    key: string
    value: Draft
    indexes: { 'by-updatedAt': string }
  }
}

let dbPromise: Promise<IDBPDatabase<ThankfulDB>> | null = null

export function isDraftsAvailable(): boolean {
  return typeof indexedDB !== 'undefined'
}

function getDb(): Promise<IDBPDatabase<ThankfulDB>> {
  if (!isDraftsAvailable()) {
    return Promise.reject(new Error('IndexedDB is unavailable'))
  }
  dbPromise ??= openDB<ThankfulDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' })
        store.createIndex('by-updatedAt', 'updatedAt')
      }
    },
  }).catch((error: unknown) => {
    dbPromise = null
    throw error
  })
  return dbPromise
}

export function sortDraftsNewestFirst(drafts: Draft[]): Draft[] {
  return [...drafts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function listDrafts(): Promise<Draft[]> {
  const db = await getDb()
  const rows = await db.getAll(STORE)
  return sortDraftsNewestFirst(rows.map((row) => normalizeDraft(row)))
}

export async function getDraft(id: string): Promise<Draft | undefined> {
  const db = await getDb()
  const row = await db.get(STORE, id)
  return row === undefined ? undefined : normalizeDraft(row)
}

export async function putDraft(draft: Draft): Promise<Draft> {
  const db = await getDb()
  const saved = normalizeDraft({
    ...draft,
    updatedAt: new Date().toISOString(),
  })
  await db.put(STORE, saved)
  return saved
}

export async function deleteDraft(id: string): Promise<void> {
  const db = await getDb()
  await db.delete(STORE, id)
}

export async function clearDrafts(): Promise<void> {
  const db = await getDb()
  await db.clear(STORE)
}
