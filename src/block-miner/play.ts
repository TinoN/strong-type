import { mount } from './main'

const mine = document.querySelector<HTMLElement>('#mine')!
const replay = document.querySelector('button')!
let cleanup: (() => void) | undefined
function start() {
  cleanup?.()
  replay.textContent = 'Restart'
  cleanup = mount(mine, { onFinish: () => { replay.textContent = 'Play again' } })
}
replay.onclick = start
start()
