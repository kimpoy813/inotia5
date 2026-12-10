/** Authored-terrain compositor.
 *
 * The world model is 16px cells (`TILE`) and collision is keyed to them. The
 * authored CC0 tilesets are 32px and, crucially, their corner-matched transition
 * tiles span exactly **2x2 world cells**. That is the whole design: one authored
 * tile answers the question "which of my four 16px quadrants differs from the
 * others", so a boundary crossing a 2x2 block diagonally gets the authored
 * diagonal art, and a straight run of boundary gets the authored straight art.
 * No invented blending, no smearing of one material's colour into another — which
 * is what an earlier version of this file did, and it muddied every path edge.
 *
 * Structure:
 *
 *  - `MATERIAL` is **region-aware**. `stone` is a warm courtyard flagstone in
 *    Lumenford, a cold flagstone in the Spire and rubble in Hollowwood. Mapping it
 *    globally turned the village plaza into dungeon brickwork.
 *  - Each 32px cell resolves to (sheet, majority material, minority material).
 *    When the two materials are that sheet's own base/secondary pair the authored
 *    corner index is used. When they are not (village grass against swamp water
 *    has no authored transect) the majority tile is used and a thin authored-pixel
 *    rim is drawn from the neighbour, which reads as a bank at 16px scale.
 *  - Composition is a pure function of world position: no per-frame noise, so the
 *    ground never shimmers, and no per-tile gradient, so no 16px grid appears.
 */

import type { Ground, MapDef } from '../data/maps'
import { TILE } from '../data/maps'

/** Authored tile is 32px: 8 columns, 4 rows. */
export const CELL = 32
const TILE_PX = 32
const COLS = 8
const BASE_VARIANTS = [0, 1, 2, 3]
const BASE_DECORATED = [4, 5, 6, 7]
const SECONDARY_VARIANTS = [24, 25, 26, 27]

type Sheet = 'village' | 'village-lit' | 'water' | 'forest' | 'ruins' | 'dungeon' | 'castle' | 'swamp' | 'snow'
type Material = { sheet: Sheet; kind: 'base' | 'secondary' }

/** Per-region overrides. A region names the surfaces its ground families actually
 *  look like *there*; unlisted families fall through to `GROUND_DEFAULT`. */
const REGION_MATERIAL: Record<string, Partial<Record<Ground, Material>>> = {
  village: {
    // The lit variant carries the same authored grass in its base row and a warmed,
    // value-lifted cobble in its secondary row, so the plaza reads as sunlit
    // courtyard stone rather than dungeon brickwork.
    grass: { sheet: 'village-lit', kind: 'base' },
    moss: { sheet: 'forest', kind: 'base' },
    stone: { sheet: 'village-lit', kind: 'secondary' },
    cobbles: { sheet: 'village', kind: 'secondary' }, // grey road cobble
    path: { sheet: 'forest', kind: 'secondary' },     // packed dirt lane
    water: { sheet: 'water', kind: 'secondary' },
    bridge: { sheet: 'village', kind: 'secondary' },
  },
  forest: {
    moss: { sheet: 'forest', kind: 'base' },
    grass: { sheet: 'forest', kind: 'base' },
    path: { sheet: 'forest', kind: 'secondary' },
    water: { sheet: 'water', kind: 'secondary' },
    stone: { sheet: 'ruins', kind: 'secondary' },
    bridge: { sheet: 'village', kind: 'secondary' },
  },
  spire: {
    // A ruined spire reads as ancient flagstone, not a dungeon corridor. The
    // dungeon set's tiled grout lattice is designed for walls; on a 60x40 field it
    // reads as repeated brickwork, so the floor is ruins flagstone and the void is
    // the dungeon's abyss.
    wall: { sheet: 'castle', kind: 'base' },
    slate: { sheet: 'castle', kind: 'secondary' },
    stone: { sheet: 'castle', kind: 'secondary' },
    marble: { sheet: 'castle', kind: 'secondary' },
    abyss: { sheet: 'dungeon', kind: 'secondary' },
    grate: { sheet: 'dungeon', kind: 'secondary' },
  },
  castle: {
    marble: { sheet: 'castle', kind: 'secondary' },
    cobbles: { sheet: 'castle', kind: 'secondary' },
    stone: { sheet: 'castle', kind: 'secondary' },
    wall: { sheet: 'castle', kind: 'secondary' },
    grass: { sheet: 'village', kind: 'base' },
    moss: { sheet: 'village', kind: 'base' },
    water: { sheet: 'water', kind: 'secondary' },
    grate: { sheet: 'dungeon', kind: 'secondary' },
  },
  dungeon: {
    wall: { sheet: 'ruins', kind: 'secondary' },
    slate: { sheet: 'ruins', kind: 'secondary' },
    stone: { sheet: 'ruins', kind: 'secondary' },
    marble: { sheet: 'castle', kind: 'secondary' },
    abyss: { sheet: 'dungeon', kind: 'secondary' },
    grate: { sheet: 'dungeon', kind: 'secondary' },
  },
  snow: {
    snow: { sheet: 'snow', kind: 'base' },
    path: { sheet: 'snow', kind: 'secondary' },
    abyss: { sheet: 'dungeon', kind: 'secondary' },
    stone: { sheet: 'ruins', kind: 'secondary' },
    wall: { sheet: 'castle', kind: 'secondary' },
  },
}

/** Family fallback when a region has no override. */
const GROUND_DEFAULT: Record<Ground, Material> = {
  grass: { sheet: 'village', kind: 'base' },
  moss: { sheet: 'forest', kind: 'base' },
  path: { sheet: 'village', kind: 'secondary' },
  stone: { sheet: 'ruins', kind: 'secondary' },
  cobbles: { sheet: 'village', kind: 'secondary' },
  water: { sheet: 'water', kind: 'secondary' },
  bridge: { sheet: 'village', kind: 'secondary' },
  wall: { sheet: 'ruins', kind: 'secondary' },
  slate: { sheet: 'ruins', kind: 'secondary' },
  snow: { sheet: 'snow', kind: 'base' },
  abyss: { sheet: 'dungeon', kind: 'secondary' },
  marble: { sheet: 'castle', kind: 'secondary' },
  grate: { sheet: 'dungeon', kind: 'secondary' },
}

/** Draw order: lower wins a tie, and walkable surfaces precede voids so a pond
 *  cuts into the lawn rather than the lawn cutting into the pond. */
const ORDER: Ground[] = ['bridge', 'path', 'cobbles', 'marble', 'stone', 'grate', 'slate', 'wall', 'snow', 'abyss', 'water', 'moss', 'grass']
const rank = (g: Ground) => { const i = ORDER.indexOf(g); return i < 0 ? 99 : i }

export type TerrainPaint = {
  sheets: Partial<Record<Sheet, CanvasImageSource>>
  biome: string
  at: (x: number, y: number) => Ground | undefined
  map: MapDef
}

/* Deterministic hashing; identical every frame and every reload. */
const hash = (x: number, y: number, seed: number) => {
  let h = Math.imul(x + 37, 0x27d4eb2d) ^ Math.imul(y + 91, 0x165667b1) ^ Math.imul(seed, 0x9e3779b1)
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13
  return (h >>> 0) / 4294967296
}

type Decoded = { canvas: HTMLCanvasElement }

function decode(sheet: CanvasImageSource, name: string): Decoded {
  const canvas = document.createElement('canvas')
  canvas.width = COLS * TILE_PX; canvas.height = 4 * TILE_PX
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(sheet, 0, 0, canvas.width, canvas.height)
  try {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let opaque = 0, n = 0
    for (let i = 3; i < data.length; i += 499) { n++; if (data[i] > 8) opaque++ }
    // A blank or truncated atlas is exactly the silent failure this pass exists to
    // stop, so say so loudly rather than drawing nothing.
    console.log('[terrain]', name, `${canvas.width}x${canvas.height}`, `opaque=${opaque}/${n}`)
    if (opaque < n * 0.85) console.warn('[terrain] incomplete atlas:', name)
  } catch { console.warn('[terrain] unreadable atlas:', name) }
  return { canvas }
}

export function createTerrainPainter(paint: TerrainPaint) {
  const { at, biome } = paint
  const sheets: Partial<Record<Sheet, Decoded>> = {}
  for (const [name, source] of Object.entries(paint.sheets)) {
    if (source) sheets[name as Sheet] = decode(source, name)
  }
  const fallback: Sheet = sheets.village ? 'village' : (Object.keys(sheets)[0] as Sheet)

  const material = (g: Ground): Material =>
    REGION_MATERIAL[biome]?.[g] ?? GROUND_DEFAULT[g] ?? { sheet: fallback, kind: 'base' }

  /** Do these two materials form one of the sheet's own base/secondary pairs? Only
   *  then does the pack ship an authored transect between them. */
  const paired = (a: Material, b: Material): boolean =>
    a.sheet === b.sheet && a.kind !== b.kind

  /** Which of a sheet's two roles the majority material occupies decides whether
   *  the authored mask bits mean "is secondary" or "is base". */
  const variantIndex = (cx: number, cy: number, kind: 'base' | 'secondary') => {
    const r = hash(cx, cy, kind === 'base' ? 91 : 17)
    const set = kind === 'base' ? (r < 0.2 ? BASE_DECORATED : BASE_VARIANTS) : SECONDARY_VARIANTS
    return set[Math.floor(hash(cx, cy, 7) * set.length)]
  }

  /** Resolve one 32px cell. Returns the authored tile index and the sheet. */
  function resolve(cx: number, cy: number) {
    const quad: (Ground | undefined)[] = [
      at(cx * 2, cy * 2), at(cx * 2 + 1, cy * 2),
      at(cx * 2, cy * 2 + 1), at(cx * 2 + 1, cy * 2 + 1),
    ]
    const counts = new Map<Ground, number>()
    for (const g of quad) if (g) counts.set(g, (counts.get(g) ?? 0) + 1)
    if (!counts.size) return undefined
    // Majority wins; ties break toward the walkable surface.
    let major: Ground = 'grass', best = -Infinity
    for (const [g, n] of counts) {
      const score = n * 100 - rank(g)
      if (score > best) { best = score; major = g }
    }
    const minor = [...counts.keys()].filter(g => g !== major).sort((a, b) => counts.get(b)! - counts.get(a)!)[0]
    const mm = material(major)
    const d = sheets[mm.sheet]
    if (!d) return undefined

    if (minor && paired(mm, material(minor))) {
      // Authored corner transect. Bit = 1 when the quadrant is the *other* role.
      const other: 'base' | 'secondary' = mm.kind === 'base' ? 'secondary' : 'base'
      const isOther = (g: Ground | undefined) => (g && material(g).kind === other ? 1 : 0)
      const bits = [isOther(quad[0]), isOther(quad[1]), isOther(quad[2]), isOther(quad[3])]
      const allOther = bits.every(b => b === 1)
      if (!allOther) {
        // Rows 1-2 hold the complete 16-arrangement set, index 0 = all-base and
        // 15 = all-secondary, so the literal bit value is the tile index.
        const idx = bits[0] * 8 + bits[1] * 4 + bits[2] * 2 + bits[3]
        return { sheet: mm.sheet, canvas: d.canvas, idx, kind: mm.kind, major, minor, authored: true as const }
      }
    }
    return { sheet: mm.sheet, canvas: d.canvas, idx: variantIndex(cx, cy, mm.kind), kind: mm.kind, major, minor, authored: false as const }
  }

  /** Where two materials share no authored transect, their boundary still needs to
   *  read as a change of surface. A 2px rim sampled from the neighbour's own tile
   *  (rather than its average colour) gives a bank or spill without any smear. */
  function rim(ctx: CanvasRenderingContext2D, cell: NonNullable<ReturnType<typeof resolve>>, cx: number, cy: number, dx: number, dy: number) {
    const { minor } = cell
    if (!minor || cell.authored) return
    const nm = material(minor)
    const nd = sheets[nm.sheet]
    if (!nd) return
    const nIdx = variantIndex(cx, cy, nm.kind)
    const ntx = (nIdx % COLS) * TILE_PX, nty = Math.floor(nIdx / COLS) * TILE_PX
    // Which quadrants are the minor material?
    const q = [
      at(cx * 2, cy * 2) === minor, at(cx * 2 + 1, cy * 2) === minor,
      at(cx * 2, cy * 2 + 1) === minor, at(cx * 2 + 1, cy * 2 + 1) === minor,
    ]
    const DEPTH = 4
    for (let i = 0; i < CELL; i++) {
      const wobble = (hash(cx * CELL + i, cy, 23) * 2.2) | 0
      const d = DEPTH - wobble
      if (q[0] === q[1]) { /* horizontal seam */
        if (q[0] !== q[2]) {
          const top = q[0]
          for (let k = 0; k < d; k++) {
            const sy = top ? k : TILE_PX - 1 - k
            ctx.drawImage(nd.canvas, ntx + i % TILE_PX, nty + sy, 1, 1, dx + i, dy + (top ? TILE - d + k : k), 1, 1)
          }
        }
      }
    }
  }

  /** Ambient contact under a void or a wall mass, which is what makes platforms in
   *  the Spire read as standing above something rather than floating. */
  function contact(ctx: CanvasRenderingContext2D, g: Ground, x: number, y: number, dx: number, dy: number) {
    if (g === 'abyss' || g === 'wall') return
    const up = at(x, y - 1)
    if (up !== 'abyss' && up !== 'wall') return
    const grad = ctx.createLinearGradient(dx, dy - 1, dx, dy + 8)
    grad.addColorStop(0, 'rgba(10,9,16,.4)')
    grad.addColorStop(1, 'rgba(10,9,16,0)')
    ctx.fillStyle = grad
    ctx.fillRect(dx, dy - 1, TILE, 9)
  }

  return {
    /** Compose authored cells covering world cells [x0,x0+cols) x [y0,y0+rows).
     *  Context is at 1:1 world pixels (renderFactor 2, cameraZoom 2). */
    paintBlock(ctx: CanvasRenderingContext2D, x0: number, y0: number, cols_: number, rows_: number) {
      ctx.imageSmoothingEnabled = false
      const cx0 = Math.floor(x0 / 2), cy0 = Math.floor(y0 / 2)
      const cx1 = Math.ceil((x0 + cols_) / 2), cy1 = Math.ceil((y0 + rows_) / 2)
      for (let cy = cy0; cy < cy1; cy++) {
        for (let cx = cx0; cx < cx1; cx++) {
          const cell = resolve(cx, cy)
          if (!cell) continue
          const dx = cx * CELL - x0 * TILE, dy = cy * CELL - y0 * TILE
          const sx = (cell.idx % COLS) * TILE_PX, sy = Math.floor(cell.idx / COLS) * TILE_PX
          ctx.drawImage(cell.canvas, sx, sy, CELL, CELL, dx, dy, CELL, CELL)
          rim(ctx, cell, cx, cy, dx, dy)
        }
      }
      for (let y = y0; y < y0 + rows_; y++) {
        for (let x = x0; x < x0 + cols_; x++) {
          const g = at(x, y)
          if (g) contact(ctx, g, x, y, (x - x0) * TILE, (y - y0) * TILE)
        }
      }
    },
    materialFor: (g: Ground) => material(g),
    resolve,
    map: paint.map,
  }
}

export type TerrainPainter = ReturnType<typeof createTerrainPainter>
export { BASE_VARIANTS, SECONDARY_VARIANTS, REGION_MATERIAL }
