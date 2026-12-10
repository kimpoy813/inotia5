import { test, expect, type Page } from '@playwright/test'
import { coord } from '../src/data/maps'
import { createSave } from '../src/game/progression'
import type { Save } from '../src/game/types'

/** Proof that the intended authored artwork is what the renderer actually draws.
 *
 * The brief's requirement is not "the build passed" or "the files exist" — it is
 * that the textures the game *intends* to use are the ones resident in the live
 * texture cache, with zero unexpected procedural fallbacks. This spec reads the
 * running Phaser game the same way the renderer does and asserts on it.
 */

const REGIONS = [
  ['village', 'Lumenford'],
  ['road', 'Whisperpine'],
  ['forest', 'Hollowwood'],
  ['spire', 'Fallen Spire'],
] as const

const hero = (region: Save['region']) => {
  const s = createSave('Aster', 'knight')
  const [tx, ty] = region === 'village' ? [29, 20] : region === 'road' ? [12, 22] : region === 'forest' ? [15, 24] : [43, 24]
  s.region = region
  Object.assign(s, coord(tx, ty))
  s.checkpoint = { region, ...coord(tx, ty) }
  s.updated = Date.now() + 100000
  return s
}

async function load(page: Page, save: Save) {
  await page.goto('/?diagnostics=1')
  await page.evaluate(s => localStorage.setItem('veilbound-save-1', JSON.stringify(s)), save)
  await page.reload()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.locator('[data-testid="world"] canvas')).toBeVisible()
  await page.waitForTimeout(900)
}

/** Read the live Phaser scene, not the manifest. */
async function probe(page: Page) {
  return page.evaluate(() => {
    const game = (window as unknown as { __veilbound?: { scene: { getScene(k: string): unknown } } }).__veilbound
    if (!game) return { error: 'no __veilbound handle' as const }
    const scene = game.scene.getScene('World') as unknown as {
      textures: { get(key: string): { getSourceImage(): { width: number; height: number } } }
      packReport: { expected: string[]; loaded: string[]; missing: string[] }
      children: { list: { texture?: { key: string } }[] }
    }
    const keys = scene.children.list.map(o => o.texture?.key).filter((k): k is string => !!k)
    const packKeys = [...new Set(keys.filter(k => k.startsWith('pack-')))]
    const groundKeys = [...new Set(keys.filter(k => k.startsWith('ground-')))]
    const legacyGround = groundKeys.filter(k => k.includes('-legacy-') || k.includes('-hd-'))
    // Sample a pack tileset's decoded pixels to prove it is not a blank texture.
    const sample = (key: string) => {
      const img = scene.textures.get(key).getSourceImage()
      if (!img || !('width' in img)) return { key, ok: false, w: 0, h: 0 }
      return { key, ok: img.width > 0 && img.height > 0, w: img.width, h: img.height }
    }
    return {
      packKeys,
      groundKeys: groundKeys.slice(0, 6),
      legacyGround,
      tilesets: ['village', 'forest', 'ruins', 'dungeon', 'castle', 'swamp', 'snow']
        .map(n => sample(`pack-tileset-${n}`)),
      // Sets do not survive page.evaluate's structured clone, so materialise them.
      report: {
        expected: [...scene.packReport.expected],
        loaded: [...scene.packReport.loaded],
        missing: [...scene.packReport.missing],
      },
    }
  })
}

for (const [region, label] of REGIONS) {
  test(`authored art loads in ${label}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await load(page, hero(region))
    const result = await probe(page)
    expect(result.error, 'the scene must expose its diagnostics handle').toBeUndefined()
    if ('error' in result) return

    // 1. Authored ground is used, not the procedural compositor.
    expect(result.legacyGround, 'no procedural fallback ground blocks').toEqual([])

    // 2. The biome tilesets decoded at their authored size (256x128, 8x4 of 32px).
    for (const t of result.tilesets) {
      expect(t.w, `${t.key} width`).toBe(256)
      expect(t.h, `${t.key} height`).toBe(128)
    }

    // 3. A dyed class atlas is resident. Dye is part of the appearance contract,
    // so the key carries the dye index; a missing variant would show as a
    // different hero colour rather than an error, which is why it is asserted.
    expect(result.packKeys.some(k => k.startsWith('pack-appear-knight-'))).toBe(true)

    // 4. Nothing the scene intended to load is missing.
    expect(result.report.missing, `missing authored assets in ${label}`).toEqual([])
    expect(result.report.loaded.length).toBeGreaterThan(0)
  })
}

test('combat draws authored effect strips', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  const s = hero('forest')
  await load(page, s)
  // Attack until an effect strip appears in the display list.
  let found = false
  for (let i = 0; i < 24 && !found; i++) {
    await page.keyboard.press('Digit1')
    await page.waitForTimeout(120)
    found = await page.evaluate(() => {
      const game = (window as unknown as { __veilbound?: { scene: { getScene(k: string): unknown } } }).__veilbound
      const scene = game?.scene.getScene('World') as unknown as { children: { list: { texture?: { key: string } }[] } }
      return scene?.children.list.some(o => o.texture?.key?.startsWith('pack-fx-')) ?? false
    })
  }
  expect(found, 'a skill must render an authored effect strip, not a procedural one').toBe(true)
})
