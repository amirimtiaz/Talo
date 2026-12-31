import express from 'express'
import { ExpressAuth, getSession } from '@auth/express'
import Google from '@auth/express/providers/google'
import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { workspace } from '../db/service.ts'
import { attachment } from '../db/attachment.ts'

const relative = (s) => fileURLToPath(new URL(s, import.meta.url))
const attr = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// The same statements, owner checks and migrations run in both deployments.
function sqlite(file) {
  const db = new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=5000;PRAGMA journal_mode=WAL;')
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const r = fn()
      db.exec('COMMIT')
      return r
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  tx(() => {
    db.exec('CREATE TABLE IF NOT EXISTS talo_migrations(filename TEXT PRIMARY KEY)')
    for (const file of readdirSync(relative('../drizzle/'))
      .filter((s) => s.endsWith('.sql'))
      .sort()) {
      if (db.prepare('SELECT 1 FROM talo_migrations WHERE filename=?').get(file)) continue
      db.exec(readFileSync(relative('../drizzle/' + file), 'utf8'))
      db.prepare('INSERT INTO talo_migrations VALUES (?)').run(file)
    }
  })
  function wrap(stmt, args = []) {
    return {
      bind(...p) {
        return wrap(stmt, p)
      },
      all() {
        return stmt.columns().length
          ? { results: stmt.all(...args) }
          : { meta: { changes: Number(stmt.run(...args).changes) } }
      },
    }
  }
  return {
    prepare: (s) => wrap(db.prepare(s)),
    batch: (qs) => tx(() => qs.map((q) => q.all())),
    close: () => db.close(),
  }
}

export function createTalo(env = process.env) {
  if (
    !env.AUTH_URL ||
    !env.AUTH_GOOGLE_ID ||
    !env.AUTH_GOOGLE_SECRET ||
    !env.AUTH_SECRET ||
    env.AUTH_SECRET.length < 32
  )
    throw Error(
      'Set AUTH_URL, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET and a random AUTH_SECRET in google/.env. See README.md.',
    )
  const origin = new URL(env.AUTH_URL)
  if (
    ![origin.origin, origin.origin + '/'].includes(env.AUTH_URL) ||
    !(
      origin.protocol === 'https:' ||
      (origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname))
    )
  )
    throw Error('Use an HTTPS origin or HTTP on localhost.')
  const html = readFileSync(relative('../lab/dist/index.html'), 'utf8')
  if (!html.includes('<div id="root"></div>')) throw Error('Unexpected app build. Rebuild lab first.')
  const store = sqlite(env.DATA_FILE || relative('./talo.sqlite'))
  const auth = {
    basePath: '/auth',
    trustHost: true,
    secret: env.AUTH_SECRET,
    providers: [
      Google({
        clientId: env.AUTH_GOOGLE_ID,
        clientSecret: env.AUTH_GOOGLE_SECRET,
        authorization: {
          url: 'https://accounts.google.com/o/oauth2/v2/auth',
          params: { scope: 'openid email profile' },
        },
        checks: ['pkce', 'state', 'nonce'],
      }),
    ],
    session: { strategy: 'jwt', maxAge: 7 * 86400 },
    callbacks: {
      signIn: ({ account, profile }) =>
        account?.provider === 'google' &&
        profile?.email_verified === true &&
        !!account.providerAccountId,
      jwt({ token, account }) {
        if (account) token.googleId = account.providerAccountId
        return token
      },
      session({ session, token }) {
        session.user.id = token.googleId
        return session
      },
      redirect({ url, baseUrl }) {
        const dest = new URL(url, baseUrl)
        if (dest.origin !== origin.origin || dest.pathname !== '/') return origin.origin
        const page = dest.searchParams.get('welcome')
        return (
          origin.origin +
          (['dashboard', 'applications', 'editor'].includes(page) ? '/?welcome=' + page : '/')
        )
      },
    },
  }
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 'loopback')
  app.use((req, res, next) => {
    if (req.get('host')?.toLowerCase() !== origin.host) return res.sendStatus(400)
    delete req.headers['x-forwarded-host']
    req.headers['x-forwarded-proto'] = origin.protocol.slice(0, -1)
    if (req.method === 'POST' && req.get('origin') && req.get('origin') !== origin.origin)
      return res.sendStatus(403)
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'SAMEORIGIN',
      'Cache-Control': 'private, no-store',
    })
    next()
  })
  app.use('/auth', ExpressAuth(auth))
  const viewer = async (req) => {
    const u = (await getSession(req, auth))?.user
    return u?.id ? u : null
  }
  app.get(['/', '/index.html'], async (req, res) => {
    const user = await viewer(req)
    const tag = user
      ? '<div id="root" data-source="google" data-mode="account" data-storage-id="' +
        createHash('sha256')
          .update('google:' + user.id)
          .digest('hex') +
        '" data-logout="/auth/signout" data-name="' +
        attr(user.name || '') +
        '"></div>'
      : '<div id="root" data-source="google" data-mode="device"></div>'
    res.type('html').send(html.replace('<div id="root"></div>', () => tag))
  })
  app.use(
    '/api',
    async (req, res, next) => {
      const u = await viewer(req)
      if (!u) return res.status(401).json({ error: 'Sign in first.' })
      res.locals.user = u
      next()
    },
    express.raw({ type: () => true, limit: 6_000_000 }),
  )
  // Reconstruct the internal identity from the session. Never forward client identity headers.
  function bridge(handler) {
    return async (req, res) => {
      const headers = new Headers({
        'oai-authenticated-user-id': 'google:' + res.locals.user.id,
        'oai-authenticated-user-email': res.locals.user.email || '',
      })
      for (const k of ['content-type', 'x-talo', 'origin']) if (req.get(k)) headers.set(k, req.get(k))
      const body = req.method === 'POST' ? req.body : undefined
      if (body) headers.set('content-length', String(body.length))
      const response = await handler(
        new Request(origin.origin + req.path, { method: req.method, headers, body }),
        store,
      )
      res.status(response.status)
      response.headers.forEach((v, k) => res.set(k, v))
      res.end(Buffer.from(await response.arrayBuffer()))
    }
  }
  app.get('/api/workspace', bridge(workspace))
  app.post('/api/workspace', bridge(workspace))
  app.post('/api/export', bridge(attachment))
  app.use(express.static(relative('../lab/dist'), { index: false, redirect: false }))
  app.use((err, _req, res, _next) => {
    res
      .status(err.status === 413 ? 413 : 500)
      .json({ error: 'Request failed. Check the file size or try again.' })
  })
  return { app, close: store.close }
}
if (import.meta.main) {
  process.umask(0o077)
  const { app, close } = createTalo()
  const server = app.listen(Number(process.env.PORT || 3030), '127.0.0.1', () =>
    console.log('Talo is ready at ' + process.env.AUTH_URL),
  )
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close(close))
}
