import { test, expect, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { MAPS, coord } from '../src/data/maps'
import { createSave } from '../src/game/progression'
import type { Save } from '../src/game/types'

/** Vertical-slice evidence rig. Captures the four milestone regions at identical
 * camera scale, the same class and the same viewport so before/after pairs are
 * comparable pixel for pixel. */
const dir = process.env.SLICE_DIR ?? 'docs/review/visual-pass'
async function shot(page: Page, name: string) {
  await mkdir(resolve(dir), { recursive: true })
  await page.screenshot({ path: resolve(dir, `${name}.png`), animations: 'disabled' })
}
async function load(page: Page, save: Save) {
  save.updated = Date.now() + 100000
  await page.goto('/')
  await page.evaluate(s => localStorage.setItem('veilbound-save-1', JSON.stringify(s)), save)
  await page.reload()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.locator('[data-testid="world"] canvas')).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => null))
  await page.waitForTimeout(500)
}
const hero = (region:keyof typeof MAPS) => {
  const s = createSave('Aster', 'knight')
  const [tx, ty] = region === 'village' ? [29, 20] : region === 'road' ? [12, 22] : region === 'forest' ? [15, 24] : region === 'spire' ? [43, 24] : [27, 30]
  s.region = region as Save['region']
  Object.assign(s, coord(tx, ty))
  s.checkpoint = { region: s.region, ...coord(tx, ty) }
  s.updated = Date.now() + 100000
  return s
}
const base = process.env.SLICE_TAG ?? 'before'

for (const [region, label] of [['village', 'lumenford'], ['road', 'whisperpine'], ['forest', 'hollowwood'], ['spire', 'fallen-spire']] as const) {
  test(`slice: ${label}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await load(page, hero(region))
    await shot(page, `${base}-1280-${label}`)
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(400)
    await shot(page, `${base}-844-${label}`)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(400)
    await shot(page, `${base}-390-${label}`)
  })
}

test('slice: warden arena', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  const s = createSave('Aster', 'knight')
  s.region = 'forest'
  Object.assign(s, coord(26, 12))
  s.checkpoint = { region: 'forest', ...coord(26, 12) }
  await load(page, s)
  await shot(page, `${base}-1280-warden-approach`)
})
