import { sql } from 'drizzle-orm'
import { blob, check, index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { CONDITIONS } from '../../shared/condition'

const timestamps = {
  createdAt: text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`)
}

export const countries = sqliteTable('country', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  isoCode: text('iso_code').unique(),
  name: text('name').notNull().unique()
})

export const currencies = sqliteTable('currency', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  isoCode: text('iso_code').unique(),
  name: text('name').notNull().unique()
})

export const banknotes = sqliteTable(
  'banknote',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    countryId: integer('country_id')
      .notNull()
      .references(() => countries.id, { onDelete: 'restrict' }),
    currencyId: integer('currency_id')
      .notNull()
      .references(() => currencies.id, { onDelete: 'restrict' }),
    faceValue: real('face_value').notNull(),
    issueYear: integer('issue_year'),
    frontDescription: text('front_description'),
    backDescription: text('back_description'),
    watermarkDescription: text('watermark_description'),
    widthMm: real('width_mm'),
    lengthMm: real('length_mm'),
    condition: text('condition', { enum: CONDITIONS }),
    notes: text('notes'),
    ...timestamps
  },
  (table) => [
    index('banknote_country_idx').on(table.countryId),
    index('banknote_currency_idx').on(table.currencyId),
    index('banknote_year_idx').on(table.issueYear),
    check('banknote_face_value_positive', sql`${table.faceValue} > 0`),
    check(
      'banknote_condition_valid',
      sql`${table.condition} IS NULL OR ${table.condition} IN (${sql.raw(CONDITIONS.map((c) => `'${c}'`).join(', '))})`
    )
  ]
)

/** Images live in their own table so that list queries never load BLOBs. */
export const banknoteImages = sqliteTable(
  'banknote_image',
  {
    banknoteId: integer('banknote_id')
      .notNull()
      .references(() => banknotes.id, { onDelete: 'cascade' }),
    side: text('side', { enum: ['front', 'back'] }).notNull(),
    mimeType: text('mime_type').notNull(),
    image: blob('image', { mode: 'buffer' }).notNull(),
    thumbnail: blob('thumbnail', { mode: 'buffer' }).notNull()
  },
  (table) => [
    primaryKey({ columns: [table.banknoteId, table.side] }),
    check('banknote_image_side_valid', sql`${table.side} IN ('front', 'back')`)
  ]
)
