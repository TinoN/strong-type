import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto'
import test from 'node:test'
import { getPlatformProxy } from 'wrangler'
import { ranking } from '../src/ranking.ts'

// Opt-in leaderboard contract: one place per signed run, even after removal.
test('reject untrusted fields and consume a ranked run once in local D1', async t => {
  const platform = await getPlatformProxy({ persist: false })
  t.after(() => platform.dispose())
  const db = platform.env.DB
  for (const file of (await readdir('migrations')).sort()) {
    const sql = await readFile(`migrations/${file}`, 'utf8')
    await db.batch(sql.split(';').filter(s => s.trim()).map(s => db.prepare(s)))
  }
  const secret = randomBytes(32)
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify', 'sign'])
  const origin = 'http://127.0.0.1:8787'
  function send(path, data) {
    const body = JSON.stringify(data)
    const request = new Request(`${origin}/api/${path}`, body && {
      method: 'POST', body, headers: { origin, 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) },
    })
    return ranking(request, db, key, {})
  }
  assert.equal((await send('start', {})).status, 503)
  await db.prepare('UPDATE ranking_gate SET enabled=1').run()
  const start = await send('start', {})
  const { ticket } = await start.json()
  const [board, time, nonce, mac] = ticket.split('.')
  const sign = payload => createHmac('sha256', secret).update(payload).digest('hex')
  assert.equal(mac, sign(`${board}.${time}.${nonce}`))
  // Backdate a separate signed start instead of sleeping through a typing run.
  const payload = `${board}.${Date.now() - 2000}.${randomUUID()}`
  const finish = { ticket: `${payload}.${sign(payload)}`, entered: 10, matching: 9, elapsedMs: 1900 }
  for (const extra of [{ score: 100 }, { alias: 'Name' }, { text: 'blue rivers' }, { matching: 11 },
    { entered: 11 }, { elapsedMs: -1 }, { ticket: finish.ticket.replace(board, 'other') }]) {
    assert.equal((await send('finish', { ...finish, ...extra })).status, 400)
  }
  const responses = await Promise.all([send('finish', finish), send('finish', finish)])
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409])
  const { alias, receipt } = await responses.find(r => r.ok).json()
  assert.deepEqual(await (await send('board')).json(), [{ rank: 1, alias, score: 90 }])
  assert.equal(await db.prepare('SELECT receipt_hash FROM ranked_run').first('receipt_hash'),
    createHash('sha256').update(receipt).digest('hex'))
  assert.equal((await send('remove', { receipt })).status, 200)
  assert.equal((await send('finish', finish)).status, 409)
  assert.deepEqual(await (await send('board')).json(), [])
})
