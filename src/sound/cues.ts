// The approved soundbook: each game's small action and the payoff it resolves into, in that
// game's own palette. Scores use the format in score.ts. Beat Jump and Rhythm Duel are absent on
// purpose: their own kick, jump melody and call-and-response voices already play those roles.

export type Pair = { action: string; payoff: string }

export const scenes = {
  'balloon-bop': { action: '0 pop 460 160 95 27', payoff: '0 rub 230 560 150 20;95 pop 650 450 90 16' },
  'obby-climb': { action: '0 dust 1100 2200 90 12;20 wood 230 370 95 23', payoff: '0 wood 220 140 105 28;45 wood 290 180 75 18' },
  'block-miner': { action: '0 rock 340 275 105 30;8 grit 1600 550 100 17', payoff: '0 grit 2200 1000 110 18;34 glass 760 760 300 23' },
  'tile-drop': { action: '0 rub 255 170 95 15', payoff: '0 wood 380 270 65 26;28 wood 535 400 75 19' },
  'stage-beat': { action: '0 wood 640 560 65 23', payoff: '0 bell 392 392 270 18;20 bell 494 494 250 13;38 bell 587 587 240 14' },
  'ninja-signs': { action: '0 dust 1800 3350 85 18', payoff: '0 wind 800 3200 210 22;80 wood 450 240 60 13' },
  'garden-grow': { action: '0 wood 270 190 90 22;16 grit 600 360 80 9', payoff: '0 leaf 630 1650 170 16;72 flute 520 700 170 14' },
  'critter-catch': { action: '0 flute 760 1050 100 18;95 flute 920 810 95 14', payoff: '0 pop 840 280 115 24;55 glass 660 660 210 12' },
  'lawn-guard': { action: '0 pluck 390 710 100 20', payoff: '0 wood 220 150 85 23;60 leaf 980 350 135 19' },
  'fishing-pier': { action: '0 drop 940 440 95 22', payoff: '0 dust 2400 550 180 19;35 drop 370 820 115 18;105 drop 600 1040 100 13' },
  'lane-runner': { action: '0 dust 920 1950 100 18', payoff: '0 wood 180 110 95 24;110 wood 245 150 100 21' },
  // Four Elements changes material with the element being sealed.
  'four-elements:water': { action: '0 drop 360 620 130 20;65 drop 560 825 105 12', payoff: '0 wind 520 2350 250 20;70 drop 720 430 165 14' },
  'four-elements:air': { action: '0 wind 900 1900 120 13;40 flute 620 760 90 9', payoff: '0 wind 700 2800 260 20;90 flute 520 880 170 12' },
  'four-elements:fire': { action: '0 grit 2600 1400 60 15;35 grit 2100 900 55 11', payoff: '0 grit 1800 600 200 19;20 pop 210 90 140 18;90 grit 2400 1100 90 12' },
  'four-elements:earth': { action: '0 rock 210 170 90 24;10 grit 900 400 70 8', payoff: '0 rock 150 95 180 26;20 grit 700 300 200 12;60 rock 260 180 120 16' },
  'crew-tasks': { action: '0 relay 440 440 60 15;0 wood 330 220 40 15', payoff: '0 relay 590 590 80 16;90 relay 885 885 130 16' },
  'ink-turf': { action: '0 rub 390 760 110 17', payoff: '0 pop 240 95 120 22;10 grit 1800 550 135 15;60 drop 520 260 85 14' },
  'ring-rush': { action: '0 glass 910 910 195 20', payoff: '0 glass 1090 1090 170 15;65 glass 1370 1370 220 15' },
  'spell-duel': { action: '0 wind 1150 2500 170 14;55 glass 660 680 145 12', payoff: '0 bell 494 510 260 17;35 glass 740 766 300 17;85 glass 988 1000 235 11' },
  'dungeon-rooms': { action: '0 rock 630 470 90 23;55 wood 245 175 80 16', payoff: '0 grit 780 380 230 20;160 rock 170 125 155 22' },
  'order-up': { action: '0 grit 2200 820 125 18', payoff: '0 bell 830 830 350 24;0 glass 1280 1280 180 8' },
  // Microgame Rush's punchline follows the verb on screen.
  'microgame-rush:slurp': { action: '0 rub 220 660 170 20;85 drop 440 730 95 11', payoff: '0 pop 290 120 120 24;95 pop 185 100 80 15' },
  'microgame-rush:chomp': { action: '0 wood 300 220 50 18', payoff: '0 rock 420 260 80 22;10 grit 2000 700 120 16;70 pop 260 140 90 14' },
  'microgame-rush:pluck': { action: '0 pluck 520 500 70 14', payoff: '0 pluck 660 640 200 22;30 pop 900 500 60 10' },
  'microgame-rush:pump': { action: '0 rub 180 320 90 15', payoff: '0 rub 200 900 220 18;200 pop 600 200 110 24' },
  'microgame-rush:hatch': { action: '0 wood 700 600 40 14', payoff: '0 grit 2600 1200 90 16;20 wood 640 480 70 16;110 flute 900 1250 110 16' },
  'kart-dash': { action: '0 rub 690 440 110 15;0 grit 1650 940 95 11', payoff: '0 motor 108 250 235 24;90 wind 1400 2600 185 12' },
  'web-swing': { action: '0 pluck 780 350 125 22;10 dust 2500 1300 65 10', payoff: '0 wind 850 2800 230 20;90 flute 370 510 140 10' },
  'beam-clash': { action: '0 motor 155 340 165 18;55 glass 580 720 125 9', payoff: '0 motor 390 115 240 23;12 wind 2600 800 220 18' },
} satisfies Record<string, Pair>
export type SceneCue = keyof typeof scenes

// The journey's own controls, kept quiet so they never compete with a game.
export const controls = {
  select: '0 wood 430 340 80 17',
  warmed: '0 pluck 392 392 100 13;75 pluck 494 494 145 14',
  travel: '0 wind 750 1550 150 10;65 pluck 587 587 145 13',
  repeat: '0 wood 430 340 80 11',
}

// The medal sequence, timed in milliseconds from the moment the result appears so each sound
// lands with its animation in celebrate(): the medal lifts at 300, the emblem bursts at 481,
// confetti fans at 580, the first ribbon lands at 1,050 and an earned key reaches the wallet at 1,500.
export const medal = [
  { at: 300, score: '0 flute 330 590 220 22' },
  { at: 481, score: '0 bell 523 523 280 24' },
  { at: 580, score: '0 wind 2300 650 210 17;0 pluck 659 659 240 15' },
  { at: 1050, score: '0 bell 784 784 290 18' },
]
export const keyArrival = { at: 1500, score: '0 glass 1047 1047 320 19;0 bell 523 523 290 11' }
// With reduced motion the whole result appears at once and one short resolved note marks it, at
// the moment the medal would have lifted, so the scene's own payoff still lands first.
export const settled = { at: 300, score: '0 bell 523 523 320 20' }

export function finish(key: boolean, moving: boolean) {
  if (!moving) return [settled]
  return key ? [...medal, keyArrival] : medal
}
