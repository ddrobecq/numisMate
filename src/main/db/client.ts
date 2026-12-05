import Database from 'better-sqlite3'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import * as schema from './schema'
import { seedReferenceData } from './seed'
import { foldForSearch, SEARCH_FOLD_FUNCTION } from '../services/text'

export type AppDatabase = BetterSQLite3Database<typeof schema>

export interface OpenDatabaseOptions {
  /** File path, or ':memory:' for tests. */
  filename: string
  /** Folder containing drizzle-kit generated migrations. */
  migrationsFolder: string
  seed?: boolean
}

export interface DatabaseHandle {
  db: AppDatabase
  close(): void
}

export function openDatabase({ filename, migrationsFolder, seed = true }: OpenDatabaseOptions): DatabaseHandle {
  const sqlite = new Database(filename)
  try {
    sqlite.pragma('journal_mode = WAL')
    sqlite.pragma('foreign_keys = ON')
    sqlite.function(SEARCH_FOLD_FUNCTION, { deterministic: true }, (value: unknown) =>
      typeof value === 'string' ? foldForSearch(value) : value
    )
    const db = drizzle(sqlite, { schema })
    migrate(db, { migrationsFolder })
    if (seed) seedReferenceData(db)
    return { db, close: () => sqlite.close() }
  } catch (error) {
    sqlite.close()
    throw error
  }
}
