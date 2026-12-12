import { chapterOf, route } from './route.ts'
import type { Level, LevelId } from './route.ts'
import type { Impact, Shape } from './fx.ts'

const pictures = import.meta.glob<string>('./art/chapter-*.webp', { eager: true, query: '?url', import: 'default' })
export const chapterArt = (chapter: number) => pictures[`./art/chapter-${chapter + 1}.webp`]!

// Each illustration is 1600 × 768 with four keycap islands in the same places. x is the island
// centre and y the bottom of its keycap, both as fractions of the picture.
export const islands = [[.145, .78], [.382, .59], [.61, .775], [.853, .585]] as const

export const islandOf = (level: Level) => islands[route.indexOf(level) % 4]!

export const settings = [
  { name: 'Floating keys', colors: ['#ff5d8f', '#ffa514', '#17c3a2', '#4d8dff', '#a685ff', '#ffe27c'], shapes: ['tape', 'block', 'streak'] },
  { name: 'Music stage', colors: ['#ff6ad5', '#ffd23f', '#9b5de5', '#00f5d4', '#ff8fab', '#fff3b0'], shapes: ['note', 'tape', 'streak'] },
  { name: 'Garden harbor', colors: ['#7bd389', '#ffd166', '#ef8354', '#4cc9f0', '#f7aef8', '#ffffff'], shapes: ['leaf', 'tape', 'drop'] },
  { name: 'Neon city', colors: ['#4cc9f0', '#f72585', '#ffbe0b', '#80ffdb', '#b5179e', '#ffffff'], shapes: ['drop', 'streak', 'tape'] },
  { name: 'Storybook', colors: ['#ffd60a', '#e0aaff', '#ff8fa3', '#9bf6ff', '#ffc6ff', '#fffbe6'], shapes: ['star', 'tape', 'streak'] },
  { name: 'Race in the clouds', colors: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ffffff'], shapes: ['check', 'tape', 'streak'] },
] satisfies { name: string; colors: string[]; shapes: Shape[] }[]

export const settingOf = (level: Level) => settings[chapterOf(level)]!

// The headline that lands with the emblem, in each game's own words. Landing is how long the
// game's own ending plays before the stage dims it; impact is the scene's own flourish as it does.
export const finales: Record<LevelId, { title: string; landing: number; impact: Impact; shape?: Shape }> = {
  'balloon-bop': { title: 'All eight up!', landing: 650, impact: 'glint' },
  'obby-climb': { title: 'Summit reached!', landing: 900, impact: 'rise', shape: 'block' },
  'block-miner': { title: 'Gems mined!', landing: 600, impact: 'rain', shape: 'block' },
  'tile-drop': { title: 'Tower built!', landing: 700, impact: 'rain', shape: 'block' },
  'stage-beat': { title: 'Encore!', landing: 700, impact: 'rise', shape: 'note' },
  'beat-jump': { title: 'Stuck the landing!', landing: 900, impact: 'rings' },
  'rhythm-duel': { title: 'Duel won!', landing: 800, impact: 'rise', shape: 'note' },
  'ninja-signs': { title: 'Wind move!', landing: 900, impact: 'trail' },
  'garden-grow': { title: 'Garden in bloom!', landing: 800, impact: 'rise', shape: 'leaf' },
  'critter-catch': { title: 'All caught!', landing: 700, impact: 'rings' },
  'lawn-guard': { title: 'Lawn saved!', landing: 700, impact: 'rise', shape: 'leaf' },
  'fishing-pier': { title: 'Big catch!', landing: 800, impact: 'rings' },
  'lane-runner': { title: 'Finish line!', landing: 800, impact: 'trail' },
  'four-elements': { title: 'Elements united!', landing: 800, impact: 'rings' },
  'crew-tasks': { title: 'Tasks complete!', landing: 700, impact: 'glint' },
  'ink-turf': { title: 'Turf painted!', landing: 800, impact: 'rain', shape: 'drop' },
  'ring-rush': { title: 'Ring rush!', landing: 700, impact: 'rings' },
  'spell-duel': { title: 'Spell cast!', landing: 900, impact: 'glint' },
  'dungeon-rooms': { title: 'Dungeon cleared!', landing: 800, impact: 'rain', shape: 'star' },
  'order-up': { title: 'Order up!', landing: 700, impact: 'rise', shape: 'drop' },
  'microgame-rush': { title: 'Rush complete!', landing: 900, impact: 'rings' },
  'kart-dash': { title: 'Checkered flag!', landing: 1100, impact: 'trail' },
  'web-swing': { title: 'Swung home!', landing: 1000, impact: 'glint' },
  'beam-clash': { title: 'Beam victory!', landing: 1100, impact: 'glint' },
}

export const icons = {
  map: '<path d="M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17m8-14v17"/>',
  play: '<path fill="currentColor" stroke="none" d="M5 4Q5 1 8 3L20 10Q23 12 20 14L8 21Q5 23 5 20Z"/>',
  arrow: '<path d="M3 12H21M13 4L21 12L13 20" stroke-width="3.4"/>',
  back: '<path d="M21 12H3M11 4L3 12L11 20" stroke-width="3.4"/>',
  retry: '<path d="M5 8a9 9 0 1 1 -1 7M4 2v7h7" stroke-width="2.8"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.6" fill="currentColor"/><path d="M7 10V7a5 5 0 0 1 10 0v3" stroke-width="2.6"/>',
  key: '<circle cx="15" cy="8" r="6" stroke-width="3.5"/><path d="M11 12L3 20M5 18l3 3" stroke-width="4"/>',
  check: '<path d="M4 13l5 5L20 6" stroke-width="4"/>',
  flag: '<path d="M5 22V3M5 4q4-3 8-1t7 0v10q-4 2 -7 0t-8 1"/>',
  spark: '<path d="M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z" fill="currentColor"/>',
  coach: '<path d="M4 20c0-5 3-8 8-8s8 3 8 8M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/>',
  close: '<path d="M5 5l14 14M19 5L5 19" stroke-width="3"/>',
}
export type Icon = keyof typeof icons
export const icon = (name: Icon) => `<svg viewBox="0 0 24 24" class="sky-ico" aria-hidden="true" focusable="false" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" fill="none">${icons[name]}</svg>`

const wing = (flip: boolean) => `<g${flip ? ' transform="translate(360 0) scale(-1 1)"' : ''}>
  <path fill="#e78544" stroke="#6a3574" stroke-width="5" d="M112 116Q58 122 8 83Q2 125 39 139L20 141Q32 170 65 171L49 176Q71 203 121 181Z"/>
  <path fill="#fff3b6" d="M110 121Q54 122 12 88Q13 127 85 141L26 145Q47 172 93 163L56 177Q87 195 126 172Z"/>
  <path fill="#fff" d="M12 88Q48 111 80 116Q43 119 19 104Z"/></g>`
const twinkles = [[62, 60, 16], [305, 45, 18], [322, 170, 9], [280, 191, 10], [83, 197, 7], [41, 29, 8]]
  .map(([x, y, s]) => `<path class="sky-twinkle" fill="#fff7b5" transform="translate(${x} ${y}) scale(${s})" d="M0 -1Q.1 -.08 .8 0Q.08 .1 0 1Q-.1 .08 -.8 0Q-.08 -.1 0 -1"/>`).join('')
export const wings = `<svg viewBox="0 0 360 228" aria-hidden="true" focusable="false">${wing(false)}${wing(true)}${twinkles}</svg>`
