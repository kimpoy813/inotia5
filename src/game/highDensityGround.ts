import type { Ground, MapDef } from '../data/maps'
import type { Ink } from './pixelInk'

/** High-density ground compositor.
 *
 * The atlas sheets are 16px because collision is 16px, but a 16px cell cannot hold
 * believable grass, stone courses or water banks. Every ground pixel is therefore
 * resampled through a 4x4 ordered-dither Bayer matrix and then shaded with
 * world-space detail: soft material gradients, a directional upper-left light, blade
 * and pebble micro-texture, and real edge transitions (bank lips, turf overhang,
 * cobble spill) computed from the unchanged neighbour grid.
 *
 * Nothing here reads or writes collision. The caller substitutes these images for the
 * same 16px cells, so geometry, routes and reachability are untouched. */

const ORDER:number[][] = (() => {
  let m = [[0, 2], [3, 1]]
  for (let step = 0; step < 2; step++) {
    const n = m.length, out:number[][] = Array.from({length:n*2},()=>Array(n*2).fill(0))
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = m[y][x] * 4
      out[y][x] = v; out[y][x+n] = v+2; out[y+n][x] = v+3; out[y+n][x+n] = v+1
    }
    m = out
  }
  return m.map(row => row.map(v => (v + .5) / (m.length * m.length)))
})()
const bayer = (x:number, y:number) => ORDER[y & 3][x & 3]

/** Deterministic per-tile noise. Stable across frames and reloads. */
const hash = (x:number, y:number, seed:number) => {
  let h = Math.imul(x + 37, 0x27d4eb2d) ^ Math.imul(y + 91, 0x165667b1) ^ Math.imul(seed, 0x9e3779b1)
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13
  return (h >>> 0) / 4294967296
}

type Sample = { r:number; g:number; b:number; a:number }

export type GroundPaint = {
  map:MapDef
  /** The region's 16px atlas, already decoded. */
  sheet:CanvasImageSource
  /** Ground row order in the atlas. */
  rows:readonly string[]
  /** Neighbour lookup on the authoritative tile grid. */
  at:(x:number, y:number) => Ground | undefined
}

/** Read the atlas once into flat RGBA so the resampler never pays per-pixel drawImage. */
function decodeAtlas(sheet:CanvasImageSource, rows:readonly string[]) {
  const w = 16 * 5, h = 16 * rows.length
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingEnabled = false
  g.drawImage(sheet, 0, 0, w, h)
  const data = g.getImageData(0, 0, w, h).data
  let alpha = 0
  for (let i = 3; i < data.length; i += 4096) alpha += data[i]
  console.log('[ground] atlas', sheet instanceof HTMLImageElement ? sheet.src : sheet.constructor.name, w, h, 'complete=', (sheet as HTMLImageElement).complete, 'alphaSample=', alpha)
  return { data, w, h }
}

/** Tiles per composited block image. One image per block keeps the display list small
 * while still letting each 16px cell be painted at native density. */
export const GROUND_BLOCK = 8

export function createGroundPainter(paint:GroundPaint) {
  const atlas = decodeAtlas(paint.sheet, paint.rows)
  const row = (g:Ground) => paint.rows.indexOf(g)
  // Mean colour of each material row, so a boundary can bleed the neighbour's actual
  // pigment instead of a guessed constant.
  const mean = new Map<Ground,[number,number,number]>()
  for (const g of paint.rows) {
    const r = row(g as Ground); if (r < 0) continue
    let cr = 0, cg = 0, cb = 0, count = 0
    for (let v = 0; v < 5; v++) for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) {
      const o = ((r * 16 + y) * atlas.w + v * 16 + x) * 4
      if (atlas.data[o + 3] < 128) continue
      cr += atlas.data[o]; cg += atlas.data[o+1]; cb += atlas.data[o+2]; count++
    }
    if (count) mean.set(g as Ground, [cr / count, cg / count, cb / count])
  }

  /** Bilinear sample of the atlas variants at a sub-tile position. */
  const sample = (rowIndex:number, variant:number, u:number, v:number, out:Sample) => {
    const x = variant * 16 + u * 16 - .5, y = rowIndex * 16 + v * 16 - .5
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
    const base = atlas.w
    let r = 0, g = 0, b = 0, a = 0, total = 0
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const sx = Math.max(0, Math.min(base - 1, x0 + i)), sy = Math.max(0, Math.min(atlas.h - 1, y0 + j))
      const weight = (i ? fx : 1 - fx) * (j ? fy : 1 - fy)
      const o = (sy * base + sx) * 4
      r += atlas.data[o] * weight; g += atlas.data[o+1] * weight; b += atlas.data[o+2] * weight; a += atlas.data[o+3] * weight
      total += weight
    }
    out.r = r / total; out.g = g / total; out.b = b / total; out.a = a / total
    return out
  }

  /** Tile-level tint from two low-frequency waves; this is what removes the checkerboard. */
  const macro = (x:number, y:number) => (Math.sin(x * .13 + y * .07) + Math.cos(x * .06 - y * .11) + Math.sin((x + y) * .045)) / 3

  return function paintTile(ctx:Ink, tx:number, ty:number, ox:number, oy:number, density = 2) {
    const ground = paint.map.tiles[ty * paint.map.w + tx]
    const rowIndex = row(ground)
    if (rowIndex < 0) return false
    const n = 16 * density
    const here = paint.at(tx, ty)
    const isWater = here === 'water'
    const isLiquid = isWater || here === 'abyss'
    const isFloor = here === 'path' || here === 'stone' || here === 'slate' || here === 'cobbles' || here === 'marble' || here === 'grate'
    const isTurf = here === 'grass' || here === 'moss' || here === 'snow'

    // Material separation. The atlas rows are close in value, so the painter pushes
    // each family toward its own hue and contrast: cool green turf, warm bare earth,
    // blue-green water, neutral stone. Without this the whole map reads as one mud.
    const MATERIAL:Partial<Record<Ground,[number,number,number,number]>> = {
      grass:[.94,1.08,.90,1.02], moss:[.88,1.04,.92,.98], snow:[1.04,1.03,1.07,1.0],
      path:[1.10,1.0,.86,1.0], stone:[1.0,1.01,1.05,1.0], cobbles:[1.0,1.02,1.06,1.0],
      slate:[.98,1.0,1.12,1.0], marble:[1.06,1.07,1.1,1.0], water:[.72,.98,1.22,1.0],
      grate:[.9,.98,1.1,1.0], bridge:[1.18,1.0,.78,1.0],
    }
    const mat = (here && MATERIAL[here]) ?? [1,1,1,1]
    const variants = [0,1,2,3,4].map(v => hash(tx * 5 + v, ty * 7, paint.map.seed))
    // Two variants blended by position breaks the repeated-cell look without more art.
    const vA = variants.reduce((best, h, i) => h > variants[best] ? i : best, 0)
    const vB = (vA + 1 + Math.floor(hash(tx, ty, paint.map.seed + 11) * 4)) % 5
    const mix = hash(tx, ty, paint.map.seed + 23)

    const s:Sample = { r:0, g:0, b:0, a:0 }
    const px = new Uint8ClampedArray(n * n * 4)

    // --- 1. resample the atlas with a soft material gradient -------------------
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n
      const pick = hash(tx * 97 + x, ty * 89 + y, 7) < mix ? vA : vB
      sample(rowIndex, pick, u, v, s)

      // Shading is a function of WORLD position only. Any term that repeats per tile
      // draws a visible 16px grid over the whole map, so every wave and every dither
      // sample is indexed in world space.
      const wx = tx + u, wy = ty + v
      const light = 1 + (wx * .0035 - wy * .0028) * .9
      const patch = 1 + macro(wx, wy) * .075
      let k = light * patch
      const grain = (bayer(Math.floor(wx * density), Math.floor(wy * density)) - .5) * .05
      k += grain
      if (isFloor) {
        // stone floors get a cool shadow in the joints and a warm top plane
        k += Math.sin(wx * .8) * Math.cos(wy * .62) * .022
      }
      const o = (y * n + x) * 4
      px[o] = s.r * k * mat[0]; px[o+1] = s.g * k * mat[1]; px[o+2] = s.b * k * mat[2]; px[o+3] = s.a * mat[3]
    }

    // --- 2. material detail ----------------------------------------------------
    if (isTurf) turfDetail(px, n, tx, ty, here!, paint, density)
    else if (here === 'path') pathDetail(px, n, tx, ty, paint, density)
    else if (here === 'water') waterDetail(px, n, tx, ty, paint, density)
    else if (here === 'marble' || here === 'stone') polishDetail(px, n, tx, ty, paint, density)

    // --- 3. edge transitions, computed from the unchanged neighbours -----------
    const edges = { north: paint.at(tx, ty-1), south: paint.at(tx, ty+1), west: paint.at(tx-1, ty), east: paint.at(tx+1, ty) }
    if (isFloor) floorEdges(px, n, tx, ty, edges, paint, density)
    if (isTurf) turfEdges(px, n, tx, ty, edges, paint, density)
    if (isWater) bankEdges(px, n, tx, ty, edges, paint, density)
    if (!isLiquid && here !== 'wall') wallShadow(px, n, tx, ty, edges, paint, density)
    organicEdges(px, n, tx, ty, here!, edges, mean, paint, density)

    const image = new ImageData(new Uint8ClampedArray(px), n, n)
    // Draw at logical 16px size; the canvas itself is scaled by the caller, so the
    // extra density is a texture, not a zoom (world geometry stays exactly 16px).
    ctx.putImageData(image, ox, oy)
    return true
  }
}

type EdgeSet = { north?:Ground; south?:Ground; west?:Ground; east?:Ground }

const wet = (g:Ground|undefined) => g === 'water'
const floorish = (g:Ground|undefined) => g === 'path' || g === 'stone' || g === 'slate' || g === 'cobbles' || g === 'marble' || g === 'grate' || g === 'bridge'
const turfish = (g:Ground|undefined) => g === 'grass' || g === 'moss' || g === 'snow'
const solidish = (g:Ground|undefined) => g === 'wall' || g === 'abyss'

function put(px:Uint8ClampedArray, n:number, x:number, y:number, r:number, g:number, b:number, a = 1) {
  if (x < 0 || y < 0 || x >= n || y >= n) return
  const o = (y * n + x) * 4
  const k = 1 - a
  px[o] = px[o] * k + r * a; px[o+1] = px[o+1] * k + g * a; px[o+2] = px[o+2] * k + b * a; px[o+3] = 255
}

/** Grass: clumped blades, dark roots, occasional flowers and wind streaks. */
function turfDetail(px:Uint8ClampedArray, n:number, tx:number, ty:number, ground:Ground, paint:GroundPaint, d:number) {
  // tx/ty are world tile coords; all sampling below is seeded from them.
  const seed = paint.map.seed
  const forest = paint.map.id === 'forest'
  const cold = ground === 'snow'
  const blades = Math.round(n * n * .022 * d)
  for (let i = 0; i < blades; i++) {
    const x = Math.floor(hash(tx * 131 + i, ty * 17, seed) * n)
    const y = Math.floor(hash(tx * 19, ty * 137 + i, seed + 3) * n)
    const h = 1 + Math.floor(hash(i, tx + ty, seed + 5) * (d * 1.6))
    const lean = hash(i, ty, seed + 9) < .5 ? -1 : 1
    const bright = hash(i, tx, seed + 13)
    const r = cold ? 205 : forest ? 58 + bright * 26 : 76 + bright * 40
    const g = cold ? 216 : forest ? 104 + bright * 40 : 122 + bright * 50
    const b = cold ? 226 : forest ? 72 + bright * 22 : 74 + bright * 26
    for (let k = 0; k < h; k++) put(px, n, x + (k > h * .55 ? lean : 0), y - k, r, g, b, .42 - k * .05)
  }
  // soil/rock breaks in the turf: reads as ground, not a carpet
  const stones = Math.round(n * .16 * d)
  for (let i = 0; i < stones; i++) {
    const x = Math.floor(hash(tx * 71 + i, ty * 23, seed + 2) * n)
    const y = Math.floor(hash(tx * 13, ty * 89 + i, seed + 4) * n)
    put(px, n, x, y, 96, 92, 74, .16); put(px, n, x + 1, y, 118, 112, 92, .10)
  }
  if (!cold && hash(tx, ty, seed + 77) > .90) {
    const x = 2 + Math.floor(hash(tx, ty, seed + 3) * (n - 5)), y = 2 + Math.floor(hash(tx, ty, seed + 8) * (n - 5))
    const petal = forest ? [186, 150, 198] : [226, 186, 104]
    put(px, n, x - 1, y, ...petal as [number,number,number], .78); put(px, n, x + 1, y, ...petal as [number,number,number], .78)
    put(px, n, x, y - 1, ...petal as [number,number,number], .86); put(px, n, x, y + 1, ...petal as [number,number,number], .70)
    put(px, n, x, y, 244, 236, 196, .95)
  }
}

/** Dirt path: trodden ruts, embedded pebbles, sparse grass encroaching. */
function pathDetail(px:Uint8ClampedArray, n:number, tx:number, ty:number, paint:GroundPaint, d:number) {
  const seed = paint.map.seed
  const pebbles = Math.round(n * n * .006 * d)
  for (let i = 0; i < pebbles; i++) {
    const x = Math.floor(hash(tx * 53 + i, ty * 31, seed) * n)
    const y = Math.floor(hash(tx * 29, ty * 61 + i, seed + 6) * n)
    const tone = hash(i, tx + ty, seed + 12)
    put(px, n, x, y, 128 + tone * 40, 120 + tone * 36, 104 + tone * 30, .45)
    put(px, n, x, y + 1, 82, 76, 66, .30)
  }
  // warm earth tone over the whole cell keeps the road distinct from grass at a glance
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4
    px[o] = px[o] * .9 + 168 * .10; px[o+1] = px[o+1] * .92 + 140 * .08; px[o+2] = px[o+2] * .94 + 104 * .06
  }
  const grit = Math.round(n * n * .02 * d)
  for (let i = 0; i < grit; i++) {
    const x = Math.floor(hash(tx * 7 + i, ty * 3, seed + 1) * n)
    const y = Math.floor(hash(tx * 5, ty * 11 + i, seed + 7) * n)
    put(px, n, x, y, 176, 164, 138, .13)
  }
}

/** Water: depth gradient, drifting crests and a foam line toward the banks. */
function waterDetail(px:Uint8ClampedArray, n:number, tx:number, ty:number, paint:GroundPaint, d:number) {
  const seed = paint.map.seed
  const deep = 26 + Math.sin(tx * .2 + ty * .31, ) * 8
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4
    const depth = Math.abs(Math.sin((x / n) * 3.1 + (y / n) * 2.4 + tx * .3 + ty * .2))
    px[o] = px[o] * .74 + (20 + depth * 22) * .26
    px[o+1] = px[o+1] * .76 + (48 + depth * 40) * .24
    px[o+2] = px[o+2] * .74 + (62 + depth * 46) * .26
  }
  const crests = Math.round(n * .55 * d)
  for (let i = 0; i < crests; i++) {
    const x = Math.floor(hash(tx * 41 + i, ty * 7, seed) * n)
    const y = Math.floor(hash(tx * 3, ty * 47 + i, seed + 2) * n)
    const len = 1 + Math.floor(hash(i, tx, seed + 5) * (d * 2))
    for (let k = 0; k < len; k++) put(px, n, x + k, y, 150 + deep, 186 + deep * .6, 190, .18)
  }
}

/** Marble and stone floors: veining instead of flat fill. */
function polishDetail(px:Uint8ClampedArray, n:number, tx:number, ty:number, paint:GroundPaint, d:number) {
  const seed = paint.map.seed
  const veins = Math.round(n * .5 * d)
  for (let i = 0; i < veins; i++) {
    let x = Math.floor(hash(tx * 37 + i, ty * 11, seed) * n)
    const y = Math.floor(hash(tx * 17, ty * 43 + i, seed + 4) * n)
    const len = 2 + Math.floor(hash(i, ty, seed + 8) * (d * 3))
    for (let k = 0; k < len; k++) {
      put(px, n, x, y + (k > len * .6 ? 1 : 0), 214, 210, 196, .10)
      x += hash(i + k, tx, seed) > .5 ? 1 : -1
    }
  }
}

/** Turf spilling over the lip of a path/stone edge.
 *
 * Two octaves of world-space noise drive the depth, and the contact line is dithered
 * across the full n-pixel span, so the boundary between grass and stone is ragged at
 * the pixel level instead of a straight 16px rule. */
function floorEdges(px:Uint8ClampedArray, n:number, tx:number, ty:number, e:EdgeSet, paint:GroundPaint, d:number) {
  const seed = paint.map.seed
  const sides:[keyof EdgeSet, number, number, boolean][] = [
    ['north', 0, 1, false], ['south', 0, -1, false], ['west', 1, 0, true], ['east', -1, 0, true],
  ]
  const deep = 8 * d / 2
  for (const [side, ax, ay, horizontal] of sides) {
    if (!turfish(e[side])) continue
    for (let t = 0; t < n; t++) {
      const t01 = t / n
      const octave = Math.sin(t01 * 11.3 + tx * .41 + ty * .23) * .5
        + Math.sin(t01 * 27.7 + tx * .13 - ty * .31) * .3
        + hash(tx * 7 + t, ty * 13, seed + 37) * .6
      const depth = deep * (.28 + octave * .72)
      for (let k = 0; k < depth; k++) {
        const near = 1 - k / Math.max(1, depth)
        // turf overhang: green at the lip, darker roots a pixel in
        const root = k > depth * .62
        const c:[number,number,number] = root ? [46, 68, 44] : [88, 126, 76]
        const a = (root ? .14 : .30) * near
        if (horizontal) { const x = ax > 0 ? k : n - 1 - k; put(px, n, x, t, c[0], c[1], c[2], a) }
        else { const y = ay > 0 ? k : n - 1 - k; put(px, n, t, y, c[0], c[1], c[2], a) }
      }
    }
  }
}

/** Darker rooted edge where turf meets water, stone or void. */
function turfEdges(px:Uint8ClampedArray, n:number, tx:number, ty:number, e:EdgeSet, paint:GroundPaint, d:number) {
  const seed = paint.map.seed
  const checks:[keyof EdgeSet, number, number][] = [['north', 0, 1], ['south', 0, -1], ['west', 1, 0], ['east', -1, 0]]
  for (const [side, ax, ay] of checks) {
    const g = e[side]
    if (!solidish(g) && !wet(g) && !floorish(g)) continue
    const depth = (wet(g) ? 3 : 2) * d / 2
    for (let t = 0; t < n; t++) for (let k = 0; k < depth; k++) {
      const wob = hash(tx + t, ty + k, seed + 41) * .5
      if (ax) { const x = ax > 0 ? k : n - 1 - k; put(px, n, x, t, 34, 44, 40, .26 - k * .07 + wob * .08) }
      else { const y = ay > 0 ? k : n - 1 - k; put(px, n, t, y, 34, 44, 40, .26 - k * .07 + wob * .08) }
    }
  }
}

/** A wet lip and pale foam where water meets solid ground. */
function bankEdges(px:Uint8ClampedArray, n:number, tx:number, ty:number, e:EdgeSet, paint:GroundPaint, d:number) {
  const seed = paint.map.seed
  const checks:[keyof EdgeSet, number, number][] = [['north', 0, 1], ['south', 0, -1], ['west', 1, 0], ['east', -1, 0]]
  for (const [side, ax, ay] of checks) {
    const g = e[side]
    if (g === 'water' || g === undefined) continue
    if (solidish(g) && g === 'wall') continue
    const depth = 2.4 * d / 2
    for (let t = 0; t < n; t++) {
      const wob = Math.sin(t * .7 + tx + ty) * .7 + hash(tx + t, ty, seed + 53) * .6
      for (let k = 0; k < depth; k++) {
        const near = 1 - k / depth
        const foam = hash(tx + t, ty + k, seed + 59) > .55
        const c: [number,number,number] = foam ? [206, 226, 224] : [40, 66, 74]
        const a = foam ? .22 * near * wob : .34 * near
        if (ax) { const x = ax > 0 ? k : n - 1 - k; put(px, n, x, t, c[0], c[1], c[2], a) }
        else { const y = ay > 0 ? k : n - 1 - k; put(px, n, t, y, c[0], c[1], c[2], a) }
      }
    }
  }
}

/** Ragged boundary for EVERY material change, not just grass/road.
 *
 * The tile grid is rectangular; natural ground is not. Each side where the neighbour
 * differs gets a noise-driven intrusion of that neighbour's mean pigment, dithered at
 * the pixel level, so two floors or two turfs never meet along a straight 16px rule. */
function organicEdges(
  px:Uint8ClampedArray, n:number, tx:number, ty:number, here:Ground, e:EdgeSet,
  mean:Map<Ground,[number,number,number]>, paint:GroundPaint, d:number,
) {
  const seed = paint.map.seed
  const sides:[keyof EdgeSet, number, number, boolean][] = [
    ['north', 0, 1, false], ['south', 0, -1, false], ['west', 1, 0, true], ['east', -1, 0, true],
  ]
  for (const [side, ax, ay, horizontal] of sides) {
    const near = e[side]
    if (!near || near === here) continue
    if (near === 'wall' || here === 'wall') continue          // walls get real geometry
    const tint = mean.get(near); if (!tint) continue
    const wet = near === 'water' || here === 'water'
    const vertical = !horizontal
    const deep = (wet ? 9 : 8) * d / 2
    for (let t = 0; t < n; t++) {
      const t01 = t / n
      // Low-frequency wander plus pixel grain: the contact line should meander over
      // several world pixels, not buzz against a straight rule.
      const noise = Math.sin(t01 * 4.1 + tx * .53 + (vertical ? ty : tx) * .31) * .55
        + Math.sin(t01 * 8.7 - ty * .23 + tx * .11) * .30
        + hash(tx * 11 + t, ty * 17, seed + 43) * .34
      const depth = deep * (.22 + noise * .78)
      for (let k = 0; k < depth; k++) {
        const nearEdge = 1 - k / Math.max(1, depth)
        // fade the neighbour pigment in, and let a few of its pixels jump one deeper
        const a = (wet ? .38 : .30) * nearEdge * (.55 + hash(t * 3 + k, tx + ty, seed + 47) * .75)
        if (horizontal) { const x = ax > 0 ? k : n - 1 - k; put(px, n, x, t, tint[0], tint[1], tint[2], a) }
        else { const y = ay > 0 ? k : n - 1 - k; put(px, n, t, y, tint[0], tint[1], tint[2], a) }
      }
    }
  }
}

/** The 2–3px ambient occlusion every surface gets beneath a wall or cliff face. */
function wallShadow(px:Uint8ClampedArray, n:number, tx:number, ty:number, e:EdgeSet, paint:GroundPaint, d:number) {
  if (e.north !== 'wall') return
  const seed = paint.map.seed
  for (let t = 0; t < n; t++) for (let k = 0; k < 3 * d / 2; k++) {
    const wob = hash(tx + t, ty, seed + 61) * .6
    put(px, n, t, k, 18, 16, 26, (.30 - k * .08) * (0.7 + wob))
  }
}
