import { useCallback, useEffect, useRef, useState } from 'react'
import {
  applyOperation,
  validateRecord,
  type Application,
  type Person,
  type Profile,
  type Snapshot,
  type RecordItem,
  type SaveMode,
  type Operation,
} from './records'
import { tracked } from './pipeline'
export * from './records'
// Read after each local write. Never issue a success message for a rejected or discarded save.
function device(key: string, op?: Operation, demo = false) {
  let all: RecordItem[]
  try {
    all = JSON.parse((demo ? sessionStorage : localStorage).getItem(key) || '[]').map(validateRecord)
  } catch {
    throw Error('Browser storage is unavailable or unreadable. Your existing records were left intact.')
  }
  if (!op) return all
  const next = applyOperation(all, op)
  const value = JSON.stringify(next)
  try {
    const store = demo ? sessionStorage : localStorage
    store.setItem(key, value)
    if (store.getItem(key) !== value) throw Error()
  } catch {
    throw Error('This browser could not save. Free up storage or download a backup.')
  }
  return next
}
export async function requestRecords(
  mode: SaveMode,
  key: string,
  op?: Operation,
): Promise<RecordItem[]> {
  if (mode !== 'account') return device(key, op, mode === 'demo')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const r = await fetch('/api/workspace', {
      cache: 'no-store',
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-Talo': op ? 'workspace' : 'open', 'Content-Type': 'application/json' },
      body: op ? JSON.stringify(op) : undefined,
      signal: controller.signal,
    })
    if (r.status === 401 || r.redirected)
      throw Error('Sign in again and refresh to access your saved work.')
    if (!r.headers.get('content-type')?.includes('application/json'))
      throw Error('Could not reach your account. Refresh before trying again.')
    const data = (await r.json()) as { error?: unknown; records?: unknown } | null
    if (!r.ok)
      throw Error(
        typeof data?.error === 'string' ? data.error : 'Could not save. Refresh to check your changes.',
      )
    if (!Array.isArray(data?.records))
      throw Error('Save could not be verified. Refresh to check the latest version.')
    const items: RecordItem[] = data.records.map(validateRecord)
    if (op) {
      const v = items.find((t) => t.id === op.item.id && t.kind === op.item.kind)
      if (op.action === 'save' ? !v || v.rev !== op.item.rev + 1 : !!v)
        throw Error('Save could not be verified. Refresh to check the latest version.')
    }
    return items
  } catch (e) {
    if (e instanceof TypeError || controller.signal.aborted)
      throw Error('Connection interrupted. Refresh the list to check what was saved.')
    throw e
  } finally {
    clearTimeout(timeout)
  }
}
export function useWorkspace(mode: SaveMode, prefix: string) {
  const [records, set] = useState<RecordItem[]>([])
  const [busy, setBusy] = useState(true)
  const [error, fail] = useState('')
  const lock = useRef(false)
  const [ready, loaded] = useState(false)
  const [initialized, confirmRead] = useState(false)
  const run = useCallback(
    async (op?: Operation) => {
      if (lock.current) return false
      lock.current = true
      setBusy(true)
      fail('')
      try {
        set(await requestRecords(mode, prefix + ':records', op))
        confirmRead(true)
        return true
      } catch (e) {
        fail((e as Error).message)
        return false
      } finally {
        loaded(true)
        lock.current = false
        setBusy(false)
      }
    },
    [mode, prefix],
  )
  useEffect(() => {
    void run()
    const reload = () => {
      if (document.visibilityState === 'visible' && !document.querySelector('.tl-root dialog[open]'))
        void run()
    }
    const storage = (e: StorageEvent) => {
      if (e.key === prefix + ':records') reload()
    }
    window.addEventListener('storage', storage)
    document.addEventListener('visibilitychange', reload)
    return () => {
      window.removeEventListener('storage', storage)
      document.removeEventListener('visibilitychange', reload)
    }
  }, [run, prefix])
  return {
    mode,
    ready,
    initialized,
    busy,
    error,
    refresh: () => run(),
    clear: () => fail(''),
    save: (item: RecordItem) =>
      run({
        action: 'save',
        item:
          item.kind === 'job' && !item.data.added
            ? { ...item, data: { ...item.data, added: tracked(item) } }
            : item,
      }),
    remove: (item: RecordItem) => run({ action: 'remove', item }),
    profile: records.find((v): v is Profile => v.kind === 'profile'),
    people: records.filter((v): v is Person => v.kind === 'contact'),
    jobs: records.filter((v): v is Application => v.kind === 'job'),
    versions: records.filter((v): v is Snapshot => v.kind === 'resume'),
  }
}
export type Workspace = ReturnType<typeof useWorkspace>
