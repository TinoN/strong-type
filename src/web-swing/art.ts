type Paint = string | CanvasPattern
// Flight cel. Layer order runs from the far shoe to the launch hand.
export const ink = '#100f23',
  milk = '#fff8d8',
  red = '#f5253c',
  rust = '#a0093e',
  hot = '#ff7641',
  blue = '#2053cc',
  deep = '#192479',
  ice = '#64eaff',
  sun = '#ffdb38'
export const sheet = (w: number, h: number, s = 2) => {
  const a = document.createElement('canvas')
  a.width = w * s
  a.height = h * s
  const p = a.getContext('2d')!
  p.scale(s, s)
  p.lineJoin = 'round'
  p.lineCap = 'round'
  return p
}
export let c: CanvasRenderingContext2D
export function use(context: CanvasRenderingContext2D) {
  c = context
}
export function P(d: string | Path2D, f: Paint | null, s: Paint | null = ink, w = 2.6) {
  let p = typeof d === 'string' ? new Path2D(d) : d
  if (f) {
    c.fillStyle = f
    c.fill(p)
  }
  if (s) {
    c.strokeStyle = s
    c.lineWidth = w
    c.stroke(p)
  }
  return p
}
export const F = (d: string, f: Paint = ink) => P(d, f, null),
  L = (d: string, s = ink, w = 1.3) => P(d, null, s, w),
  E = (x: number, y: number, a: number, b: number, f: string, s: string | null = null, w = 1.6, r = 0) => {
    let p = new Path2D()
    p.ellipse(x, y, a, b, r, 0, 2 * Math.PI)
    return P(p, f, s, w)
  }
function dots(col: string, r = 0.8, d = 3) {
  const a = sheet(d * 2, d * 2)
  a.fillStyle = col
  for (let [x, y] of [
    [d * 0.5, d * 0.5],
    [1.5 * d, d * 1.5],
  ] as const) {
    a.beginPath()
    a.arc(x, y, r, 0, Math.PI * 2)
    a.fill()
  }
  let p = c.createPattern(a.canvas, 'repeat')!
  p.setTransform(new DOMMatrix().scale(0.5))
  return p
}
function flight() {
  const h = sheet(390, 260, 3)
  c = h
  const dot = dots('#120f2b99', 0.85, 2.7)
  // Back leg kicks up, sole in profile
  P(
    'M179 153Q161 135 137 131L110 132Q100 121 83 113L73 120Q77 138 98 157L105 161Q113 163 119 159L154 177Q170 176 179 153Z',
    blue,
  )
  F(
    'M81 121L100 144L98 137L106 144L112 133L115 145Q149 139 162 156L163 173L124 162L116 158Q109 166 98 155L90 146L102 153Z',
  )
  F('M87 117L100 128L110 133L128 132L114 137L106 140L101 133Z', ice)
  F('M109 142Q134 130 151 142L124 144L111 150Z', dot)
  P('M92 117L85 113L79 96L72 94Q58 90 42 98Q30 104 32 111L36 117L57 116L66 119L77 132Z', red)
  P('M36 116Q29 113 33 106Q43 94 71 95L77 104L69 107L63 103Q52 102 36 116Z', milk, ink, 1.8)
  F('M33 111L52 105L43 110L61 107L69 117L77 122L82 128L77 132L65 120L52 115L36 116Z')
  F('M57 105L62 104L73 112L68 114Z', sun)
  L('M67 97L71 103M61 98L64 101M47 100L52 100M39 105L42 106M72 114L80 109M76 118L81 115')
  P('M75 129L89 113L96 117L83 135Z', sun, ink, 1.8)
  F('M85 127L94 118L92 125L85 133Z')
  // Long two-tailed scarf
  P(
    'M234 104Q201 95 178 108C149 125 148 86 108 96Q89 104 69 84Q87 112 117 106Q133 106 144 123Q156 144 191 128L211 122Z',
    red,
    ink,
    2.4,
  )
  F(
    'M79 94Q104 109 113 102Q131 97 151 119Q165 131 190 114L187 125Q157 146 141 117Q132 105 119 105Q91 112 79 94Z',
    rust,
  )
  F('M148 118Q158 126 164 123Q179 113 189 115Q156 131 148 118Z')
  F('M104 99Q126 88 143 108Q125 97 104 99Z', sun)
  P('M219 104Q203 113 174 101Q147 86 119 84L126 80L96 71Q140 74 174 89Q201 101 227 93Z', red, ink, 2)
  F('M132 82Q151 81 184 99L172 97Z', hot)
  // Far arm and clenched grip
  P('M226 105Q216 94 196 100L191 101Q181 92 158 87L150 98Q168 113 182 118L193 120L215 124Z', blue)
  F('M160 93L184 104L182 100L198 106L193 104L218 102L221 116L184 117Q170 111 160 93Z')
  F('M158 88L181 95L188 102L175 96L173 98Z', ice)
  P('M138 84Q131 82 130 77L130 73L136 67L147 70L154 76L156 83L165 90L154 104L145 93Q137 93 138 84Z', red)
  P('M132 79L126 77Q124 73 127 71L132 68Q132 63 138 64L148 67L152 71L146 77L135 75L133 82Z', red, ink, 1.7)
  F('M136 82L143 76L154 78L151 84L156 89L153 99L146 92L139 91Z')
  L('M131 70L137 67L143 71L139 76M145 68L149 72M127 74L131 74M143 84L147 79L153 81')
  F('M133 68L138 66L142 69L137 68L132 72Z', milk)
  P('M149 98L161 83L170 87L156 105Z', sun, ink, 1.9)
  F('M153 100L165 87L161 96L156 103Z', hot)
  // Jacket and waistband
  P(
    'M155 154L174 139L183 124L197 109L215 102L229 98L245 109Q256 126 241 138L221 143L222 148Q213 156 194 160L197 166L182 182L149 166Z',
    red,
    ink,
    3.5,
  )
  F('M187 124L205 107L218 109L190 126L181 138L174 140Z', hot)
  F(
    'M158 155L183 142L177 150L190 145L181 154L206 143L195 147L221 128L223 114L247 118L238 139L215 146L217 149L194 158L192 166L173 166Z',
  )
  F('M195 136L213 116L218 117L208 130L216 126L210 134L202 137L192 146L184 148Z', milk)
  F('M194 127L201 115L192 117L208 107L210 115L200 118Z', rust)
  F('M170 143L186 132L185 140L199 131L184 145L181 145Z', dot)
  P('M217 98L234 94L244 101L239 115L223 120L200 109L203 99Z', red)
  F('M199 108L223 113L239 103L237 113L222 119Z', rust)
  F('M208 105L215 101L232 109L216 107Z', sun)
  L('M216 108L224 111L233 110M181 139L189 134M187 126L193 124M189 128L193 127')
  P('M149 151L161 143Q165 154 191 164L185 175Q153 169 149 151Z', ink)
  P('M151 151L159 147L167 158L161 163Z', sun, ink, 1.7)
  P('M164 164L171 156L179 162L174 170Z', blue, ink, 1.6)
  L('M166 165L172 159L177 162', ice, 1.3)
  // Foreshortened front leg and high top
  P(
    'M155 156Q142 170 153 181Q164 194 186 187L212 178L179 206L190 220Q221 217 253 181Q266 162 253 148Q245 140 231 144L189 162L173 175Q160 174 155 156Z',
    blue,
    ink,
    3.4,
  )
  F(
    'M154 158Q153 178 172 178L201 159L193 168L228 152L211 166L232 161L225 166L234 170L206 189L212 179L181 191Q153 195 149 177Z',
  )
  F('M184 178Q209 154 238 147L248 149L232 151L222 158L226 152L206 164L201 164Z', ice)
  F('M201 197L242 169L232 171L239 163L241 175L253 164L249 179L217 207L190 218Z', deep)
  F('M194 212L219 194L233 187L242 179L239 188L252 176L257 161L252 184L215 213L190 221Z')
  F('M196 198L229 168L226 180L245 171L224 189L220 187L200 207Z', ice)
  F('M234 152Q255 145 255 165L246 180L234 185L239 166Z', dot)
  L(
    'M251 153L254 162M227 148L243 143M211 163L218 158M209 166L214 164M179 179L192 171M228 198L239 189M223 199L232 192',
  )
  P(
    'M182 193L202 209L201 219L180 228L166 234L133 234L118 240Q98 247 91 239L88 232Q92 215 114 214L129 206L136 197L154 201L159 195L169 191Z',
    red,
    ink,
    3,
  )
  P('M89 232Q98 233 108 227L129 218L151 221L183 209L188 219L164 232L131 234L113 240Q92 247 89 232Z', milk, ink, 2)
  F('M96 239L109 236L121 230L138 229L151 224L163 225L177 220L164 232L129 233L108 242L98 242Z', ink)
  F('M111 215L129 207L137 197L153 201L161 195L173 194L167 206L179 211L153 219L133 217L107 228Z', rust)
  F('M107 224L117 215L134 207L144 206L135 211L149 209L159 198L163 198L159 210L149 214L134 214Z', sun)
  F('M94 227L103 218L113 217L105 224Z', milk)
  L('M117 215L120 221M122 211L126 218M128 209L132 215M134 205L138 211', milk, 2.2)
  L(
    'M95 235L99 238M103 234L106 235M115 228L116 231M120 225L122 227M127 224L130 226M141 223L142 226M150 226L152 225',
  )
  P('M172 190L186 185L212 203L199 218L187 216Z', red, ink, 2.6)
  F('M183 193L201 205L196 213L188 211Z', rust)
  L('M181 191L185 189L203 202', milk, 2)
  E(183, 207, 5, 5, sun, ink)
  // Curled hair, buttery rim light, flight goggles
  P(
    'M228 92C217 97 202 92 203 82Q193 88 181 78Q173 70 178 61Q167 49 182 40Q180 28 196 29Q204 18 214 26Q228 19 234 32Q252 31 250 48L247 68Z',
    ink,
  )
  F(
    'M179 58Q173 48 184 43Q185 31 197 32Q207 23 214 29Q227 24 231 35Q245 34 246 48Q238 35 227 41Q216 32 209 40Q201 36 197 47Q185 43 179 58Z',
    '#74254e',
  )
  F('M182 45Q179 51 182 52Q192 41 196 45Q195 38 205 36Q202 33 196 36Q188 31 186 43Z', hot)
  F('M180 64Q185 73 196 67Q189 84 206 78Q205 91 218 86Q208 95 202 82Q180 89 180 64Z', blue)
  L(
    'M214 31Q222 26 227 35M187 62Q185 55 193 53M197 59Q199 53 204 57M211 47Q219 38 225 46M196 75Q204 74 203 69',
    '#9e355e',
    1.6,
  )
  P('M211 71Q216 54 228 50L241 61L221 84Z', sun)
  F('M216 74L222 59L231 53L223 72Z', hot)
  P(
    'M224 83Q215 67 231 55Q243 39 261 49Q274 51 275 67L269 82L271 88L267 91L264 101Q262 110 253 111L240 109L234 103L230 109L215 98Z',
    '#aa483b',
    ink,
    3,
  )
  F('M236 75L262 70L268 85L265 92L262 101L254 108L243 104L236 99Z', '#ef8654')
  F('M239 90Q248 99 267 86L259 90L257 85L250 90Z', '#bd4e40')
  F('M237 84L246 91L240 87L238 97L251 107L249 103L257 108L264 101L262 109L254 112L236 107L232 104L223 104L216 97Z')
  P('M244 94Q256 96 265 91Q256 108 244 94Z', milk, ink, 1.55)
  L('M247 99L254 102M261 88L265 89M238 89L242 91M241 88L244 89')
  P(
    'M220 84Q209 74 219 65Q220 56 229 54Q235 44 244 47Q251 40 260 47Q273 44 279 55Q286 60 275 69Q265 65 257 61L229 79Z',
    ink,
  )
  F(
    'M222 66Q221 57 232 57Q234 50 243 50Q252 43 261 50Q275 46 278 59Q272 53 264 57L261 53L254 55L255 51L243 57L247 53L238 54L231 61L228 60Z',
    blue,
  )
  F('M262 50Q271 46 277 55L269 52L265 54Z', ice)
  P('M225 68Q249 66 276 62L281 68L274 82L267 84L262 80L254 86L243 87L232 81L225 80Z', sun, ink, 2.8)
  P('M234 71L277 65L272 79L266 81L262 77L253 83L244 84L236 80Z', ink, ink, 1.5)
  F('M236 72L252 70L244 82L239 79Z M254 70L262 69L251 82L246 83Z M272 68L275 67L271 76L267 78Z', ice)
  F('M243 72L250 71L242 79Z M256 70L259 70L251 79Z M268 68L272 67L265 73Z', milk)
  E(225, 78, 9, 11, red, ink, 2.2, -0.25)
  E(224, 78, 6, 7, sun, ink)
  E(225, 78, 3, 4, ink)
  L('M227 88Q230 95 236 94', sun, 1.7)
  // Thrust arm: cobalt sleeve with breaks in the reflected light
  P(
    'M214 127Q218 111 234 109Q249 109 255 123L264 126L290 114L303 139Q276 157 257 157Q250 157 246 151Q225 147 214 137',
    blue,
    ink,
    3,
  )
  F('M214 127L223 114L234 111L245 115L251 123L241 118L227 119L228 122L218 136L214 135Z', ice)
  F(
    'M211 137L219 121L216 134L225 126L221 136L231 131L225 138L248 127L246 121L258 130L273 128L266 146L280 150L261 158L250 154L237 150L229 142L219 145Z',
  )
  F('M223 136Q236 136 248 126L240 135L255 134L249 140L254 149L242 141Z', deep)
  F('M216 134L223 126L234 124L229 131Z', dot)
  L('M224 120L227 118M228 128L233 125M235 134L240 131M238 135L242 133M256 148L263 151')
  // Oversized launch cuff
  P('M254 130L266 119L282 116L302 102L326 102L338 132L307 142L277 152L266 149Z', red, ink, 3.1)
  F('M268 145L277 143L290 131L282 143L315 117L332 127L317 136L293 148L271 151Z', rust)
  F('M263 126L280 119L306 104L312 111L286 121L280 125Z', hot)
  F('M268 125L279 122L276 126L295 116L279 129L277 127L268 131Z', milk)
  F('M260 132L271 142L279 140L271 146L289 144L280 149L267 152Z')
  F('M265 131L302 116L312 135L270 146Z', dot)
  P('M290 113L302 102L323 98L343 129L327 140L314 144L302 137Z', ink)
  P('M292 110L303 105L309 112L319 133L317 142L307 139Z', sun, ink, 1.7)
  F('M298 114L305 113L312 130L308 126L315 136L311 139Z', hot)
  E(295, 133, 8, 6, ink, null, 0, -0.5)
  E(295, 132, 6, 4, ice, ink, 1.3, -0.45)
  L('M273 133L279 132M273 137L282 133M291 118L290 121')
  // Splayed fingers and palm launcher
  P(
    'M311 111L313 96L302 84Q300 76 308 77L320 82L327 94L344 79L359 74Q368 73 365 81L348 93L342 100L362 93L378 95Q385 98 379 104L362 105L351 111L368 113L375 119Q379 126 371 126L358 124L347 126L357 133L360 139Q361 146 352 142L336 134L321 136Z',
    red,
    ink,
    3.1,
  )
  F(
    'M312 89L321 94L325 106L335 101L341 96L338 106L362 98L380 99L378 104L360 105L344 113L366 116L375 124L351 121L337 125L355 135L358 142L341 134L326 135L316 124Z',
    rust,
  )
  F(
    'M313 95L323 103L325 113L338 111L341 106L337 103L346 101L343 106L357 100L345 108L346 113L355 113L346 116L364 119L348 118L339 124L349 124L359 126L347 127L352 131L342 128L353 139L334 132L324 136L319 126Z',
  )
  F(
    'M304 80L308 79L317 84L311 83L307 85Z M331 94L346 81L361 76L354 82L348 83L339 93L336 91Z M346 100L361 94L376 96L362 97L350 102Z M355 113L365 114L369 117Z',
    hot,
  )
  L(
    'M307 87L312 85M317 90L322 89M347 81L351 85M356 78L359 81M350 99L354 104M365 95L365 100M359 115L358 119M354 135L351 139M327 100L333 97M321 119L324 124',
    ink,
    1.6,
  )
  E(332, 114, 12, 13, sun, ink, 2.8, 0.4)
  E(333, 114, 8.5, 10, ink, null, 0, 0.4)
  E(334, 114, 5.6, 7, ice)
  E(335, 113, 3.5, 4, milk)
  L('M312 100L315 106M314 111L319 118M336 91L343 84M358 96L363 95', milk, 1.55)
  // Separate the silhouette from the busy city like a second misregistered ink plate
  const a = sheet(390, 260, 3)
  let s = h.canvas
  a.shadowColor = '#ffcf42'
  a.shadowOffsetX = -5
  a.shadowOffsetY = 6
  a.drawImage(s, 0, 0, 390, 260)
  a.shadowColor = 'transparent'
  a.drawImage(s, 0, 0, 390, 260)
  return a.canvas
}
export const hero = flight()

// Three plates track at different speeds. Buildings converge far below the skyline.
export function city(page: number, night: boolean) {
  let seed = 200 + page * 137
  const rng = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  const cloud = night ? '#7660c6' : '#fff8cd',
    sky = night ? '#33278d' : '#48d7ff',
    limb = night ? '#ff477e' : '#ffb841',
    far = night ? '#803f9b' : '#688fcb',
    shade = night ? '#322577' : '#303f97',
    lit = night ? '#bd56a4' : '#ffa574',
    dark = night ? '#151334' : '#16173a',
    hi = night ? '#43e7ff' : '#ffeb9c',
    key = night ? '#090e2b' : '#171331'
  const a = sheet(750, 260),
    b = sheet(750, 260),
    f = sheet(750, 340)
  c = a
  const fill = (x: number, y: number, w: number, h: number, k: Paint) => {
    c.fillStyle = k
    c.fillRect(x, y, w, h)
  }
  const half = dots(night ? '#22104199' : '#0070c288', 0.83, 2.65),
    speck = dots('#190e4494', 0.7, 2.4)
  fill(0, 0, 750, 260, sky)
  fill(0, 0, 750, 163, half)
  P('M60 129Q110 91 196 86Q312 64 368 96Q476 118 534 72Q581 51 744 86V265H0Z', night ? '#5842b6' : '#91edff', null)
  // Sunburst and printed clouds
  let sx = 356 + page * 16,
    sy = 125,
    sz = night ? 65 : 89
  E(sx, sy, sz, sz, night ? '#fff5ba' : '#fff275')
  for (let i = 0; i < 32; i++) {
    let t = (i * Math.PI) / 16
    c.save()
    c.translate(sx, sy)
    c.rotate(t)
    F('M40 0L395 -12L430 10Z', night ? '#ffc5d016' : '#ffffed44')
    c.restore()
  }
  for (let i = 0; i < 50; i++) {
    let x = rng() * 750,
      y = rng() * 121
    if (night && Math.hypot(x - sx, y - sy) > sz) {
      let r = rng() * 1.6
      E(x, y, r, r, milk)
      if (r > 1.45) {
        L(`M${x - 4} ${y}h8 M${x} ${y - 4}v8`, milk, 0.8)
      }
    }
  }
  for (let [x, y, k, flip] of [
    [-53, 55, 1.15, 1],
    [781, 33, 1.25, -1],
    [602, 104, 0.7, -1],
    [72, 153, 1.5, 1],
    [705, 149, 1.1, -1],
  ] as const) {
    c.save()
    c.translate(x, y)
    c.scale(k * flip, k)
    F('M0 -42Q37 -50 46 -24Q84 -34 94 -5Q116 -12 125 11Q153 10 157 25L266 48L117 34L159 42L0 30Z', cloud)
    F(
      'M0 -3Q22 -12 26 -5Q45 -21 49 0Q67 -4 69 9Q108 1 118 23L184 34L70 26L93 32L0 22Z',
      night ? '#9d63bf' : '#ffd983',
    )
    F('M95 -1Q115 -12 126 10Q159 13 157 24L261 47L147 27Q142 16 121 14Q114 -2 95 -1Z', milk)
    L('M50 -14Q69 -20 76 -7M63 -22Q88 -22 91 -7', night ? '#30267b' : '#f37d6d', 1)
    c.restore()
  }
  L(
    'M105 28L298 52 M37 176L305 141 M411 59L626 8 M445 49L530 27 M456 40L580 0 M465 159L681 165 M250 2L276 22 M55 126L227 117',
    milk,
    1.6,
  )
  F(
    'M0 2L289 68L0 19 M28 201L342 139L56 211 M394 93L750 7L745 16 M412 132L749 213L716 189 M187 0L236 39L170 0',
    night ? '#eee5ff' : '#fffdf0',
  )
  // The distant district
  for (let i = 0; i < 56; i++) {
    let x = i * 15 - 20,
      y = 154 + rng() * 42 - Math.abs(x - 362) * 0.15,
      w = 9 + rng() * 26,
      k = i % 3 ? far : shade
    fill(x, y, w, 260 - y, k)
    fill(x + 3, y - 5, w * 0.5, 6, k)
    if (i % 4 === 1) fill(x + 7, y - 16, 1, 15, k)
    for (let j = 0; j < 15; j++) {
      fill(x + 2 + 5 * (j % 3), y + 3 + Math.floor(j / 3) * 6, 1.7, 3, j % 4 ? cloud : limb)
    }
  }
  // Roof corners, shafts and windows follow a shared vanishing point.
  function tower(
    x: number,
    y: number,
    w: number,
    h: number,
    p: number,
    face: string,
    side: string,
    edge: string,
    near = 0,
  ) {
    const ratio = near ? 1.18 : 0.8,
      dx = (((378 - x) * h) / 1090) * ratio,
      dir = x > 365 ? 1 : -1
    let l = w * 0.34,
      r = w * 0.66,
      sl = near ? 0.39 : 0.29
    function project(u: number, v: number): [number, number] {
      let z = (v / 1090) * ratio
      return [x + u * (1 - z) + (dx * v) / h, y + v + Math.abs(u) * sl * (1 - z)]
    }
    function path(pts: [number, number][]) {
      return (
        'M' +
        pts
          .map(([u, v]) =>
            project(u, v)
              .map((a) => a.toFixed(2))
              .join(' '),
          )
          .join('L') +
        'Z'
      )
    }
    function strip(u: number, v: number, w: number, h: number, cl: Paint, st: string | null = null, line = 1) {
      return P(
        path([
          [u, v],
          [u + w, v],
          [u + w, v + h],
          [u, v + h],
        ]),
        cl,
        st,
        line,
      )
    }
    for (let i = 0; i < 2; i++) {
      let us = (i ? r : -l) * dir,
        s = i ? side : face,
        n = Math.max(2, Math.round(Math.abs(us) / (near ? 18 : 7.5))),
        row = near ? 23 : 11
      strip(0, 0, us, h, s, edge, near ? 3 : 1.75)
      if (!i || p % 2) strip(0, 11, us, h - 11, speck)
      for (let j = 0; j < n; j++) {
        let u = (j * us) / n,
          du = us / n
        if (near) strip(u + du * 0.1, 6, du * 0.096, h - 6, edge)
        for (let v = 9; v < h; v += row) {
          let color = rng() > 0.73 ? hi : i ? shade : edge
          strip(u + du * 0.19, v, du * 0.65, row * 0.64, edge)
          strip(u + du * 0.29, v + 2, du * 0.48, row * 0.45, color)
          if (near && rng() > 0.45) {
            strip(u + du * 0.31, v + 2, du * 0.41, 1.45, cloud)
            strip(u + du * 0.35, v + 5, du * 0.39, 1, cloud)
          }
        }
      }
      if (near) {
        let z = 10 + p * 12
        strip(0, z + 32, us, 6, edge)
        strip(0, z + 33, us, 2, i ? lit : hi)
        strip(0, z + 108, us, 9, edge)
        strip(0, z + 108, us, 2, lit)
        F(
          path([
            [0, 12],
            [us, 16],
            [us, 58],
            [0, 108],
          ]),
          '#b3f4ff26',
        )
        for (let t = 0; t < 14; t++)
          L('M' + project(0, 69 + t * 3).join(' ') + 'L' + project(us * 0.21, 60 + t * 3).join(' '), edge, 0.8)
      }
      strip(0, 1, us, 6, edge)
      strip(0, 1, us, 2, i ? lit : hi)
      strip(0, 1, i ? 1 : -1, h - 1, i ? edge : hi)
    }
  }
  c = b
  for (let i = 0; i < 18; i++) {
    let x = 5 + i * 46,
      w = 42 + rng() * 36,
      y = 170 + 37 * rng() - Math.abs(x - 375) * 0.16
    tower(x, y, w, 170, i, i % 3 ? lit : hi, shade, key)
  }
  // A different landmark comes into view on each block
  let tx = [445, 408, 474, 430, 455][page % 5]!,
    ty = page % 2 ? 109 : 97
  if (page % 3 === 1) {
    for (let x of [tx - 66, tx + 72]) {
      P(`M${x} 252v-108h8v-12h12v12h9v108Z`, shade, ink, 2)
      L(`M${x + 3} 236v-81q10 -14 20 0v81`, hi, 4)
      L(`M${x + 4} 143h20`, lit, 3)
    }
    L(`M219 175Q295 239 ${tx - 52} 132q61 116 138 0q53 91 134 60`, key, 4)
    L(`M219 173Q295 237 ${tx - 52} 130q61 116 138 0q53 91 134 60`, hi, 1.3)
    for (let i = 1; i < 14; i++) {
      let x = tx - 52 + i * 10
      L(`M${x} 222V${132 + 56 * Math.sin((i / 14) * Math.PI)}`, key, 1.5)
    }
    L('M165 239L608 211', key, 12)
    L('M165 235L608 207', lit, 4)
    c.save()
    c.translate(258, 223)
    c.rotate(-0.063)
    for (let i = 0; i < 3; i++) {
      c.translate(2, 0)
      P('M0 0V-17Q0 -21 5 -21H61L70 -8V0Z', milk, ink, 2)
      fill(1, -8, 67, 4, red)
      for (let j = 0; j < 7; j++) {
        fill(4 + j * 9, -17, 7, 8, key)
        fill(5 + j * 9, -16, 4, 4, ice)
      }
      E(10, 1, 4, 4, ink)
      E(58, 1, 4, 4, ink)
      c.translate(70, 0)
    }
    c.restore()
  } else {
    L(`M${tx} ${ty - 46}v62`, key, 2)
    E(tx, ty - 46, 2.4, 2.4, red, key, 0.8)
    P(`M${tx - 10} ${ty + 14}l7 -38h6l8 38Z`, hi, key, 1.6)
    L(`M${tx} ${ty - 27}v38`, shade, 2.8)
    for (let i = 0; i < 3; i++) {
      tower(tx, ty + 19 * i, 24 + 18 * i, 154, i, hi, shade, key)
    }
    if (page % 3 === 2) {
      E(tx, ty + 59, 16, 16, milk, ink, 3)
      L(`M${tx} ${ty + 47}v12l7 5`, ink, 2.4)
    }
  }
  // Near printed faces, rooftops and a water tank
  c = f
  tower(29, 32, 162, 322, 2, red, shade, key, 1)
  tower(90, 169, 128, 183, 0, hi, blue, key, 1)
  tower(704, -47, 207, 408, 1, lit, dark, key, 1)
  tower(567, 143, 154, 212, 3, night ? '#7b51b4' : red, dark, key, 1)
  tower(675, 177, 175, 210, 1, night ? blue : '#2c86cd', dark, key, 1)
  const X = 602,
    Y = 65
  c.save()
  c.translate(X, Y)
  for (let x of [-20, 20]) L(`M${x} 47l${x * 0.3} 51M${x} 51L${-x} 93`, ink, 3)
  P('M-25 5L24 5L22 53L-21 53Z', night ? '#4a3986' : '#aa3246', ink, 2.5)
  F('M-20 7H-6L-7 52H-19Z', lit)
  F('M6 5L22 9V51H8Z', ink)
  for (let i = -23; i < 10; i += 4) L(`M${i} 9l1 44`, ink, 1)
  for (let i = 15; i < 50; i += 14) {
    L(`M-26 ${i}h50`, ink, 3)
    L(`M-23 ${i}h23`, hi, 1)
  }
  P('M-33 9L-3 -9L31 8L26 12L-30 12Z', shade, ink, 2.6)
  F('M-30 8L-4 -8L-15 7Z', ice)
  F('M-2 -8L28 7L4 5L12 8L-6 7Z')
  L('M-30 54h59M-31 56h59', ink, 2.8)
  L('M-26 53H5', hi, 1.7)
  L('M30 67V11M35 67V12M29 17H36M29 27H36M29 37H36M29 47H36M29 57H36', ink, 1.7)
  c.restore()
  // Flecks, birds and tapered rush marks around the outside of the panel
  for (let [x, y] of [
    [386, 28],
    [399, 39],
    [414, 27],
    [481, 108],
    [494, 101],
  ] as const) {
    F(`M${x} ${y}q4 -1 6 2q3 -6 9 -5q-6 1 -8 8q-3 -4 -7 -5Z`, ink)
  }
  for (let i = 0; i < 85; i++) {
    let x = rng() * 760,
      y = rng() * 280
    if (x > 130 && x < 620 && y > 35 && y < 214) continue
    let r = 0.03 + 0.22 * rng()
    F(
      `M${x} ${y}l${(330 - x) * r} ${(127 - y) * r}l${(x - 330) * r} ${(y - 127) * r + 1 + rng() * 1.75}Z`,
      i % 4 === 0 ? milk : ink,
    )
  }
  return [a.canvas, b.canvas, f.canvas]
}
