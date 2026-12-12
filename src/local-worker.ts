import shell, { headers } from './worker'
import { enabled, purge, ranking, type Database } from './ranking'

// Only the explicitly selected loopback entry point has ranking handlers.
// Restarting it invalidates outstanding tickets, including across recovery.
let signingKey: Promise<CryptoKey> | undefined
export default {
  async fetch(request: Request, { DB }: { DB: Database }) {
    const url = new URL(request.url)
    if (url.hostname !== '127.0.0.1' || !url.pathname.startsWith('/api/')) return shell.fetch(request)
    if (url.pathname === '/api/status') {
      if (request.method !== 'GET') return shell.fetch(request)
      return Response.json({ version: 1, ranking: await enabled(DB).catch(() => false) }, { headers })
    }
    signingKey ??= crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
    return ranking(request, DB, await signingKey, headers)
  },
  async scheduled(_event: unknown, { DB }: { DB: Database }) {
    await purge(DB)
  },
}
