// A visit's first frames, from the ask that no one sees plain page text before the game: until the stage is
// ready the page is blank in its own background colour, the stage is first seen with its map picture and font in
// place, and the tab carries the site's title and icon. Run with `npm run test:stage` after a build; it needs Chrome.
import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { launch, serve } from './browser.mjs'

async function withPage(run) {
  const site = await serve('dist'), page = await launch()
  try {
    await page.size(1470, 840)
    await run(page, site)
  } finally {
    await page.close()
    await site.close()
  }
}

test('before its scripts load, the page shows no text, only the background behind the stage', () => withPage(async (page, site) => {
  await page.send('Network.enable')
  await page.send('Network.setBlockedURLs', { urls: ['*.js'] })
  await page.goto(site.url + '/')
  assert.equal(await page.eval(`document.body.innerText.trim()`), '')
  // #efeffb, the page colour around the stage (body in deck.css).
  assert.equal(await page.eval(`getComputedStyle(document.documentElement).backgroundColor`), 'rgb(239, 239, 251)')
}))

test('the first frame that shows any of the stage already has its map picture and font', () => withPage(async (page, site) => {
  // As on a slow connection, the map picture and then the font arrive late, both inside the stage's two-second
  // wait: a stage shown at once lacks both, and one waiting only for its picture still lacks the font.
  const late = { '.webp': 600, '.woff2': 1200 }
  await page.send('Fetch.enable', { patterns: Object.keys(late).map(type => ({ urlPattern: `*${type}` })) })
  page.on('Fetch.requestPaused', async ({ requestId, request }) => {
    await delay(late[Object.keys(late).find(type => request.url.endsWith(type))])
    await page.send('Fetch.continueRequest', { requestId })
  })
  // Watches every frame from the page's start, before test code could poll, for the stage's first visible frame.
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    requestAnimationFrame(function watch() {
      const stage = document.querySelector('.sky')
      if (!stage || getComputedStyle(stage).opacity === '0') return requestAnimationFrame(watch)
      const art = stage.querySelector('.sky-art')
      window.firstSeen = {
        picture: !!art && art.complete && art.naturalWidth > 0,
        font: [...document.fonts].some(face => face.family.replace(/"/g, '') === 'Fredoka' && face.status === 'loaded'),
      }
    })` })
  await page.goto(site.url + '/')
  await page.until(`window.firstSeen`)
  assert.deepEqual(await page.eval(`window.firstSeen`), { picture: true, font: true })
}))

test('the game and privacy pages carry the site title and icons', () => withPage(async (page, site) => {
  await page.goto(site.url + '/')
  assert.equal(await page.eval(`document.title`), 'Strong Type - Learn and Practice Typing by Having Fun')
  for (const path of ['/', '/privacy']) {
    await page.goto(site.url + path)
    const icons = await page.eval(`Promise.all([...document.querySelectorAll('link[rel~=icon], link[rel=apple-touch-icon]')].map(async link => {
      const image = new Image()
      image.src = link.href
      await image.decode()
      return [link.getAttribute('href'), image.naturalWidth, image.naturalHeight]
    }))`)
    // The PNGs' sizes are the ones their links declare and iOS asks for.
    assert.deepEqual(icons.filter(([href]) => href.endsWith('.png')), [['/favicon.png', 32, 32], ['/apple-touch-icon.png', 180, 180]], path)
    assert.ok(icons.some(([href, width]) => href === '/favicon.svg' && width > 0), `${path}: the SVG icon draws`)
  }
}))
