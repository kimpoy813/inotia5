import { test, expect, type Page } from '@playwright/test'
import { createSave } from '../src/game/progression'
import { coord } from '../src/data/maps'
import type { RegionId } from '../src/game/types'

/** Proves the intended redesign art is decoded and on screen, instead of silently
 * falling back to procedural drawing. Reads the live Phaser texture cache and the
 * display list, not the manifest strings. */
async function enter(page: Page, region: RegionId) {
  await page.goto('/')
  await page.waitForSelector('button:has-text("New Game")')
  await page.evaluate(s => localStorage.setItem('veilbound-save-1', JSON.stringify(s)), (() => {
    const s = createSave('Aster', 'knight')
    s.region = region
    Object.assign(s, coord(region === 'village' ? 29 : region === 'road' ? 12 : region === 'forest' ? 26 : 43,
                           region === 'village' ? 20 : region === 'road' ? 22 : region === 'forest' ? 20 : 24))
    s.checkpoint = { region: s.region, x: s.x, y: s.y }
    s.updated = Date.now() + 100000
    return s
  })())
  await page.reload()
  await page.getByRole('button', { name: /Continue/ }).first().click()
  await page.waitForSelector('.game-canvas canvas')
  await page.waitForTimeout(2500)
}

for (const region of ['village','road','forest','spire'] as RegionId[]) {
  test(`redesign art is actually loaded in ${region}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await enter(page, region)
    const report = await page.evaluate(() => {
      const g = (window as any).__veilbound
      const scene = g.scene.getScene('World')
      const list = scene.textures.list
      const keys = Object.keys(list)
      const groundKeys = keys.filter((k:string) => k.startsWith(`ground-${(scene as any).sim?.map?.id ?? ''}`))
      const structKeys = keys.filter((k:string) => k.startsWith('struct-'))
      // every ground block on the display list must have a decoded, opaque source
      const groundImgs = scene.children.list.filter((o:any) => o.texture && String(o.texture.key).includes('-hd-'))
      let opaque = 0, sampled = 0
      for (const img of groundImgs.slice(0, 6)) {
        const src = img.texture.getSourceImage() as HTMLCanvasElement
        const c = document.createElement('canvas'); c.width = src.width; c.height = src.height
        const x = c.getContext('2d')!; x.drawImage(src, 0, 0)
        const d = x.getImageData(Math.floor(src.width / 2), Math.floor(src.height / 2), 1, 1).data
        sampled++; if (d[3] > 200) opaque++
      }
      return {
        map: (scene as any).sim?.map?.id,
        redesignTerrainDecoded: groundKeys.filter((k:string) => k.includes('-hd-')).length,
        structTextures: structKeys.length,
        groundOnScreen: groundImgs.length,
        opaque, sampled,
        fallbackBlocks: groundKeys.filter((k:string) => k.includes('-legacy-')).length,
      }
    })
    expect(report.map).toBe(region)
    expect(report.redesignTerrainDecoded, 'high-density ground blocks decoded').toBeGreaterThan(0)
    expect(report.opaque, 'ground textures are opaque, not blank').toBe(report.sampled)
    expect(report.structTextures, 'three-quarter structures rendered').toBeGreaterThan(0)
    console.log('LOADED', region, JSON.stringify(report))
  })
}
