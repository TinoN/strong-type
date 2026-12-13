// The steady stage's finer promises from its plan: taps and Shift on the one drawn keyboard reach a game in its
// frame, a game keeps Enter during play, free practice folds a game's options into a pill, reduced motion cuts
// every swap, and a finish is announced once. Run with `npm run test:stage` after a build; it needs Chrome.
import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { route } from '../src/journey/route.ts'
import { launch, serve } from './browser.mjs'

const settled = `!document.querySelector('.sky-leaving')`
const frameDoc = `document.querySelector('.sky-ready iframe').contentDocument`

// A save with every game before `id` finished, so `id` is next and the map's Enter starts it.
async function openAt(page, site, id) {
  const index = route.findIndex(level => level.id === id)
  const seed = { version: 2, best: Object.fromEntries(route.slice(0, index).map(level => [level.id, 0])), next: id, skills: {}, records: { stars: [], badges: [] } }
  await page.goto(site.url + '/')
  await page.eval(`new Promise(done => { const q = indexedDB.deleteDatabase('typing-progress'); q.onsuccess = q.onerror = q.onblocked = done })`)
  if (index > 0) await page.eval(`new Promise((done, fail) => {
    const q = indexedDB.open('typing-progress', 1)
    q.onupgradeneeded = () => q.result.createObjectStore('private')
    q.onsuccess = () => { const t = q.result.transaction('private', 'readwrite'); t.objectStore('private').put(${JSON.stringify(seed)}, 'journey'); t.oncomplete = () => { q.result.close(); done() }; t.onerror = fail }
  })`)
  await page.goto(site.url + '/')
  await page.until(`document.querySelector('.sky-mapview') && ${settled}`)
}

async function playNext(page) {
  await page.key('Enter')
  await page.until(`document.querySelector('.sky-deck .deck') && ${settled}`)
  await page.key('Enter')
  await page.until(`document.querySelector('.sky-ready, .sky-failed')`)
  assert.equal(await page.eval(`!!document.querySelector('.sky-failed')`), false, 'the game loads')
}

// Press a key on the stage's drawn keyboard with the mouse, as a person would.
async function tap(page, label) {
  const [x, y] = await page.eval(`(() => {
    const key = [...document.querySelectorAll('.sky-kb svg g')].find(group => group.querySelector('text')?.textContent === ${JSON.stringify(label)})
    const r = key.getBoundingClientRect()
    return [r.x + r.width / 2, r.y + r.height / 2]
  })()`)
  await page.click(x, y)
}

test('the stage keyboard, Enter in play, options and announcements at 1470 × 840', { timeout: 300_000 }, async () => {
  const site = await serve('dist'), page = await launch()
  try {
    await page.size(1470, 840)

    // Dungeon Rooms needs Shift: the drawn Shift arms the game in its frame, and a drawn R then types the capital.
    await openAt(page, site, 'dungeon-rooms')
    await playNext(page)
    const prompt = await page.eval(`${frameDoc}.querySelector('.deck .prompt').textContent`)
    assert.match(prompt, /^R/, 'the first room starts with a capital R')
    const before = await page.eval(`${frameDoc}.querySelector('.deck .streak, .deck .stats')?.textContent ?? ''`)
    await tap(page, 'shift')
    assert.equal(await page.eval(`document.querySelectorAll('.sky-kb svg .armed').length > 0`), true, 'Shift arms on the drawn keyboard')
    await tap(page, 'R')
    await page.until(`${frameDoc}.querySelector('.deck .streak, .deck .stats')?.textContent !== ${JSON.stringify(before)}`)
    assert.equal(await page.eval(`document.querySelectorAll('.sky-kb svg .armed').length`), 0, 'Shift lets go after the tap')
    assert.equal(await page.eval(`document.activeElement === document.querySelector('.sky-ready iframe') && ${frameDoc}.activeElement.classList.contains('screen')`), true,
      'the tap leaves focus in the game')

    // Rhythm Duel keeps Enter during play: Enter starts its call, and the stage stays on the game.
    await openAt(page, site, 'rhythm-duel')
    await playNext(page)
    const notice = () => page.eval(`document.querySelector('.sky-pill').textContent`)
    const waiting = await notice()
    await page.key('Enter')
    await page.until(`document.querySelector('.sky-pill').textContent !== ${JSON.stringify(waiting)}`)
    assert.match(await page.eval(`document.querySelector('.sky-title').textContent`), /Rhythm Duel/, 'Enter stayed with the game')
    assert.equal(await page.eval(`!!document.querySelector('.sky-ready')`), true)

    // Free practice folds the game's own options into one pill over the picture.
    await page.eval(`document.querySelector('.sky-back').click()`)
    await page.until(`document.querySelector('.sky-mapview') && ${settled}`)
    await page.eval(`[...document.querySelectorAll('.sky-actions button')].find(button => button.textContent.includes('Free practice')).click()`)
    await page.until(`/Free practice/.test(document.querySelector('.sky-title').textContent) && document.querySelector('.sky-ready') && ${settled}`)
    assert.equal(await page.eval(`${frameDoc}.querySelectorAll('.screen .round-options summary').length`), 1, 'one options pill')
    const options = await page.eval(`(() => {
      const fold = ${frameDoc}.querySelector('.round-options')
      fold.querySelector('summary').click()
      const box = fold.lastElementChild.getBoundingClientRect(), screen = fold.closest('.screen').getBoundingClientRect()
      return { open: fold.open, inside: box.bottom <= screen.bottom + 1 && box.height > 0 }
    })()`)
    assert.deepEqual(options, { open: true, inside: true }, 'the options open inside the picture')
    if (process.env.SHOTS) await page.shot(`${process.env.SHOTS}/1470x840-free-practice-options.png`)
    assert.deepEqual(page.errors, [])
  } finally {
    await page.close()
    await site.close()
  }
})

test('reduced motion cuts every swap, and a finish is announced once', { timeout: 300_000 }, async () => {
  const site = await serve('dist'), page = await launch({ reducedMotion: true })
  try {
    await page.size(1470, 840)
    await openAt(page, site, 'balloon-bop')
    await page.eval(`(() => {
      window.__said = []
      new MutationObserver(() => { const text = document.querySelector('.sky-live').textContent; if (text) window.__said.push(text) })
        .observe(document.querySelector('.sky-live'), { childList: true, characterData: true, subtree: true })
    })()`)
    // A cut leaves no outgoing view behind after the press.
    await page.key('Enter')
    await delay(50)
    assert.equal(await page.eval(`!!document.querySelector('.sky-leaving') || document.getAnimations().some(run => run.playState === 'running' && run.effect?.target?.closest?.('.sky-board'))`), false,
      'the warm-up appears without a crossfade')
    await page.until(`document.querySelector('.sky-deck .deck')`)
    await page.key('Enter')
    await page.until(`document.querySelector('.sky-ready')`)
    for (const key of route[0].prompts.join('')) {
      await page.key(key)
      await delay(60)
    }
    await page.until(`document.querySelector('.sky-won')`)
    await delay(1500)
    const said = await page.eval(`window.__said`)
    assert.equal(said.length, 1, `one announcement: ${JSON.stringify(said)}`)
    assert.match(said[0], /Balloon Bop complete/)
    // The game's own status lines sit in its hidden body, so a screen reader hears only the stage.
    assert.equal(await page.eval(`(() => {
      const frame = document.querySelector('.sky-view iframe')
      if (!frame) return true
      return [...frame.contentDocument.querySelectorAll('[role=status], [aria-live]')]
        .every(item => item.closest('.deck.staged') === null ? getComputedStyle(item).visibility === 'hidden' : true)
    })()`), true)
    assert.deepEqual(page.errors, [])
  } finally {
    await page.close()
    await site.close()
  }
})
