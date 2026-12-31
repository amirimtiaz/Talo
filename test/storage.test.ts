import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { workspace } from '../db/service'
import { attachment } from '../db/attachment'
import { exampleFor } from '../lab/src/personas'
import {
  validateRecord,
  newJob,
  applyOperation,
  snapshot,
  validJob,
  webAddress,
  type Operation,
  type RecordItem,
} from '../lab/src/records'
import { requestRecords } from '../lab/src/workspace'
const sql =
  readFileSync('drizzle/0000_abandoned_aqueduct.sql', 'utf8') +
  '\n' +
  readFileSync('drizzle/0001_talo_members.sql', 'utf8')
function store() {
  const conn = new DatabaseSync(':memory:')
  conn.exec(sql)
  const wrap = (stmt: ReturnType<typeof conn.prepare>, params: any[] = []) => ({
    bind(...args: any[]): any {
      return wrap(stmt, args)
    },
    all() {
      if (stmt.columns().length) return { results: stmt.all(...params) }
      return { meta: { changes: Number(stmt.run(...params).changes) } }
    },
  })
  return {
    prepare: (s: string) => wrap(conn.prepare(s)),
    batch: (args: any[]) => args.map((v) => v.all()),
  } as unknown as D1Database
}
function call(db: D1Database, owner: string, op?: Operation) {
  return workspace(
    new Request('https://example.local/api/workspace', {
      method: op ? 'POST' : 'GET',
      headers: {
        'content-type': 'application/json',
        'x-talo': 'workspace',
        'oai-authenticated-user-id': owner,
      },
      body: op ? JSON.stringify(op) : undefined,
    }),
    db,
  )
}
const recordsFrom = async (response: Response) => {
  assert.equal(response.status, 200)
  const payload = (await response.json()) as { records: RecordItem[] }
  return payload.records.map(validateRecord)
}
const shot = () => snapshot('Data · Dec', exampleFor('Versatile'))
const asJob = () => {
  const app = newJob('Applied')
  app.data.role = 'Data analyst'
  app.data.company = 'Example'
  return app
}
test('Private save, reopen from another session and owner isolation', async () => {
  const db = store()
  const v = shot()
  assert.equal((await call(db, '')).status, 401)
  const response = await call(db, 'owner', { action: 'save', item: v })
  assert.equal(response.status, 200)
  assert.equal((await recordsFrom(response))[0].rev, 1)
  const list = await recordsFrom(await call(db, 'owner'))
  assert.deepEqual(list[0].data, v.data)
  assert.equal((await recordsFrom(await call(db, 'other'))).length, 0)
  assert.equal((await call(db, 'other', { action: 'remove', item: list[0] })).status, 409)
  const job = asJob()
  job.data.resumeId = v.id
  assert.equal((await call(db, 'other', { action: 'save', item: job })).status, 409)
  assert.equal((await call(db, 'owner', { action: 'save', item: job })).status, 200)
  assert.equal((await call(db, 'owner', { action: 'remove', item: list[0] })).status, 409)
  job.rev = 1
  job.data.stage = 'Interview'
  job.data.due = '2027-01-04'
  job.data.contact = 'Taylor'
  job.data.email = 'taylor@example.com'
  assert.equal((await call(db, 'owner', { action: 'save', item: job })).status, 200)
  assert.equal((await call(db, 'owner', { action: 'save', item: job })).status, 409)
  const savedJob = (await recordsFrom(await call(db, 'owner'))).find((v) => v.kind === 'job')
  assert.ok(savedJob)
  assert.deepEqual(savedJob.data, job.data)
  assert.equal((await call(db, 'owner', { action: 'remove', item: savedJob })).status, 200)
  assert.equal((await call(db, 'owner', { action: 'remove', item: list[0] })).status, 200)
})
test('Reject incomplete jobs and non-web URLs', () => {
  assert.ok(!validJob(newJob().data))
  assert.ok(validJob(asJob().data))
  assert.equal(webAddress('https://careers.example.com/jobs/12'), 'https://careers.example.com/jobs/12')
  assert.equal(webAddress('javascript:alert(1)'), '')
})
test('Device version, stage move, refresh and deletion preserve links', () => {
  const job = asJob(),
    v = shot()
  job.data.resumeId = v.id
  let state: RecordItem[] = []
  state = applyOperation(state, { action: 'save', item: v })
  state = applyOperation(state, { action: 'save', item: job })
  const [a, b] = state
  assert.throws(() => applyOperation(state, { action: 'remove', item: b }), /linked/)
  assert.throws(() => applyOperation(state, { action: 'save', item: job }), /elsewhere/)
  assert.equal(applyOperation(state, { action: 'remove', item: a }).length, 1)
})
test('Browser persistence verifies the actual write and fails visibly when storage is blocked', async () => {
  const cache = new Map()
  const api = {
    getItem: (k: string) => cache.get(k),
    setItem: (k: string, v: string) => {
      cache.set(k, v)
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: api })
  try {
    const original = shot()
    await requestRecords('device', 'key', { action: 'save', item: original })
    assert.deepEqual((await requestRecords('device', 'key'))[0].data, original.data)
    api.setItem = () => {}
    await assert.rejects(
      requestRecords('device', 'key', { action: 'save', item: shot() }),
      /could not save/,
    )
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
test('Downloads require identity and preserve the file bytes, filename, type and display mode', async () => {
  for (const inline of [false, true])
    for (const pdf of [true, false]) {
      const b = pdf
        ? Buffer.from('%PDF-1.7\n%test\n%%EOF')
        : Buffer.from(JSON.stringify(shot().data.doc))
      const name = pdf ? 'Resume.pdf' : 'Backup.json'
      const data = new FormData()
      data.set('data', b.toString('base64'))
      data.set('name', name)
      data.set('view', inline ? 'inline' : 'download')
      const req = (who: string) =>
        new Request('https://example.local/api/export', {
          body: data,
          method: 'POST',
          headers: { origin: 'https://example.local', 'oai-authenticated-user-id': who },
        })
      assert.equal((await attachment(req(''))).status, 401)
      const r = await attachment(req('test'))
      assert.equal(r.status, 200)
      assert.equal(
        r.headers.get('Content-Disposition'),
        (inline && pdf ? 'inline' : 'attachment') + '; filename="' + name + '"',
      )
      assert.deepEqual(Buffer.from(await r.arrayBuffer()), b)
      assert.equal(r.headers.get('Content-Type'), pdf ? 'application/pdf' : 'application/json')
    }
})

test('Account client round trips a version and job through the API and detects failed writes', async () => {
  const db = store()
  const original = globalThis.fetch
  let user = 'account'
  try {
    globalThis.fetch = async (url, init) => {
      const headers = new Headers(init?.headers)
      if (user) headers.set('oai-authenticated-user-id', user)
      return workspace(new Request('https://example.local' + url, { ...init, headers }), db)
    }
    const request = (op?: Operation) => requestRecords('account', 'unused', op)
    const v = shot()
    const job = asJob()
    job.data.resumeId = v.id
    const saved = await request({ action: 'save', item: v })
    assert.deepEqual(saved[0].data, v.data)
    const all = await request({ action: 'save', item: job })
    assert.equal(all.length, 2)
    assert.deepEqual(await request(), all)
    await assert.rejects(request({ action: 'remove', item: saved[0] }), /linked/)
    user = 'second'
    assert.deepEqual(await request(), [])
    user = ''
    await assert.rejects(request(), /Sign in/)
    globalThis.fetch = async () => Response.json({ records: [] })
    await assert.rejects(request({ action: 'save', item: v }), /verified/)
  } finally {
    globalThis.fetch = original
  }
})

test('Account profiles and contacts can be edited, retrieved and removed only in their own workspace', async () => {
  const db = store()
  const { newPerson, stamp } = await import('../lab/src/records')
  const person = newPerson()
  Object.assign(person.data, {
    name: 'Taylor',
    company: 'Stripe',
    next: 'Send a note',
    due: '2027-01-02',
  })
  const profile: RecordItem = {
    ...stamp(),
    id: 'profile',
    kind: 'profile',
    data: { name: 'Avery', stage: 'student', target: 'Analyst', field: 'finance', goal: 6 },
  }
  for (const item of [profile, person]) {
    const rows = await recordsFrom(await call(db, 'first', { action: 'save', item }))
    const v = rows.find((row) => row.id === item.id)!
    assert.equal(v.rev, 1)
    assert.ok(v.kind === 'profile' || v.kind === 'contact')
    v.data.name = 'New name'
    const after = await recordsFrom(await call(db, 'first', { action: 'save', item: v }))
    assert.equal(after.find((row) => row.id === item.id)?.rev, 2)
    assert.equal((await call(db, 'first', { action: 'save', item: v })).status, 409)
    assert.equal((await call(db, 'second', { action: 'remove', item: v })).status, 409)
  }
  assert.deepEqual(await recordsFrom(await call(db, 'second')), [])
  const all = await recordsFrom(await call(db, 'first'))
  assert.equal(all.length, 2)
  const remaining = await recordsFrom(
    await call(db, 'first', { action: 'remove', item: all.find((i) => i.kind === 'contact')! }),
  )
  assert.equal(remaining[0].kind, 'profile')
  assert.equal(remaining.length, 1)
})

test('Opening the account registers only authenticated members and is idempotent', async () => {
  const db = store()
  const open = (id: string) =>
    workspace(
      new Request('https://example.local/api/workspace', {
        method: 'POST',
        headers: {
          'x-talo': 'open',
          'oai-authenticated-user-id': id,
          'oai-authenticated-user-email': 'x@example.test',
        },
      }),
      db,
    )
  assert.equal((await open('')).status, 401)
  for (const id of ['a', 'a', 'b']) assert.deepEqual(await recordsFrom(await open(id)), [])
  const members = (await db.prepare('SELECT owner FROM talo_members ORDER BY owner').all()).results
  assert.deepEqual(
    members.map((m) => m.owner),
    ['a', 'b'],
  )
})
