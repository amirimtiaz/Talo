import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core'

export const records = sqliteTable(
  'talo_records',
  {
    owner: text('owner').notNull(),
    kind: text('kind').notNull(),
    id: text('id').notNull(),
    data: text('data').notNull(),
    rev: integer('rev').notNull(),
    updated: text('updated').notNull(),
    resumeId: text('resume_id'),
  },
  (t) => [primaryKey({ columns: [t.owner, t.kind, t.id] }), index('talo_links').on(t.owner, t.resumeId)],
)

export const members = sqliteTable('talo_members', {
  owner: text('owner').primaryKey(),
  joined: text('joined').notNull(),
  email: text('email'),
})
