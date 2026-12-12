import { boardId, exercise, lifetime, rankingRules, validReceipt } from './exercise.ts'
import type { TotalsV1 } from './run'

interface Statement {
  bind(...args: (string | number | null)[]): Statement
  first<T>(): Promise<T | null>
  all<T>(): Promise<{ results: T[] }>
  run(): Promise<unknown>
}
export interface Database { prepare(sql: string): Statement }

const retention = 30 * 86400_000
const animals = ['Otter', 'Heron', 'Robin', 'Panda', 'Finch', 'Koala', 'Puffin', 'Lynx']
const encoder = new TextEncoder()
function hex(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}
function alias() {
  const [index, suffix] = crypto.getRandomValues(new Uint32Array(2))
  return `${animals[index! % animals.length]} ${suffix! % 1000000}`
}
async function hash(receipt: string) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(receipt)))
}
async function sign(key: CryptoKey, message: string) {
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
}

class Invalid extends Error {}
function requireValid(value: unknown): asserts value {
  if (!value) throw new Invalid()
}
async function parse(request: Request) {
  requireValid(request.headers.get('content-type') === 'application/json' && !request.headers.has('content-encoding'))
  const size = Number(request.headers.get('content-length'))
  requireValid(size > 0 && size <= 512 && request.body)
  const reader = request.body.getReader()
  const bytes = new Uint8Array(size)
  let offset = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    requireValid(offset + value.length <= size)
    bytes.set(value, offset)
    offset += value.length
  }
  requireValid(offset === size)
  const text = new TextDecoder().decode(bytes)
  const body = JSON.parse(text)
  // Canonical JSON also rules out duplicate keys and rounded numeric literals.
  requireValid(body && typeof body === 'object' && !Array.isArray(body) && JSON.stringify(body) === text)
  return body as Record<string, unknown>
}

async function budget(db: Database, operation: string, limit: number) {
  return db.prepare(`INSERT INTO ranking_budget VALUES (?, ?, 1)
    ON CONFLICT(operation) DO UPDATE SET minute=excluded.minute,
      requests=CASE WHEN minute=excluded.minute THEN requests+1 ELSE 1 END
    WHERE minute<>excluded.minute OR requests<? RETURNING requests`)
    .bind(operation, Math.floor(Date.now() / 60000), limit).first()
}

export async function enabled(db: Database) {
  return !!await db.prepare('SELECT 1 FROM ranking_gate WHERE singleton=1 AND enabled=1').first()
}
export async function purge(db: Database) {
  await db.prepare('DELETE FROM ranked_run WHERE expires<=?').bind(Date.now()).run()
}

export async function ranking(request: Request, db: Database, key: CryptoKey, headers: HeadersInit) {
  const url = new URL(request.url)
  const reply = (data: unknown, status = 200) => Response.json(data, { headers, status })
  const reject = (status: number) => reply({ error: 'Unavailable' }, status)
  try {
    const operation = url.pathname.slice('/api/'.length)
    const limits = new Map([['board', 120], ['start', 30], ['finish', 60], ['remove', 30]])
    const limit = limits.get(operation)
    if (!limit || !url.pathname.startsWith('/api/')) return reject(404)
    const origin = request.headers.get('origin')
    requireValid(!url.search && !request.headers.has('cookie') && !request.headers.has('authorization'))
    requireValid(operation === 'board' ? request.method === 'GET' && (!origin || origin === url.origin)
      : request.method === 'POST' && origin === url.origin)
    if (!await enabled(db)) return reject(503)
    if (!await budget(db, operation, limit)) return reject(429)
    if (operation === 'board') {
      const { results } = await db.prepare(`SELECT alias, score FROM ranked_run
        WHERE board=? AND expires>? ORDER BY score DESC, nonce LIMIT 20`)
        .bind(boardId, Date.now()).all<{ alias: string; score: number }>()
      return reply(results.map(({ alias, score }, i) => ({ rank: i + 1, alias, score })))
    }
    const body = await parse(request)
    const fields = Object.keys(body).length
    if (operation === 'start') {
      requireValid(fields === 0)
      const payload = `${boardId}.${Date.now()}.${crypto.randomUUID()}`
      return reply({ ticket: `${payload}.${await sign(key, payload)}` })
    }
    if (operation === 'remove') {
      const { receipt } = body
      requireValid(fields === 1 && validReceipt(receipt))
      await db.prepare(`UPDATE ranked_run SET board=NULL, score=NULL, alias=NULL,
        receipt_hash=NULL, expires=ticket_end WHERE receipt_hash=?`).bind(await hash(receipt)).run()
      return reply({ ok: true })
    }
    const { ticket, entered, matching, elapsedMs } = body
    requireValid(fields === 4 && typeof ticket === 'string' && typeof entered === 'number' &&
      typeof matching === 'number' && typeof elapsedMs === 'number')
    const totals: TotalsV1 = { entered, matching, elapsedMs }
    requireValid(rankingRules.accepts(exercise, totals))
    const [revision, time, nonce, signature, extra] = ticket.split('.')
    requireValid(revision === boardId && time && nonce && signature && extra === undefined && /^[a-f0-9]{64}$/.test(signature))
    const bytes = Uint8Array.from(signature.match(/../g)!, pair => parseInt(pair, 16))
    requireValid(await crypto.subtle.verify('HMAC', key, bytes, encoder.encode(`${revision}.${time}.${nonce}`)))
    const now = Date.now()
    const age = now - Number(time)
    requireValid(age >= 0 && age < lifetime && elapsedMs <= age + 100)
    const end = Number(time) + lifetime
    const suspicious = elapsedMs < exercise.unitCount * 60 || age < exercise.unitCount * 60 || age - elapsedMs > 15000
    const receipt = hex(crypto.getRandomValues(new Uint8Array(32)).buffer)
    const name = alias()
    const score = rankingRules.scoring.score(exercise, totals)
    // The unique row is both the consumed ticket and the result. Never replace
    // a conflict: removal and withholding must also survive concurrent retries.
    const inserted = await db.prepare(`INSERT INTO ranked_run
      (nonce,ticket_end,expires,board,score,alias,receipt_hash)
      SELECT ?,?,?,?,?,?,? WHERE unixepoch('subsec') * 1000 < ? AND EXISTS (SELECT 1 FROM ranking_gate WHERE singleton=1 AND enabled=1)
      ON CONFLICT(nonce) DO NOTHING RETURNING nonce`)
      .bind(nonce, end, suspicious ? end : now + retention, suspicious ? null : boardId,
        suspicious ? null : score, suspicious ? null : name, suspicious ? null : await hash(receipt), end).first()
    if (!inserted) return reject(409)
    return suspicious ? reject(422) : reply({ alias: name, score, receipt })
  } catch (error) {
    return reject(error instanceof Invalid || error instanceof SyntaxError ? 400 : 503)
  }
}
