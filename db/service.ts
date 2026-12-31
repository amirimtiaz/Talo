import { validateRecord, conflict, linked, gone, type Operation } from '../lab/src/records'
export function reply(payload: unknown, status = 200) {
  return Response.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}
export async function workspace(request: Request, db: D1Database | undefined) {
  const owner = request.headers.get('oai-authenticated-user-id')
  if (!owner) return reply({ error: 'Sign in to access saved records.' }, 401)
  if (!db) return reply({ error: 'Account storage is temporarily unavailable.' }, 503)
  const list = db
    .prepare('SELECT id,kind,data,rev,updated FROM talo_records WHERE owner=? ORDER BY updated DESC,id')
    .bind(owner)
  try {
    let all
    if (request.method === 'POST' && request.headers.get('X-Talo') === 'open') {
      // Only a trusted server or the hosting gateway can supply the verified identity.
      const member = db
        .prepare('INSERT OR IGNORE INTO talo_members(owner,joined,email) VALUES (?,?,?)')
        .bind(
          owner,
          new Date().toISOString(),
          request.headers.get('oai-authenticated-user-email') || null,
        )
      const result = await db.batch([member, list])
      all = result[1]
    } else if (request.method === 'GET') all = await list.all()
    else {
      if (
        request.method !== 'POST' ||
        request.headers.get('X-Talo') !== 'workspace' ||
        !request.headers.get('content-type')?.startsWith('application/json')
      )
        return reply({ error: 'Unsupported request.' }, 400)
      if (Number(request.headers.get('content-length')) > 1500000)
        return reply({ error: 'This item is too large to save. Download a backup.' }, 413)
      let op: Operation
      try {
        op = await request.json()
        validateRecord(op.item)
        if (op.action !== 'save' && op.action !== 'remove') throw Error()
      } catch {
        return reply({ error: 'Check the resume or application fields.' }, 400)
      }
      const { kind, id, rev, data } = op.item
      const now = new Date().toISOString()
      const value = JSON.stringify(data)
      if (new TextEncoder().encode(value).byteLength > 1400000)
        return reply({ error: 'This version exceeds 1.4 MB. Download a backup.' }, 413)
      const version = op.item.kind === 'job' ? op.item.data.resumeId || null : null
      let write
      // Check the version and any linked resume in the same statement as the change.
      const guard =
        "(? IS NULL OR EXISTS (SELECT 1 FROM talo_records WHERE owner=? AND kind='resume' AND id=?))"
      if (op.action === 'remove') {
        write = db
          .prepare(
            "DELETE FROM talo_records WHERE owner=? AND kind=? AND id=? AND rev=? AND (? != 'resume' OR NOT EXISTS (SELECT 1 FROM talo_records WHERE owner=? AND resume_id=?))",
          )
          .bind(owner, kind, id, rev, kind, owner, id)
      } else if (rev === 0) {
        write = db
          .prepare(
            'INSERT OR IGNORE INTO talo_records(owner,kind,id,data,rev,updated,resume_id) SELECT ?,?,?,?,1,?,? WHERE ' +
              guard,
          )
          .bind(owner, kind, id, value, now, version, version, owner, version)
      } else if (kind !== 'resume') {
        write = db
          .prepare(
            'UPDATE talo_records SET data=?,rev=rev+1,updated=?,resume_id=? WHERE owner=? AND id=? AND kind=? AND rev=? AND ' +
              guard,
          )
          .bind(value, now, version, owner, id, kind, rev, version, owner, version)
      } else return reply({ error: 'Save a new version to keep the original.' }, 409)
      const [result, after] = await db.batch([write, list])
      if (result.meta.changes !== 1) {
        const docs = after.results as { kind: string; id: string; data: string }[]
        if (version && !docs.some((v) => v.kind === 'resume' && v.id === version))
          return reply({ error: gone }, 409)
        if (
          kind === 'resume' &&
          op.action === 'remove' &&
          docs.some((v) => v.kind === 'job' && JSON.parse(v.data).resumeId === id)
        )
          return reply({ error: linked }, 409)
        return reply({ error: conflict }, 409)
      }
      all = after
    }
    return reply({
      records: (all.results as Record<string, unknown>[]).map((row) => ({
        ...row,
        data: JSON.parse(String(row.data)),
      })),
    })
  } catch {
    return reply({ error: 'Storage could not be verified. Refresh to check your saved work.' }, 503)
  }
}
