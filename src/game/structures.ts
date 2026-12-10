import { TILE } from '../data/maps'
import { type Ink, poly } from './pixelInk'

/** Three-quarter-view architecture and vegetation.
 *
 * The shipped prop art is front-facing and flat, which is the main reason the world
 * reads as cardboard. These builders draw a real box: two visible wall planes, a roof
 * plane receding to the upper-right, an eaves overhang with its own shadow, a
 * foundation shadow and a light source fixed at upper-left. Nothing here touches
 * collision or placement — the renderer swaps the picture and keeps the footprint.
 *
 * All builders draw with the origin at the FOOT of the prop (origin .5, 1), so the
 * existing Y-depth sort keeps working. Native density is 2x: they are rendered into a
 * canvas twice the logical size and displayed at logical size. */

const blend = (a:[number,number,number], b:[number,number,number], t:number):[number,number,number] =>
  [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t]

const rgb = (c:[number,number,number]) => `rgb(${c.map(v=>Math.round(v)).join(',')})`
const shadeRgb = (c:[number,number,number], k:number) => rgb([c[0]*k, c[1]*k, c[2]*k])

export type Palette = {
  roof:[[number,number,number],[number,number,number]]
  wall:[[number,number,number],[number,number,number]]
  trim:[number,number,number]
  stone:[number,number,number]
}

export const VILLAGE_PALETTE:Palette = {
  roof:[[176,84,58],[126,54,40]],
  wall:[[226,206,166],[178,156,120]],
  trim:[92,64,44],
  stone:[122,122,116],
}
export const SLATE_PALETTE:Palette = {
  roof:[[104,116,132],[70,80,96]],
  wall:[[198,198,186],[154,156,148]],
  trim:[70,72,80],
  stone:[104,108,112],
}
export const SPIRE_PALETTE:Palette = {
  roof:[[104,96,132],[68,62,92]],
  wall:[[142,140,158],[104,102,124]],
  trim:[58,54,74],
  stone:[82,84,98],
}

/** Dithered fill: two tones mixed per pixel, so large planes read as metal/tile rather
 * than as flat vector colour. */
function dither(c:Ink, a:string, b:string, x:number, y:number, w:number, h:number, ratio = .5) {
  c.fillStyle = a; c.fillRect(x, y, w, h)
  c.fillStyle = b
  for (let j = 0; j < h; j++) for (let i = (j & 1); i < w; i += 2) if (((i * 7 + j * 13) % 10) / 10 < ratio) c.fillRect(x + i, y + j, 1, 1)
}

/** A 3/4 cottage: roof plane, two walls, eaves, door, lit windows, stone plinth. */
export function cottage3q(c:Ink, w:number, h:number, p:Palette, variant:number) {
  const px = (v:number) => Math.round(v)
  const groundY = h - 2
  const wallH = Math.round(h * .40)
  const depth = Math.round(w * .17)           // how far the side plane recedes
  const roofH = Math.round(h * .34)
  const left = Math.round(w * .06)
  const right = w - left - depth
  const wallTop = groundY - wallH
  const wallFront = p.wall[0], wallSide = p.wall[1]

  // --- foundation / contact shadow -------------------------------------------
  c.fillStyle = 'rgba(10,14,20,.32)'
  c.beginPath(); c.ellipse(w / 2, groundY, w * .50, 4, 0, 0, Math.PI * 2); c.fill()

  // --- side wall (recedes up-right) -------------------------------------------
  poly(c, rgb(blend(wallSide, [0,0,0], .30)), [
    right, wallTop, right + depth, wallTop - depth * .55,
    right + depth, groundY - depth * .55, right, groundY,
  ])
  // vertical shading falloff across the side plane
  for (let i = 0; i < depth; i++) {
    c.fillStyle = `rgba(12,16,24,${.30 - i / depth * .18})`
    c.fillRect(right + i, wallTop - i * .55, 1, wallH)
  }

  // --- front wall --------------------------------------------------------------
  dither(c, rgb(wallFront), rgb(blend(wallFront, [0,0,0], .07)), left, wallTop, right - left, wallH, .45)
  // timber frame
  c.fillStyle = rgb(p.trim)
  c.fillRect(left, wallTop, right - left, 2)
  c.fillRect(left, wallTop, 2, wallH)
  c.fillRect(right - 2, wallTop, 2, wallH)
  c.fillRect(left, groundY - 2, right - left, 2)
  for (const t of [.33, .67]) c.fillRect(Math.round(left + (right - left) * t), wallTop, 2, wallH)

  // --- windows with lit glass and shutters -------------------------------------
  const winY = wallTop + Math.round(wallH * .30), winH = Math.round(wallH * .40)
  for (const t of [.16, .62]) {
    const wx = Math.round(left + (right - left) * t), ww = Math.round((right - left) * .20)
    // frame
    c.fillStyle = rgb(p.trim); c.fillRect(wx - 2, winY - 2, ww + 4, winH + 4)
    // glass: warm interior light, brighter at the top-left (light comes from there)
    const glass:[number,number,number] = [236, 178, 96]
    for (let j = 0; j < winH; j++) for (let i = 0; i < ww; i++) {
      const t2 = 1 - (i / ww * .45 + j / winH * .55)
      c.fillStyle = rgb(blend([120, 78, 40], glass, t2))
      c.fillRect(wx + i, winY + j, 1, 1)
    }
    // mullions
    c.fillStyle = rgb(p.trim)
    c.fillRect(Math.round(wx + ww / 2), winY, 1, winH)
    c.fillRect(wx, Math.round(winY + winH / 2), ww, 1)
    // shutter to the right
    c.fillStyle = rgb(blend(p.trim, [0,0,0], .1))
    c.fillRect(wx + ww + 2, winY - 1, 3, winH + 2)
  }

  // --- door ---------------------------------------------------------------------
  const dw = Math.round((right - left) * .17), dx = Math.round(left + (right - left) * .45)
  c.fillStyle = rgb(blend(p.trim, [0,0,0], .18)); c.fillRect(dx - 2, wallTop + wallH * .38, dw + 4, wallH * .62 + 2)
  const doorTop = Math.round(wallTop + wallH * .40)
  c.fillStyle = rgb(blend(p.trim, [40,26,18], .5)); c.fillRect(dx, doorTop, dw, groundY - doorTop - 2)
  // arch
  c.fillStyle = rgb(blend(p.trim, [30,20,14], .6))
  for (let i = 0; i < dw; i++) {
    const t2 = i / (dw - 1)
    const lift = Math.round(Math.sin(t2 * Math.PI) * 4)
    c.fillRect(dx + i, doorTop - lift, 1, lift + 1)
  }
  // plank lines and a handle
  c.fillStyle = 'rgba(0,0,0,.28)'
  for (let j = doorTop + 4; j < groundY - 2; j += 4) c.fillRect(dx + 1, j, dw - 2, 1)
  c.fillStyle = '#d8b46a'; c.fillRect(dx + dw - 4, doorTop + Math.round((groundY - doorTop) * .45), 2, 2)
  // step
  c.fillStyle = rgb(p.stone); c.fillRect(dx - 3, groundY - 2, dw + 6, 3)
  c.fillStyle = shadeRgb(p.stone, .72); c.fillRect(dx - 3, groundY + 1, dw + 6, 1)

  // --- stone plinth -------------------------------------------------------------
  for (let x = left; x < right; x += 8) {
    c.fillStyle = shadeRgb(p.stone, .82 + ((x / 8) % 3) * .07)
    c.fillRect(x, groundY - 4, Math.min(8, right - x), 4)
    c.fillStyle = 'rgba(0,0,0,.20)'; c.fillRect(x, groundY - 1, Math.min(8, right - x), 1)
  }

  // --- roof: two planes, receding to the upper-right ----------------------------
  const eaveY = wallTop, ridgeY = wallTop - roofH
  const over = Math.round(w * .045)
  // front slope
  const roofFront = rgb(p.roof[0]), roofDark = rgb(p.roof[1])
  poly(c, roofFront, [
    left - over, eaveY + 2,
    right + depth + over * .4, eaveY - depth * .55 + 2,
    right + depth + over * .4, ridgeY - depth * .55,
    left - over, ridgeY,
  ])
  // tile courses: horizontal bands that follow the slope, dithered for texture
  const courses = 9
  for (let i = 0; i < courses; i++) {
    const t2 = i / courses, y0 = ridgeY + (eaveY - ridgeY) * t2
    const y1 = ridgeY + (eaveY - ridgeY) * (i + 1) / courses
    const x0 = left - over + (right + depth + over * .4 - left + over) * 0
    c.fillStyle = i % 2 ? roofDark : rgb(blend(p.roof[0], p.roof[1], .35))
    const y = Math.round(y0)
    const w2 = right - left + depth + over
    c.fillRect(left - over, y, w2, Math.max(1, Math.round(y1 - y0) - 1))
    // individual tile ticks
    c.fillStyle = `rgba(0,0,0,.18)`
    for (let x = Math.round(left - over) + (i % 2) * 3; x < left - over + w2; x += 6) c.fillRect(x, y, 1, Math.max(1, Math.round(y1 - y0) - 1))
    void x0
  }
  // ridge highlight and eave shadow
  c.fillStyle = shadeRgb(p.roof[0], 1.22); c.fillRect(left - over, ridgeY - 1, right - left + depth + over, 2)
  c.fillStyle = 'rgba(8,10,16,.42)'; c.fillRect(left - over, eaveY + 1, right - left + depth + over, 3)

  // --- chimney ------------------------------------------------------------------
  const cx2 = Math.round(left + (right - left) * .74), cd = 6
  c.fillStyle = rgb(p.stone); c.fillRect(cx2, ridgeY - 9, cd, 13)
  c.fillStyle = shadeRgb(p.stone, .7); c.fillRect(cx2 + cd - 2, ridgeY - 9, 2, 13)
  c.fillStyle = shadeRgb(p.stone, 1.15); c.fillRect(cx2 - 1, ridgeY - 10, cd + 2, 2)

  if (variant === 1) {
    // a lean-to shed on the side plane, so variants are not recolours
    c.fillStyle = rgb(p.trim)
    poly(c, rgb(p.trim), [right + depth - 2, wallTop + 6, right + depth + 10, wallTop + 2, right + depth + 10, groundY - 6, right + depth - 2, groundY])
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(right + depth - 2, wallTop + 6, 3, wallH)
  }
  void px
}

/** A broadleaf tree with a layered, irregular crown and a real trunk. */
export function broadleaf3q(c:Ink, w:number, h:number, variant:number) {
  const cx2 = w / 2, base = h - 2
  const lean = variant % 2 ? 1 : -1
  const trunkH = Math.round(h * .42)
  const dark = '#2e3a2a', mid = '#3f5236', light = '#587046', hi = '#6f8a52'

  // contact shadow
  c.fillStyle = 'rgba(10,14,20,.28)'
  c.beginPath(); c.ellipse(cx2, base, w * .34, 4, 0, 0, Math.PI * 2); c.fill()

  // trunk with bark striations and a root flare
  for (let i = 0; i < trunkH; i++) {
    const t = i / trunkH
    const sway = Math.round(t * t * 3 * lean)
    const halfW = Math.max(1, Math.round((1 - t * .55) * w * .055))
    c.fillStyle = i % 3 ? '#4a3a2c' : '#3d3024'
    c.fillRect(Math.round(cx2 - halfW + sway), base - i, halfW * 2, 1)
  }
  c.fillStyle = '#4a3a2c'
  c.fillRect(Math.round(cx2 - w * .07), base - 2, w * .04, 2)
  c.fillRect(Math.round(cx2 + w * .03), base - 2, w * .04, 2)

  // crown: overlapping lobes, darkest at the bottom-right (light from upper-left)
  const top = base - trunkH - Math.round(h * .10)
  const lobes = [
    [0, 0, .40, .30], [-.26, .06, .30, .24], [.26, .04, .30, .24],
    [-.12, -.18, .28, .22], [.14, -.16, .26, .20], [0, -.30, .22, .17],
  ]
  for (const [ox, oy, rx, ry] of lobes) {
    const lx = cx2 + ox * w, ly = top + h * .30 + oy * h
    for (let j = -Math.round(ry * h); j <= Math.round(ry * h); j++) {
      const span = Math.round(rx * w * Math.sqrt(Math.max(0, 1 - (j / (ry * h)) ** 2)))
      for (let i = -span; i <= span; i++) {
        // Directional form from the same upper-left light, plus leaf clumping.
        const u = i / (span || 1), v = j / (ry * h)
        const clump = Math.sin(i * .9 + j * .6 + variant) * .18 + Math.sin(i * 2.3 - j * 1.7) * .1
        const t = .62 - u * .34 - v * .40 + clump
        const tone = t > .56 ? hi : t > .34 ? light : t > .12 ? mid : dark
        // only the silhouette edge gets leaf gaps; the interior stays solid
        const edgeGap = (Math.abs(i) > span - 2 || Math.abs(j) > ry * h - 2) && ((i * 5 + j * 7 + variant) % 9 === 0)
        if (edgeGap) continue
        c.fillStyle = tone
        c.fillRect(Math.round(lx + i), Math.round(ly + j), 1, 1)
      }
    }
  }
  // rim light along the top-left arc of the crown
  c.fillStyle = 'rgba(178,206,132,.55)'
  for (let a = 0; a < 18; a++) {
    const ang = Math.PI * (1.02 + a / 18 * .5)
    const rx = w * .34, ry = h * .30
    c.fillRect(Math.round(cx2 + Math.cos(ang) * rx), Math.round(top + h * .30 + Math.sin(ang) * ry), 2, 1)
  }
}

/** A pine: a solid, layered cone with a jagged skirt and a visible trunk. */
export function pine3q(c:Ink, w:number, h:number, variant:number) {
  const cx2 = w / 2, base = h - 2
  c.fillStyle = 'rgba(10,14,20,.26)'
  c.beginPath(); c.ellipse(cx2, base, w * .30, 3, 0, 0, Math.PI * 2); c.fill()

  const trunkH = Math.round(h * .30)
  for (let i = 0; i < trunkH; i++) {
    c.fillStyle = i % 2 ? '#433527' : '#382c21'
    c.fillRect(Math.round(cx2 - 1.5), base - i, 3, 1)
  }

  // The canopy is one closed silhouette (a cone with a wavy edge), shaded by three
  // tones and split into overlapping bough bands. Filling the whole silhouette is what
  // makes it read as a tree instead of a stack of chevrons.
  const top = Math.round(h * .04)
  const bottom = base - trunkH + 4
  const halfAt = (y:number) => {
    const t = (y - top) / (bottom - top)               // 0 top .. 1 bottom
    const baseHalf = w * .50 * Math.pow(t, 1.06)
    // jagged skirt: low-frequency wave plus pixel grain
    const wave = Math.sin(t * 21 + variant * 2.1) * .09 + Math.sin(t * 47 - variant) * .04
    return Math.max(1, baseHalf * (1 + wave))
  }
  for (let y = top; y <= bottom; y++) {
    const half = Math.round(halfAt(y))
    for (let i = -half; i <= half; i++) {
      const u = half > 1 ? i / half : 0            // -1 left edge .. +1 right edge
      // FORM: light from upper-left. The left 40% of each row is the lit plane, the
      // centre is mid-tone, the right edge falls into shadow. This is what turns the
      // cone from a flat triangle into a volume.
      // CLUMPS: two frequencies of needle clumping break up the horizontal banding.
      const clump = Math.sin(y * .55 + u * 2.3 + variant * 1.7) * .5
        + Math.sin(y * 1.31 - u * 4.1) * .32
        + ((i * 7 + y * 11 + variant * 3) % 5) / 5 * .30
      const lit = 1 - (u * .5 + .5) * .75
      const score = lit * .75 + clump * .25
      let tone:string
      if (Math.abs(u) > .93) tone = '#1a2618'                       // silhouette shadow
      else if (score > .68) tone = '#5d8a45'                        // sunlit needles
      else if (score > .52) tone = '#4a7138'
      else if (score > .38) tone = '#37552a'
      else if (score > .24) tone = '#28401f'
      else tone = '#1f3319'
      if (Math.abs(u) > .93 && ((i * 5 + y * 3 + variant) % 7 === 0)) continue
      c.fillStyle = tone
      c.fillRect(Math.round(cx2 + i), y, 1, 1)
    }
  }
  // upper-left rim light along the cone edge
  c.fillStyle = 'rgba(150,186,116,.42)'
  for (let y = top + 2; y <= bottom - 4; y += 1) {
    const half = Math.round(halfAt(y))
    c.fillRect(Math.round(cx2 - half + 1), y, 1, 1)
  }
}

/** A rock outcrop: faceted planes, not an ellipse. */
export function rock3q(c:Ink, w:number, h:number, variant:number) {
  const base = h - 2, cx2 = w / 2
  c.fillStyle = 'rgba(10,14,20,.26)'
  c.beginPath(); c.ellipse(cx2, base, w * .36, 3, 0, 0, Math.PI * 2); c.fill()
  const grey:[number,number,number] = [124, 126, 128]
  const top:number = base - Math.round(h * .70)
  // three facets: lit top-left, mid front, shadowed right
  poly(c, rgb(blend(grey, [255,255,255], .18)), [cx2 - w * .30, base - 2, cx2 - w * .22, top + h * .10, cx2 + w * .02, top, cx2 + w * .16, base - 2])
  poly(c, rgb(grey), [cx2 - w * .34, base, cx2 - w * .20, top + h * .22, cx2 + w * .22, top + h * .16, cx2 + w * .30, base])
  poly(c, rgb(blend(grey, [0,0,0], .34)), [cx2 + w * .16, base - 1, cx2 + w * .22, top + h * .16, cx2 + w * .34, top + h * .26, cx2 + w * .38, base])
  // moss along the lit edge
  c.fillStyle = 'rgba(92,122,78,.55)'
  for (let i = 0; i < w * .3; i++) if ((i * 7 + variant) % 5 < 2) c.fillRect(Math.round(cx2 - w * .30 + i), Math.round(base - 2 - i * .08), 1, 2)
  void h
}

/** A wooden fence run: posts, two rails, and a shadow line. */
export function fence3q(c:Ink, w:number, h:number, variant:number) {
  const base = h - 1
  for (let x = 0; x < w; x += 9) {
    c.fillStyle = '#5a4632'; c.fillRect(x, base - 13, 2, 13)
    c.fillStyle = '#7d6647'; c.fillRect(x, base - 13, 1, 12)
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 2, base - 12, 1, 12)
  }
  for (const y of [base - 10, base - 5]) {
    c.fillStyle = '#6b5539'; c.fillRect(0, y, w, 2)
    c.fillStyle = '#8b7049'; c.fillRect(0, y, w, 1)
  }
  c.fillStyle = 'rgba(10,14,20,.25)'
  c.fillRect(0, base, w, 1)
  void variant
}

/** A stone/ice spire fragment for the Fallen Spire region. */
export function spire3q(c:Ink, w:number, h:number, variant:number) {
  const base = h - 1, cx2 = w / 2
  c.fillStyle = 'rgba(10,14,20,.30)'
  c.beginPath(); c.ellipse(cx2, base, w * .34, 4, 0, 0, Math.PI * 2); c.fill()
  const quartz:[number,number,number] = [138, 134, 172]
  const tall = base - Math.round(h * .86)
  poly(c, rgb(blend(quartz, [255,255,255], .26)), [cx2 - w * .04, tall, cx2 + w * .10, tall + h * .18, cx2 + w * .06, base - 2, cx2 - w * .14, base - 2])
  poly(c, rgb(quartz), [cx2 - w * .16, base - 2, cx2 - w * .04, tall + h * .12, cx2 + w * .14, tall + h * .26, cx2 + w * .24, base])
  poly(c, rgb(blend(quartz, [0,0,0], .40)), [cx2 + w * .24, base, cx2 + w * .14, tall + h * .26, cx2 + w * .30, tall + h * .34, cx2 + w * .39, base])
  // rune glow
  c.fillStyle = variant % 2 ? 'rgba(120,204,196,.55)' : 'rgba(184,150,214,.55)'
  for (let i = 0; i < 5; i++) c.fillRect(Math.round(cx2 - w * .05 + i * 2), Math.round(tall + h * .40 + i * 3), 1, 3)
  void TILE
}

export const STRUCTURE_KINDS = ['house','cottage','pine','oak','rock','fence','spire'] as const
export type StructureKind = typeof STRUCTURE_KINDS[number]
