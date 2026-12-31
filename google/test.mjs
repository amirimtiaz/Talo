import { test } from 'node:test'
import assert from 'node:assert/strict'
import { encode } from '@auth/core/jwt'
import { randomBytes } from 'node:crypto'
import request from 'supertest'
import { createTalo } from './server.mjs'
import { newJob } from '../lab/src/records.ts'
const host = 'localhost:3030'
const env = {
  AUTH_URL: 'http://' + host,
  AUTH_GOOGLE_ID: 'test.apps.googleusercontent.com',
  AUTH_GOOGLE_SECRET: 'offline-only',
  AUTH_SECRET: randomBytes(32).toString('hex'),
  DATA_FILE: ':memory:',
}
function start(t) {
  const { app, close } = createTalo(env)
  t.after(close)
  return request(app)
}
test('Both Google launch paths preserve the intended destination and request the expected callback', async (t) => {
  const client = start(t)
  await client
    .get('/')
    .set('Host', host)
    .expect(200, /data-source="google" data-mode="device"/)
  for (const intent of ['editor', 'applications']) {
    const csrf = await client.get('/auth/csrf').set('Host', host).expect(200)
    const response = await client
      .post('/auth/signin/google')
      .set('Host', host)
      .set('Origin', env.AUTH_URL)
      .set('Cookie', csrf.headers['set-cookie'].map((s) => s.split(';')[0]).join('; '))
      .type('form')
      .send({ csrfToken: csrf.body.csrfToken, callbackUrl: env.AUTH_URL + '/?welcome=' + intent })
      .expect(302)
    const url = new URL(response.headers.location)
    assert.equal(url.origin, 'https://accounts.google.com')
    assert.equal(url.searchParams.get('redirect_uri'), env.AUTH_URL + '/auth/callback/google')
    for (const key of ['nonce', 'state', 'code_challenge']) assert.ok(url.searchParams.get(key))
    assert.ok(
      response.headers['set-cookie'].some((s) => decodeURIComponent(s).includes('?welcome=' + intent)),
    )
  }
})
test('Only a verified server session can open a workspace and access its records', async (t) => {
  const client = start(t)
  await client
    .get('/api/workspace')
    .set('Host', host)
    .set('oai-authenticated-user-id', 'any')
    .expect(401)
  await client.post('/api/workspace').set('Host', host).set('Origin', 'https://example.org').expect(403)
  const salt = 'authjs.session-token'
  const login = async (googleId) => ({
    Host: host,
    Cookie:
      salt +
      '=' +
      (await encode({
        token: { googleId, name: '<Ethan>', email: 'e@example.test' },
        secret: env.AUTH_SECRET,
        salt,
      })),
  })
  const first = await login('one'),
    second = await login('two')
  await client
    .get('/?welcome=editor')
    .set(first)
    .expect(200, /data-name="&lt;Ethan&gt;"/)
  const open = (who) =>
    client
      .post('/api/workspace')
      .set(who)
      .set('X-Talo', 'open')
      .set('Content-Type', 'application/json')
      .expect(200)
  assert.deepEqual((await open(first)).body.records, [])
  const item = newJob('Applied')
  Object.assign(item.data, { company: 'Test', role: 'Test role', prep: 'Example' })
  await client
    .post('/api/workspace')
    .set(first)
    .set('X-Talo', 'workspace')
    .send({ action: 'save', item })
    .expect(200)
  assert.equal((await open(first)).body.records[0].data.prep, 'Example')
  assert.deepEqual((await open(second)).body.records, [])
})
