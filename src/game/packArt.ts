/** Authored CC0 pack lookup.
 *
 * Two packs, both CC0 1.0, vendored under `public/art/pack/` with their licences
 * in `public/licenses/`:
 *
 *  - **psy88620/game-assets** — characters and creatures. 4-direction walk plus a
 *    separate combat pose set, 32x32, hand-refined from generated sheets.
 *  - **JaiGod/rpg-pixel-pack** — environments. 32px corner-matched tilesets,
 *    three-quarter buildings with collision metadata, biome props, animated water
 *    and 64x64 bosses.
 *
 * This module is the single place that maps an engine concept (a region, a prop
 * kind, an enemy id) onto authored art. When a mapping is missing the caller
 * falls back to the previous procedural path and the dev panel records it, so a
 * gap is visible rather than silent. */

import type { RegionId } from './types'

/** Region -> biome tileset. Every region in the game resolves here; the four
 *  milestone regions are the authored, reviewed ones. */
const REGION_BIOME: Record<RegionId, string> = {
  village: 'village-lit',
  road: 'forest',
  forest: 'forest',
  spire: 'dungeon',
  pass: 'snow',
  capital: 'castle',
  archive: 'dungeon',
  bellvault: 'dungeon',
  covenant: 'snow',
  training: 'dungeon',
  witness: 'dungeon',
  pilgrim: 'village',
  sanctuary: 'castle',
  annex: 'castle',
  'refugee-road': 'forest',
  'siege-citadel': 'castle',
  'crown-prison': 'dungeon',
  'memory-road': 'forest',
  'false-history': 'castle',
  'memory-reliquary': 'dungeon',
}

export const biomeFor = (region: string): string => REGION_BIOME[region as RegionId] ?? 'village'

export const BIOMES = ['village', 'village-lit', 'water', 'forest', 'ruins', 'dungeon', 'castle', 'swamp', 'snow'] as const
export type Biome = typeof BIOMES[number]

/** Everything the scene must load before it can draw a region. Keys are Phaser
 *  texture keys; values are URLs under `public/`. */
export function tilesetUrl(biome: string): string {
  return `/art/pack/tilesets/${BIOMES.includes(biome as Biome) ? biome : 'village'}.png`
}

/** Actors live in the atlases built by `tools/build-pack-atlas.py`, which
 *  already conform to the 60x54 / 9-frame contract in `assetRegistry`. */
export const actorUrl = (id: string) => `/art/pack/actors/${id}.png`

/** Dye variants, built by `tools/build-dye-variants.py`. Only the garment hue
 *  changes; outlines, metal, weapon and hair are the authored pixels. */
export const appearanceUrl = (classId: string, dye: number) =>
  `/art/pack/appearances/${classId}-${dye % 6}.png`

/** Structures: the engine keys a house by region palette. Each region gets a
 *  coherent set — timber cottages for the village, stone and thatch on the road,
 *  ruined stone in the forest, and dungeon masonry at the spire. */
const STRUCTURES: Record<string, string[]> = {
  village: ['house_small_cottage', 'house_small_thatch', 'shop_general', 'house_small_log'],
  forest: ['house_small_log', 'house_small_thatch', 'blacksmith_timber'],
  road: ['house_small_thatch', 'house_small_cottage', 'shop_potion'],
  spire: ['house_small_stone', 'blacksmith_dwarven'],
  castle: ['house_small_stone', 'shop_armory', 'blacksmith_dwarven'],
  ruins: ['house_small_stone'],
  swamp: ['house_small_log'],
  snow: ['house_small_stone', 'house_small_thatch'],
}
export function structureUrl(biome: string, variant: number): string | undefined {
  const set = STRUCTURES[biome] ?? STRUCTURES.village
  const id = set[variant % set.length]
  return id ? `/art/pack/structures/${id}.png` : undefined
}

/** Shared 3/4 props. Trees, rocks, ruins and light sources the pack supplies that
 *  the engine's flat prop kinds can adopt. */
/** Prop -> authored file, plus the display multiplier to apply to the texture's own
 *  size. The multiplier is only a taste adjustment; the source dimensions always
 *  come from the loaded texture, because hardcoding a footprint silently squashed
 *  a 32x64 crystal into a 24x24 diamond that then sat on top of the boss. */
export const PROP: Record<string, { file: string; scale: number; dir?: string }> = {
  pine: { file: 'tree_pine', scale: 1, dir: 'flora' },
  oak: { file: 'tree_oak', scale: 1, dir: 'flora' },
  bush: { file: 'village-bush', scale: 1, dir: 'props' },
  rock: { file: 'village-rock', scale: 1, dir: 'props' },
  fence: { file: 'village-fence', scale: 1, dir: 'props' },
  column: { file: 'ruins-pillar', scale: 1, dir: 'props' },
  arch: { file: 'ruins-pillar_b', scale: 1, dir: 'props' },
  crate: { file: 'village-barrel', scale: 1, dir: 'props' },
  crystal: { file: 'crystal_cluster', scale: .8, dir: 'flora' },
  well: { file: 'well', scale: 1.3, dir: 'flora' },
  lamp: { file: 'lamp_post', scale: 1, dir: 'flora' },
  brazier: { file: 'lamp_post', scale: .85, dir: 'flora' },
}

export const authoredProps = Object.keys(PROP)

export function propUrl(kind: string): string | undefined {
  const p = PROP[kind]
  return p ? `/art/pack/${p.dir ?? 'flora'}/${p.file}.png` : undefined
}

/** Authored structure sprite native size, so the scene can keep the same world
 *  footprint the previous art occupied while the drawn sprite is the pack's. */
export const STRUCTURE_SIZE: Record<string, [number, number]> = {
  house_small_cottage: [96, 96],
  house_small_thatch: [96, 96],
  house_small_stone: [96, 96],
  house_small_log: [96, 96],
  shop_general: [96, 96],
  shop_potion: [96, 96],
  shop_armory: [96, 96],
  shop_bakery: [96, 96],
  blacksmith_timber: [128, 96],
  blacksmith_dwarven: [128, 96],
  blacksmith_forge: [128, 96],
  blacksmith_frontier: [128, 96],
}

/** Named NPC -> authored atlas. A named character should never be a recoloured
 *  hero; where the pack has a fitting role its own sprite is used. */
export const NPC_ART: Record<string,string> = {
  corin: 'npc-merchant',
  mira: 'npc-elder',
  tarek: 'npc-captain',
  brannoc: 'npc-blacksmith',
  'seris-archive': 'npc-elder',
  'veyra-city': 'class-assassin',
  'lyra-shrine': 'class-priest',
}

/** Engine effect family -> authored strip. The pack's strips are 4 frames in a
 *  horizontal strip, which is what `effectStrip` below registers. Every engine
 *  effect id maps to a visually equivalent authored one, so no skill falls back to
 *  the procedural ellipse drawing. */
export const EFFECT_ART: Record<string,string> = {
  slash: 'slash', shadow: 'shadow_bolt', fire: 'fireball', holy: 'holy_arrow',
  poison: 'wind_blade', arrow: 'holy_arrow', shock: 'lightning_ball', heal: 'heal',
  shield: 'shockwave', impact: 'hit_spark', blood: 'hit_spark', ice: 'ice_shard',
  teleport: 'magic_orb', roots: 'wind_blade',
}
export const effectUrl = (strip: string) => `/art/pack/fx/${strip}.png`
export const EFFECT_STRIPS = [...new Set(Object.values(EFFECT_ART))]
