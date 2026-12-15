export const chapters = [
  'Find the keys', 'Find a rhythm', 'Build words', 'Use the whole keyboard',
  'Type exactly', 'Build speed without a deadline',
]

import { layoutText } from '../keyboard.ts'

// Only prompts count toward a finish. Each guide string is a separate, untimed exercise.
// Prompts and guides are written for the US board and mapped onto the German keys per layout.
function level<const ID extends string>(id: ID, name: string, prompts: string[], guide: string[],
  tip: string, settings: string, after: string[] = []) {
  const typed = prompts.map(layoutText), shown = guide.map(layoutText)
  return { id, name, prompts: typed, guide: shown, tip, settings, after: after.map(layoutText), positions: typed.join('').length }
}

export const route = [
  level('balloon-bop', 'Balloon Bop', ['fjfjffjj'], ['fj'],
    'Feel the bumps under both index fingers. Lift between taps. No Shift needed.', '8 bops'),
  level('obby-climb', 'Obby Climb', ['fjdkjfkdfkjd'], ['dk'],
    'Rest your middle fingers beside F and J.', 'Inner keys · 12 jumps · day', ['sl']),
  level('block-miner', 'Block Miner', ['slsl', 'a;a;', 'ghgh', 'ded', 'kik'], ['sl', 'a;', 'gh', 'ded', 'kik'],
    'Start with ring fingers, then little fingers. Reach in or up, then come home.', '5 groups'),
  level('tile-drop', 'Tile Drop', ['fjdkslaghjdf'], ['fjdk', 'slag', 'hjdf'],
    'Follow the landing guide. One key places a whole piece.', 'Home row · 12 tiles · guide on'),
  level('stage-beat', 'Stage Beat', ['fjdk', 'sla;', 'fjdksla;'], ['fjdk', 'sla;'],
    'Follow just the lit note. It waits for you.', '60 BPM suggestion', ['frf', 'juj']),
  level('beat-jump', 'Beat Jump', ['fjdksla;jfkdls;a'], ['fjdksla;'],
    'Try a late jump. You can still land it.', '90 BPM · 8 fingers · sound on', ['ftf', 'lol']),
  level('rhythm-duel', 'Rhythm Duel', ['fjfj', 'dfjk', 'jjfd', 'fkdj'], ['fjfj'],
    'Listen, then echo. Hear the call again or finish after the music stops.', '100 BPM · DFJK · sound on · 4 riffs'),
  level('ninja-signs', 'Ninja Signs', ['he', 'hi', 'th', 'er', 'ou', 'in'], ['jnj', 'he', 'hi', 'th', 'er', 'ou', 'in'],
    'Tap one letter at a time, not both together.', '6 pairs'),
  level('garden-grow', 'Garden Grow', ['sun', 'seed', 'pea', 'mint', 'pea pod'], ['seed', 'pm', 'pea pod'],
    'Lift between the two E taps. Use a thumb to join two words.', '5 plantings'),
  level('critter-catch', 'Critter Catch', ['pip', 'moss', 'coco', 'vivi'], ['pip', 'moss', 'cv'],
    'Reach down for C and V, then come home.', '4 names'),
  level('lawn-guard', 'Lawn Guard', ['root', 'mint', 'leaf', 'pear', 'rain'], ['mint'],
    'Watch one lane. Walkers wait until you finish the word.', '4 letters · 5 words', ['mint tea', 'sws', 'aqa']),
  level('fishing-pier', 'Fishing Pier', ['tuna', 'puffer', 'ray', 'snapper', 'bass'], ['jyj', 'fbf', 'puf', 'fer', 'snap', 'per'],
    'Join puf and fer, then snap and per. No extra spaces.', '5 fish · mixed order', ['a ray']),
  level('lane-runner', 'Lane Runner', ['kxavhurmjfqobtedwzigyncspl'], ['sxs', 'aza', 'wax', 'quiz'],
    'Reach down to X and Z. Steer with letters, not arrows.', '26 letters · day'),
  level('four-elements', 'Four Elements', ['pour', 'dash', 'vbnm', '2749'], ['pour', 'dash', 'vbnm', '27', '49'],
    'Use the number row above the letters. Reach up and come home.', 'Water first · 16 keys'),
  level('crew-tasks', 'Crew Tasks', ['13', '56', '80', '4729', '47-2', '9/3'], ['13', '56', '80', '4729', '-/'],
    'Meet two numbers at a time, then the hyphen and slash.', '6 codes', ['my box']),
  level('ink-turf', 'Ink Turf', ['pack my box with five dozen square glass jars'], ['pack my box', 'with five dozen', 'square glass jars'],
    'Join the three parts with Space. Rival ink cannot erase your work.', '3 parts · 45 characters'),
  level('ring-rush', 'Ring Rush', ['go', 'streak', 'go.', 'go, go.', 'red ring.'], ['go', '.,'],
    'Copy lowercase exactly. Turn Caps Lock off. Only your streak can scatter.', '5 prompts'),
  level('spell-duel', 'Spell Duel', ['aurell.', 'niva lux.', 'vestra, soar.'], ['aurell.', 'niva lux.', 'vestra, soar.'],
    'Copy the spell you see, including spaces and punctuation.', '3 spells · phrases'),
  level('dungeon-rooms', 'Dungeon Rooms', ['Ring, Bell!', 'Is it Dawn?', 'Moon, shine!'], ['rRr', 'iIi', '!', '?'],
    'Hold the opposite Shift, tap, then release. On screen, tap Shift once per character.', '3 rooms · short inscriptions'),
  level('order-up', 'Order Up', ['Milk?', '2 pies.', '2 Kelp Fries, no salt!'], ['Milk?', '2 pies.', '2 Kelp Fries,', ' no salt!'],
    'Pause at the comma. Keep the space after it.', '3 tickets'),
  level('microgame-rush', 'Microgame Rush', ['slurp', 'chomp', 'pluck', 'pump', 'hatch'], ['slurp'],
    'Five seconds is just for bonus points. Your word waits.', 'Slurp first · 700 ms punchline'),
  level('kart-dash', 'Kart Dash', ['red kart.', 'we go fast.', 'we go past the gate.'], ['red kart.'],
    'Clean words boost. Keep typing through a skid.', '3 laps'),
  level('web-swing', 'Web Swing', ['catch the wind.', 'fly past the train.', 'the rooftops glow.'], ['catch the wind.'],
    'Finish each block with a period. Rest or type through the swing.', 'Day · 3 blocks'),
  level('beam-clash', 'Beam Clash', ['go', 'your power', 'Go, team!', 'We win, 2 to 1!'], ['go', 'Go, team!', '2 to 1!'],
    'Each burst counts. The last correct character wins at any speed.', '4 bursts'),
]
export type Level = typeof route[number]
export type LevelId = Level['id']
export const chapterOf = (level: Level) => Math.floor(route.indexOf(level) / 4)
export const exact = (level: Level) => chapterOf(level) >= 4
