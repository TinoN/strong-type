import { boardId, exercise, rankingRules, validReceipt } from './exercise'
import type { TotalsV1 } from './run'

interface Place { rank: number; alias: string; score: number }
async function api<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  if (!response.ok) throw new Error('Unavailable')
  return response.json()
}

export function board(section: HTMLElement) {
  section.innerHTML = `
    <h2>Local leaderboard check</h2>
    <p>Rank one run to share counts and time, not text. Finish posts a score under a fresh alias for up to 30 days.</p>
    <button id="rank">Rank one run</button>
    <button id="refresh">Refresh top 20</button>
    <p id="upload" aria-live="polite"></p>
    <details><summary>Private removal receipts</summary>
      <p>Copy each receipt before leaving. Reloading clears this list. Anyone with a receipt can remove its result.</p>
      <ul></ul>
      <label>Receipt <input id="receipt" autocomplete="off" spellcheck="false" maxlength="64"></label>
      <button id="remove">Remove result</button>
      <p id="removed" aria-live="polite"></p>
    </details>
    <p id="availability" aria-live="polite"></p>
    <ol></ol>`
  const rank = section.querySelector<HTMLButtonElement>('#rank')!
  const upload = section.querySelector<HTMLElement>('#upload')!
  const availability = section.querySelector<HTMLElement>('#availability')!
  const list = section.querySelector('ol')!
  const receipts = section.querySelector('ul')!
  const receipt = section.querySelector<HTMLInputElement>('#receipt')!
  const removed = section.querySelector<HTMLElement>('#removed')!
  let reading = 0
  async function refresh() {
    const current = ++reading
    list.replaceChildren()
    availability.textContent = 'Checking rankings…'
    try {
      const places = await api<Place[]>('board')
      if (current !== reading) return
      availability.textContent = places.length ? 'Top results' : 'No results yet.'
      for (const place of places) {
        const item = document.createElement('li')
        item.textContent = `${place.alias} · ${place.score}`
        list.append(item)
      }
    } catch {
      if (current === reading) availability.textContent = 'Rankings unavailable.'
    }
  }
  section.querySelector('button#refresh')!.addEventListener('click', refresh)
  section.querySelector('button#remove')!.addEventListener('click', async () => {
    const value = receipt.value
    if (!validReceipt(value)) {
      removed.textContent = 'Enter a 64-character receipt using only 0–9 and a–f.'
      return
    }
    removed.textContent = 'Removing…'
    try {
      const result = await api<{ ok: boolean }>('remove', { receipt: value })
      if (!result.ok) throw new Error()
      receipt.value = ''
      for (const item of receipts.querySelectorAll('li')) {
        if (item.querySelector('code')?.textContent === value) item.remove()
      }
      removed.textContent = 'Removed any matching result.'
      if (upload.textContent?.startsWith('Posted ')) upload.textContent = ''
      void refresh()
    } catch {
      removed.textContent = 'Removal not confirmed. Check your receipt and try again.'
    }
  })
  return {
    rank,
    async start() {
      upload.textContent = 'Requesting a ranked start…'
      try {
        const { ticket } = await api<{ ticket: string }>('start', {})
        if (typeof ticket !== 'string' || !ticket.startsWith(`${boardId}.`)) {
          upload.textContent = 'Ranking version mismatch. Reload before trying again.'
          return
        }
        upload.textContent = 'Type the fixed reference now. Finish within two minutes or cancel to keep this run private.'
        return ticket
      } catch {
        upload.textContent = 'Rankings unavailable. You can still practice.'
      }
    },
    cancel() { upload.textContent = 'Ranking canceled. This run stays private.' },
    async finish(ticket: string, { entered, matching, elapsedMs }: TotalsV1) {
      if (!rankingRules.accepts(exercise, { entered, matching, elapsedMs })) {
        upload.textContent = 'Not submitted. Type exactly ten characters and finish within two minutes.'
        return
      }
      upload.textContent = 'Submitting…'
      try {
        const result = await api<{ alias: string; score: number; receipt: string }>('finish',
          { ticket, entered, matching, elapsedMs })
        if (!validReceipt(result.receipt) || !result.alias || !Number.isInteger(result.score)) throw new Error()
        const item = document.createElement('li')
        const code = document.createElement('code')
        // Keep long capabilities selectable without widening a narrow screen.
        for (const part of result.receipt.match(/.{1,16}/g)!) code.append(part, document.createElement('wbr'))
        item.append(`${result.alias}: `, code)
        receipts.append(item)
        upload.textContent = `Posted ${result.score} as ${result.alias}. Keep the private receipt below for removal.`
        void refresh()
      } catch {
        upload.textContent = 'Ranking not confirmed. Check the board or try another run.'
      }
    },
  }
}
