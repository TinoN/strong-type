import type { CrewRun } from './run'

// The first two leads connect during the review; the others wait for their symbols.
const leads = [
  { key: '4', socket: 2, color: '#ff3648', shade: '#ac182f', code: 3 },
  { key: '7', socket: 0, color: '#f9e33c', shade: '#b89035', code: 3 },
  { key: '-', socket: 3, color: '#4287fc', shade: '#2c47a3', code: 4 },
  { key: '/', socket: 1, color: '#eb53fc', shade: '#912698', code: 5 },
]

function wires(run: CrewRun) {
  return leads.map(({ key, socket, color, shade, code }, i) => {
    const connected = run.index > code || (run.index === code && run.code.slice(0, run.cursor).includes(key))
    const y = 81 + 39 * i, end = 81 + 39 * socket
    const path = connected ? `M167 ${y}C222 ${y} 248 ${end} 272 ${end}` : `M167 ${y}c55 0 27 12 51 14`
    return `<g class="${connected ? 'linked' : 'loose'}">
      <path d="${path}" stroke-width="14"/>
      <path d="${path}" stroke="${shade}" stroke-width="9"/>
      <path d="${path}" stroke="${color}" stroke-width="6"/>
      ${connected ? '' : `<path d="M218 ${y + 14}l9 -2" stroke="#f4ad5d" stroke-width="4"/>`}
      <rect x="157" y="${y - 9}" width="18" height="18" rx="2" fill="${color}"/>
      <rect x="272" y="${end - 13}" width="47" height="26" rx="3" fill="${color}"/>
      <text x="295" y="${end + 7}" stroke="none" fill="#11101b">${key}</text>
    </g>`
  }).join('')
}

export function panel(run: CrewRun) {
  const display = [...run.code].map((key, i) => `<text x="${458 + (i - (run.code.length - 1) / 2) * 40}" y="70">${i < run.cursor ? key : '_'}</text>`).join('')
  const keypad = [...'123456789-0/'].map((key, i) => {
    const lit = key === run.key
    return `<g transform="translate(${363 + i % 3 * 65} ${94 + Math.floor(i / 3) * 31})">
      <rect width="57" height="27" rx="4" fill="${lit ? '#d39331' : '#92919d'}"/>
      <rect x="1" y="1" width="55" height="19" rx="3" stroke="none" fill="${lit ? '#ffeb60' : '#e7e7f1'}"/>
      <text x="28" y="20" fill="#11101b" stroke="none">${key}</text>
    </g>`
  }).join('')
  return `<svg viewBox="0 0 750 260" aria-hidden="true" text-anchor="middle" font-weight="700" font-size="21"
    fill="none" stroke="#11101b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <text x="245" y="50" fill="white" paint-order="stroke">${run.finished ? 'ONLINE' : 'WIRES'}</text>
    <path d="M166 59H324"/>
    ${wires(run)}
    <rect x="361" y="36" width="194" height="48" rx="5" fill="#143429" stroke-width="4"/>
    <g class="readout" font-family="monospace" font-size="32" stroke="none" fill="#81ff99">${display}</g>
    ${keypad}
  </svg>`
}
