// A small Chrome DevTools Protocol driver over Node's own WebSocket, so the browser checks
// need no extra package. It serves `dist` on loopback and drives one headless Chrome page.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const candidates = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']
export const chrome = candidates.find(path => path && existsSync(path))

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' }

export async function serve(root = 'dist') {
  const server = createServer(async (request, response) => {
    let path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')
    let file = join(root, path)
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
    } catch {
      file = join(root, `${path}.html`)
    }
    try {
      const body = await readFile(file)
      response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(resolve => server.close(resolve)) }
}

export async function launch({ reducedMotion = false } = {}) {
  if (!chrome) throw Error('No Chrome found; set CHROME to its path')
  const profile = await mkdtemp(join(tmpdir(), 'strong-type-chrome-'))
  const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
    '--autoplay-policy=no-user-gesture-required', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] })
  let port
  for (let i = 0; i < 100 && !port; i++) {
    await delay(100)
    try { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0] } catch {}
  }
  if (!port) throw Error('Chrome did not start')
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
  const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let id = 0
  const waiting = new Map()
  const listeners = new Set()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id && waiting.has(message.id)) {
      const { resolve, reject } = waiting.get(message.id)
      waiting.delete(message.id)
      if (message.error) reject(Error(message.error.message))
      else resolve(message.result)
    } else for (const listener of listeners) listener(message)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  await send('Page.enable')
  await send('Runtime.enable')
  // Headless windows never hold focus on their own; frames' blur pause would stop every game.
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  const errors = []
  listeners.add(message => {
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
  })
  if (reducedMotion) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

  const page = {
    errors,
    send,
    on(method, callback) {
      listeners.add(message => { if (message.method === method) callback(message.params) })
    },
    async size(width, height) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    },
    async goto(url) {
      const loaded = new Promise(resolve => {
        const listener = message => { if (message.method === 'Page.loadEventFired') { listeners.delete(listener); resolve() } }
        listeners.add(listener)
      })
      await send('Page.navigate', { url })
      await loaded
    },
    async eval(expression) {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
      return result.result.value
    },
    async until(expression, timeout = 15000) {
      const end = Date.now() + timeout
      while (Date.now() < end) {
        if (await page.eval(expression)) return
        await delay(50)
      }
      throw Error(`Timed out waiting for ${expression}`)
    },
    // Keys go to whatever has focus, inside a frame too, as a person's keyboard would.
    async key(key, { repeat = false } = {}) {
      const named = { Enter: { code: 'Enter', keyCode: 13, text: '\r' }, ' ': { code: 'Space', keyCode: 32, text: ' ' } }
      const info = named[key] ?? { code: '', keyCode: key.toUpperCase().charCodeAt(0), text: key }
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: info.code, windowsVirtualKeyCode: info.keyCode, text: info.text, autoRepeat: repeat })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: info.code, windowsVirtualKeyCode: info.keyCode })
    },
    async click(x, y) {
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    },
    async shot(path) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      const { writeFile } = await import('node:fs/promises')
      await writeFile(path, Buffer.from(data, 'base64'))
    },
    async close() {
      socket.close()
      child.kill()
      await new Promise(resolve => child.once('exit', resolve))
      await rm(profile, { recursive: true, force: true })
    },
  }
  return page
}
