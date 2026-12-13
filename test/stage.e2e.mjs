// The steady stage: every journey view keeps one stage box that fills the window
// height less its margins, and the one drawn keyboard never moves; Enter walks from a first visit into game 2.
// Run with `npm run test:stage` after a build; it needs Chrome (set CHROME to its path if it is elsewhere).
import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { route } from '../src/journey/route.ts'
import { launch, serve } from './browser.mjs'

// ONLY='["Laptop",1470,840]' runs one window; SHOTS=<folder> keeps a picture of every game in play.
const windows = process.env.ONLY ? [JSON.parse(process.env.ONLY)] : [['Chromebook', 1366, 655], ['Laptop', 1470, 840], ['Desktop', 1920, 950], ['Tablet upright', 820, 1180]]
// The plan's stage box: 12 px margins above and below, none under 700 px tall.
const stageHeight = height => height - (height >= 700 ? 24 : 0)

const measure = `(() => {
  const box = item => { const r = item.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }
  const view = document.querySelector('.sky-view')
  const frame = view.querySelector(':scope > :not(.sky-leaving) iframe')
  return {
    stage: box(document.querySelector('.sky')), keys: box(document.querySelector('.sky-kb')),
    page: document.documentElement.scrollHeight, frame: frame && box(frame), area: box(view),
    title: document.querySelector('.sky-title').textContent, leaving: !!document.querySelector('.sky-leaving'),
  }
})()`
const settled = `!document.querySelector('.sky-leaving')`

async function open(page, site, seed) {
  await page.goto(site.url + '/')
  await page.eval(`new Promise(done => { const q = indexedDB.deleteDatabase('typing-progress'); q.onsuccess = q.onerror = q.onblocked = done })`)
  if (seed) await page.eval(`new Promise((done, fail) => {
    const q = indexedDB.open('typing-progress', 1)
    q.onupgradeneeded = () => q.result.createObjectStore('private')
    q.onsuccess = () => { const t = q.result.transaction('private', 'readwrite'); t.objectStore('private').put(${JSON.stringify(seed)}, 'journey'); t.oncomplete = () => { q.result.close(); done() }; t.onerror = fail }
  })`)
  await page.goto(site.url + '/')
  await page.until(`document.querySelector('.sky-mapview') && ${settled}`)
}

async function type(page, text) {
  for (const key of text) {
    await page.key(key)
    await delay(60)
  }
}

for (const [name, width, height] of windows) {
  test(`${name} ${width} × ${height}: one stage height and one keyboard box on every view`, { timeout: 600_000 }, async () => {
    const site = await serve('dist'), page = await launch()
    try {
      await page.size(width, height)
      const check = async (label, { retracted = false } = {}) => {
        await page.until(settled)
        const seen = await page.eval(measure)
        assert.equal(seen.stage[3], stageHeight(height), `${label}: stage height`)
        assert.ok(seen.page <= Math.max(height, 560), `${label}: nothing outside the stage (${seen.page})`)
        if (retracted) assert.equal(seen.keys[3], 0, `${label}: keyboard retracted`)
        else assert.deepEqual(seen.keys, reference, `${label}: keyboard box`)
        return seen
      }
      // A first visit: Enter presses Start, Play now, then Next after the reveal, into game 2's warm-up.
      await open(page, site)
      const first = await page.eval(measure)
      const reference = first.keys
      await check('map')
      await page.key('Enter')
      await page.until(`document.querySelector('.sky-deck .deck')`)
      assert.match((await check('warm-up')).title, /Balloon Bop/)
      await page.key('Enter')
      await page.until(`document.querySelector('.sky-ready')`)
      const played = await check('play')
      assert.equal(played.frame[3] + 0, played.area[3], 'play: the frame is the picture area')
      await type(page, route[0].prompts.join(''))
      await page.until(`document.querySelector('.sky-won')`)
      // The keyboard folds away over a short transition.
      await page.until(`document.querySelector('.sky-kb').getBoundingClientRect().height === 0`)
      await check('finish', { retracted: true })
      // The first Enter only completes the reveal; the second presses Next.
      await page.key('Enter')
      await delay(100)
      assert.match(await page.eval(`document.querySelector('.sky-title').textContent`), /Complete/)
      await page.key('Enter')
      // Leaving the finish unfolds the keyboard again while the flight plays in the picture area.
      await page.until(`document.querySelector('.sky-passage') && Math.round(document.querySelector('.sky-kb').getBoundingClientRect().height) === ${reference[3]}`)
      await check('next stop')
      await page.until(`/Obby Climb/.test(document.querySelector('.sky-title').textContent) && document.querySelector('.sky-deck .deck') && !document.querySelector('.sky-passage')`)
      await check('game 2 warm-up')

      // Every game's warm-up and play, from a save with 23 finishes.
      const best = Object.fromEntries(route.slice(0, 23).map(level => [level.id, 0]))
      await open(page, site, { version: 2, best, next: route[23].id, skills: {}, records: { stars: [], badges: [] } })
      await check('map, chapter 6')
      for (const [index, level] of route.entries()) {
        const chapter = Math.floor(index / 4)
        await page.eval(`document.querySelector('.sky-back:not([hidden])')?.click()`)
        await page.until(`document.querySelector('.sky-mapview') && ${settled}`)
        for (let i = 0; i < 6; i++) {
          const shown = Number(await page.eval(`document.querySelector('.sky-mapview').dataset.chapter`))
          if (shown === chapter) break
          await page.eval(`document.querySelector('${shown < chapter ? '.sky-next' : '.sky-prev'}').click()`)
          await page.until(settled)
        }
        await page.eval(`[...document.querySelectorAll('.sky-station')].find(stop => stop.getAttribute('aria-label').startsWith('Game ${index + 1},')).click()`)
        await page.until(`document.querySelector('.sky-deck .deck') && ${settled}`)
        assert.match((await check(`${level.id} warm-up`)).title, new RegExp(level.name))
        await page.eval(`document.querySelector('.sky-actions .sky-primary').click()`)
        await page.until(`document.querySelector('.sky-ready, .sky-failed')`)
        assert.equal(await page.eval(`!!document.querySelector('.sky-failed')`), false, `${level.id}: the game loads`)
        const seen = await check(`${level.id} play`)
        if (process.env.SHOTS) await page.shot(`${process.env.SHOTS}/${width}x${height}-${String(index + 1).padStart(2, '0')}-${level.id}.png`)
        assert.equal(seen.frame[3], seen.area[3], `${level.id}: frame fills the picture area`)
        assert.equal(seen.frame[2], seen.area[2], `${level.id}: frame width`)
        // The game draws only its picture and prompt strip; its deck has no keyboard of its own.
        const inside = await page.eval(`(() => {
          const doc = document.querySelector('.sky-ready iframe').contentDocument
          const deck = doc.querySelector('.deck'), screen = doc.querySelector('.screen').getBoundingClientRect()
          return { own: !!deck.querySelector('svg.keyboard'), staged: deck.classList.contains('staged'), width: Math.round(screen.width),
            scroll: doc.documentElement.scrollHeight - doc.documentElement.clientHeight }
        })()`)
        assert.deepEqual([inside.own, inside.staged, inside.width, inside.scroll], [false, true, seen.area[2], 0], `${level.id}: staged deck`)
      }
      await page.eval(`document.querySelector('.sky-back').click()`)
      await page.until(`document.querySelector('.sky-mapview') && ${settled}`)
      await page.eval(`[...document.querySelectorAll('.sky-link')].find(link => link.textContent === 'Keyboard check').click()`)
      await page.until(`document.querySelector('.sky-deck .deck') && ${settled}`)
      await check('keyboard check')
      assert.deepEqual(page.errors, [])
    } finally {
      await page.close()
      await site.close()
    }
  })
}
