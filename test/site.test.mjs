import assert from 'node:assert/strict'
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { unstable_dev } from 'wrangler'

// Hosting contract: API paths win even when a file exists at the same URL.
test('static shell and protected, default-off API share an origin', async t => {
  const assets = await mkdtemp(join(tmpdir(), 'typing-assets-'))
  t.after(() => rm(assets, { recursive: true, force: true }))
  await cp('dist', assets, { recursive: true })
  await mkdir(join(assets, 'api'), { recursive: true })
  await cp('dist/index.html', join(assets, 'api/status.html'))
  const site = await unstable_dev('src/worker.ts', {
    assets, local: true, persist: false, logLevel: 'error',
    experimental: { disableExperimentalWarning: true, watch: false },
  })
  t.after(() => site.stop())
  const page = await site.fetch('/')
  assert.equal(page.status, 200)
  assert.match(page.headers.get('content-type'), /text\/html/)
  assert.match(page.headers.get('content-security-policy'), /connect-src 'self'/)
  const status = await site.fetch('/api/status')
  assert.equal(status.status, 200)
  assert.equal(status.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await status.json(), { version: 1, ranking: false })
  for (const response of [page, status]) {
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer')
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  }
  assert.equal((await site.fetch('/api/status', { method: 'POST' })).status, 405)
  assert.equal((await site.fetch('/api/rankings')).status, 404)
})
