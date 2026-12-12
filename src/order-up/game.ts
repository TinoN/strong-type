import { mountDeck } from '../deck'
import { baseKey, needsShift } from '../keyboard'
import './game.css'

const orders = ['Milk?', '2 pies.', '2 Kelp Fries, no salt!']
const positions = orders.join('').length

type Hooks = {
  onCue?: (character: string) => void
  onRepeatedMiss?: (character: string) => void
  onFinish?: (result: { positions: number; firstTries: number }) => void
}

export function mount(root: HTMLElement, hooks: Hooks = {}) {
  const game = document.createElement('div')
  game.className = 'order-up'
  game.innerHTML = `
    <div class="order-board"></div>
    <div class="order-controls">
      <span role="status"></span>
      <button type="button">Restart</button>
    </div>`
  root.replaceChildren(game)
  const board = game.querySelector<HTMLElement>('.order-board')!
  const status = game.querySelector('[role=status]')!
  const restart = game.querySelector('button')!
  const diner = document.createElement('div')
  diner.className = 'order-diner'
  diner.setAttribute('aria-hidden', 'true')
  const tickets = orders.map(() => {
    const ticket = document.createElement('div')
    ticket.className = 'order-ticket'
    diner.append(ticket)
    return ticket
  })

  let index = 0, cursor = 0, misses = 0, hits = 0, attempts = 0, streak = 0, firstTries = 0
  let shifted = false
  let disposed = false
  const deck = mountDeck(board, {
    name: 'Order Up',
    tint: '#085063',
    sound: 'order-up',
    content: diner,
    howTo: 'Copy each ticket exactly. Hold Shift for the lit key, or tap Shift once on the drawn keyboard.',
    exact: { onShift(active) {
      shifted = active
      if (orders[index]) guide()
      else deck.clearShift()
    } },
    onFocus(active) {
      if (!active && shifted) deck.clearShift()
    },
    onKey,
  })
  const screen = board.querySelector<HTMLElement>('.screen')!

  function guide() {
    const next = orders[index]![cursor]!
    const key = next === ' ' ? 'Space' : next
    const cue = shifted ? (needsShift(next) ? `Shift on · tap ${key}` : 'Tap Shift to turn it off')
      : needsShift(next) ? `Shift + ${baseKey(next).toUpperCase()}` : key
    status.textContent = `${misses ? 'Try again' : `Ticket ${index + 1} of 3`} · ${cue}`
  }

  function showPrompt() {
    const order = orders[index] ?? ''
    // Keep the joining space at the start of the second line, not in the printed comma.
    const split = order.indexOf(',') + 1
    const secondLine = split > 0 && cursor >= split
    const line = secondLine ? order.slice(split) : order.slice(0, split || order.length)
    deck.show(line, secondLine ? cursor - split : cursor, streak, hits, attempts)
  }

  function render() {
    const order = orders[index]
    tickets.forEach((ticket, i) => {
      ticket.classList.toggle('current', i === index)
      ticket.classList.toggle('served', i < index)
      ticket.textContent = i < index ? 'Served!' : orders[i]!.replace(',', ',\n')
    })
    showPrompt()
    if (order) {
      guide()
      hooks.onCue?.(order[cursor]!)
    } else {
      status.textContent = `All three served! ${firstTries} of ${positions} first try`
      restart.textContent = 'Play again'
      hooks.onFinish?.({ positions, firstTries })
    }
  }

  function onKey(character: string) {
    const order = orders[index]
    if (disposed || !order) return
    const expected = order[cursor]!
    const correct = character === expected
    attempts++
    deck.feedback(character, correct)
    if (!correct) {
      streak = 0
      misses++
      showPrompt()
      guide()
      if (misses === 2) hooks.onRepeatedMiss?.(expected)
      return
    }
    if (!misses) firstTries++
    misses = 0
    hits++
    streak++
    if (++cursor === order.length) {
      deck.payoff()
      index++
      cursor = 0
    }
    render()
  }

  restart.onclick = () => {
    deck.clearShift()
    index = cursor = misses = hits = attempts = streak = firstTries = 0
    restart.textContent = 'Restart'
    screen.focus({ preventScroll: true })
    render()
  }
  render()
  return () => {
    disposed = true
    restart.onclick = null
    game.remove()
  }
}
