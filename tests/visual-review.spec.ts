import { test, expect, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { MAPS, VILLAGE_START, coord } from '../src/data/maps'
import { createSave } from '../src/game/progression'
import type { RegionId, Save } from '../src/game/types'
import { testamentEntry } from './fixtures/testament'
import { northernEntry } from './fixtures/north'
import { advanceTo, legacyEnding } from './fixtures/journeys'

const captureDir = process.env.ECLIPSE_CAPTURE_DIR
async function capture(page: Page, name: string) {
  if (!captureDir) return
  await mkdir(resolve(captureDir), { recursive: true })
  await page.screenshot({ path: resolve(captureDir, `${name}.png`), animations: 'disabled' })
}
async function load(page: Page, save: Save) {
  // Visual fixtures use real saves and the production Continue path, not a debug renderer.
  save.updated = Date.now() + 100000
  await page.goto('/')
  await page.evaluate(s => localStorage.setItem('veilbound-save-1', JSON.stringify(s)), save)
  await page.reload()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.locator('[data-testid="world"] canvas')).toBeVisible()
  await expect(page.getByRole('heading', { name: MAPS[save.region].name, exact: true })).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => null))
  // Let the first world frame and camera settle before visual evidence is collected.
  await page.waitForTimeout(500)
}
const positions: Record<RegionId, { x:number; y:number }> = {
  village: VILLAGE_START, road: coord(12,22), forest: coord(15,24), spire: coord(43,24),
  pass: coord(29,10), capital: coord(29,25), archive: coord(29,18), bellvault: coord(26,24),
  covenant:coord(26,25),training:coord(49,14),witness:coord(26,23),pilgrim:coord(26,21),sanctuary:coord(29,21),annex:coord(29,32),'refugee-road':coord(26,24),'siege-citadel':coord(27,31),'crown-prison':coord(27,30),
  'memory-road':coord(26,21),'false-history':coord(27,20),'memory-reliquary':coord(23,20),
}
for (const region of Object.keys(positions) as RegionId[]) {
  test(`visual review: ${region} world, panels and intact canvas`, async ({page}) => {
    await page.setViewportSize({width:1280,height:720})
    const errors:string[]=[]; page.on('pageerror',e=>errors.push(e.message))
    const save = region==='village' ? createSave('Aster','knight') : ['pilgrim','sanctuary','annex'].includes(region)?testamentEntry('ranger','signed','Story'):['covenant','training','witness'].includes(region)?northernEntry('ranger','hidden','Story'):advanceTo(legacyEnding('ranger','hidden','village','Story'), region==='archive'?13:region==='bellvault'?14:10)
    if(region==='spire'){delete save.flags['boss-cleared'];save.tracked='q10';save.quests.q10={state:'active',progress:[0,0]}}
    if(['covenant','training','witness'].includes(region)){advanceTo(save,region==='covenant'?16:region==='training'?17:19);if(region==='witness')Object.assign(save.flags,{'covenant-oath-decided':true,'covenant-trust':'trust','covenant-proof':'verified','witness-gate':true})}
    if(['pilgrim','sanctuary','annex'].includes(region))advanceTo(save,region==='pilgrim'?21:region==='sanctuary'?22:23)
    save.settings.motion=false;save.region=region;Object.assign(save,positions[region]);
    await load(page,save)
    await capture(page,region)
    if(region==='village') {
      for(const [key,title,name] of [['i','Inventory','inventory'],['k','Skillbook','skillbook'],['c','Character','character'],['j','Quest Journal','journal'],['p','Party','party'],['m','World Map','map']] as const){
        await page.keyboard.press(key);await expect(page.getByRole('dialog',{name:title,exact:true})).toBeVisible();await capture(page,name);await page.keyboard.press('Escape')
      }
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(1280)
    expect(errors).toEqual([])
  })
}
for(const [width,height,touch] of [[1280,720,false],[1920,1080,false],[844,390,true],[390,844,true]] as const) {
  test(`visual review: ${width}×${height} title, creation and touch layout`,async({browser})=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    try {
      const page=await context.newPage();await page.goto('/')
      await expect(page.getByRole('heading',{name:'Eclipse of the Veil'})).toBeVisible()
      await page.evaluate(()=>document.fonts.ready.then(()=>null));await capture(page,`title-${width}`)
      await page.getByRole('button',{name:'New Game',exact:true}).click()
      await expect(page.locator('.class-option')).toHaveCount(6);await capture(page,`creation-${width}`)
      await page.getByRole('button',{name:'Begin Prologue',exact:true}).click()
      await capture(page,`prologue-${width}`)
      await page.getByRole('button',{name:'Skip prologue',exact:true}).click()
      await expect(page.locator('[data-testid="world"] canvas')).toBeVisible();await page.waitForTimeout(500)
      await capture(page,`hud-${width}`)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
      const canvas=await page.locator('[data-testid="world"] canvas').boundingBox();expect(canvas?.width).toBe(width);expect(canvas?.height).toBe(height)
      await page.getByRole('button',{name:'Inventory',exact:true}).click()
      await expect(page.getByRole('dialog',{name:'Inventory',exact:true})).toBeVisible();await capture(page,`inventory-${width}`)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
    } finally {await context.close()}
  })
}
