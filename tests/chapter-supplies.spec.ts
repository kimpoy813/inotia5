import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { coord } from '../src/data/maps'
import type { Save } from '../src/game/types'
import { suppliesEntry } from './fixtures/supplies'

const canvas='[data-testid="world"] canvas'
const saved=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('veilbound-save-1')??'null') as Save|null)
const wrong3='Treat the missing return stamp as desertion',right3='Count six nights from the issue date',later3='Leave the record unchanged for now'
const wrong4='Concentrate the hot beam on the erasure',right4='Use cool light across the paper',later4='Leave the chart sealed for now'
async function load(page:Page,s:Save){
  s.settings.motion=false
  await page.goto('/');await page.getByRole('button',{name:'Load Game',exact:true}).click()
  await page.locator('input[type="file"]').setInputFiles({name:'supplies-checkpoint.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))})
  await page.getByRole('button',{name:'Import to Slot',exact:true}).click();await page.getByRole('button',{name:'Load',exact:true}).click()
  await expect(page.locator(canvas)).toBeVisible();await page.evaluate(()=>document.fonts.ready.then(()=>null));await page.waitForTimeout(400)
}
async function read(page:Page){
  for(let i=0;i<16&&await page.locator('.story-panel').isVisible();i++){
    const next=page.locator('.story-panel').getByRole('button',{name:/^(Continue|Return)$/})
    if(!await next.count())return
    await next.tap()
  }
}
async function capture(page:Page,info:TestInfo,name:string){
  await page.screenshot({path:info.outputPath(`${name}.png`),animations:'disabled'})
  if(process.env.ECLIPSE_CAPTURE_DIR){await mkdir(resolve(process.env.ECLIPSE_CAPTURE_DIR),{recursive:true});await page.screenshot({path:resolve(process.env.ECLIPSE_CAPTURE_DIR,`${name}.png`),animations:'disabled'})}
}
async function bounds(page:Page,labels:string[],width:number,height:number){
  for(const label of labels){
    const button=page.getByRole('button',{name:label,exact:true});await expect(button).toBeVisible()
    const b=(await button.boundingBox())!;expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44)
    expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);expect(b.y+b.height).toBeLessThanOrEqual(height)
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
}
/** Post-acceptance checkpoints are disclosed; model tests cover acceptance,
 * gated spawns, combat and material quantities on real paths. */
function checkpoint(chapter:3|4,region:'covenant'|'sanctuary'|'annex',x:number,y:number,progress:[number,number],classId:'priest'|'assassin'='priest'){
  const s=suppliesEntry(chapter,classId,'Adventure')
  s.quests[chapter===3?'c3-side-testimony':'c4-side-testimony']={state:'active',progress}
  s.region=region;Object.assign(s,coord(x,y));s.checkpoint={region,...coord(x,y)}
  return s
}
for(const [width,height] of [[844,390],[320,568]] as const){
  test(`the northern pay counter explains its ledger, keeps a wrong reading and never writes a correction by itself at ${width}×${height}`,async({browser},info)=>{
    test.setTimeout(90000)
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    try{
      const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
      await load(page,checkpoint(3,'covenant',24.1,28.3,[1,0],width<400?'assassin':'priest'))
      await page.getByRole('button',{name:'Examine Refuge Pay Counter',exact:true}).tap()
      await expect(page.locator('.story-line')).toContainText('six nights');await read(page)
      await bounds(page,[right3,wrong3,later3],width,height)
      await capture(page,info,`supplies-choices-${width}`)
      await page.getByRole('button',{name:wrong3,exact:true}).tap()
      await expect(page.locator('.story-line')).toContainText('cannot prove');await capture(page,info,`supplies-mistake-${width}`);await read(page)
      expect((await saved(page))?.quests['c3-side-testimony'].progress).toEqual([1,0])
      expect((await saved(page))?.flags['echo:c3-pay-correction']).toBeUndefined()
      await page.getByRole('button',{name:'Examine Refuge Pay Counter',exact:true}).tap();await read(page)
      await page.getByRole('button',{name:later3,exact:true}).tap();await read(page)
      expect((await saved(page))?.quests['c3-side-testimony'].progress).toEqual([1,0])
      await page.getByRole('button',{name:'Examine Refuge Pay Counter',exact:true}).tap();await read(page)
      await page.getByRole('button',{name:right3,exact:true}).tap();await read(page)
      await expect.poll(()=>saved(page)).toMatchObject({quests:{'c3-side-testimony':{state:'ready',progress:[1,1]}},flags:{'echo:c3-pay-correction':true}})
      const after=(await saved(page))!;expect(after.flags['covenant-trust']).toBeUndefined();expect(after.flags['covenant-proof']).toBeUndefined();expect(after.quests.q18.progress).toEqual([0,0])
      await expect(page.getByRole('button',{name:'Examine Refuge Pay Counter',exact:true})).toBeVisible()
      await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();await expect(page.locator(canvas)).toBeVisible()
      expect((await saved(page))?.flags['echo:c3-pay-correction']).toBe(true)
      expect(errors).toEqual([])
    }finally{await context.close()}
  })
}
test('the erased ward chart is examined in place and its copy bench keeps the choice explicit on 390×844',async({browser},info)=>{
  test.setTimeout(180000)
  const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  try{
    const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
    const responses:string[]=[];page.on('response',r=>{if(r.url().endsWith('/art/redesign/features/rakingBench-0.png'))responses.push(`${r.status()}`)})
    await load(page,checkpoint(4,'annex',47,35.2,[1,0],'assassin'))
    await page.waitForTimeout(600)
    expect(responses).toEqual(['200'])
    await page.getByRole('button',{name:'Examine Raking-Light Copy Bench',exact:true}).tap();await read(page)
    await expect(page.locator('.story-line')).toContainText('hot focused beam');await capture(page,info,'supplies-chart-bench')
    await bounds(page,[right4,wrong4,later4],390,844)
    await page.getByRole('button',{name:wrong4,exact:true}).tap()
    await expect(page.locator('.story-line')).toContainText('side shutter');await capture(page,info,'supplies-chart-mistake');await read(page)
    expect((await saved(page))?.quests['c4-side-testimony'].progress).toEqual([1,0])
    expect((await saved(page))?.flags['echo:chart-copy']).toBeUndefined()
    await page.getByRole('button',{name:'Examine Raking-Light Copy Bench',exact:true}).tap();await read(page)
    await page.getByRole('button',{name:later4,exact:true}).tap();await read(page)
    expect((await saved(page))?.flags['echo:chart-copy']).toBeUndefined()
    await page.getByRole('button',{name:'Examine Raking-Light Copy Bench',exact:true}).tap();await read(page)
    await page.getByRole('button',{name:right4,exact:true}).tap();await read(page)
    await expect.poll(()=>saved(page)).toMatchObject({quests:{'c4-side-testimony':{progress:[1,1]}},flags:{'echo:chart-copy':true}})
    const after=(await saved(page))!;expect(after.flags['testament-method']).toBeUndefined();expect(after.flags['testament-custody']).toBeUndefined();expect(after.flags['covenant-witness']).toBe('free')
    expect(after.quests.q24.progress).toEqual([0,0,0])
    await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();await expect(page.locator(canvas)).toBeVisible()
    expect((await saved(page))?.flags['echo:chart-copy']).toBe(true)
    expect(errors).toEqual([])
  }finally{await context.close()}
})
test('the erased ward chart is a readable world object before the bench unlocks',async({browser},info)=>{
  test.setTimeout(120000)
  const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width:1280,height:720},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  try{
    const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
    await load(page,checkpoint(4,'sanctuary',46.2,24.3,[0,0],'assassin'))
    await page.getByRole('button',{name:'Examine The Erased Ward Chart',exact:true}).tap();await read(page)
    await expect.poll(()=>saved(page)).toMatchObject({quests:{'c4-side-testimony':{state:'active',progress:[1,0]}}})
    expect((await saved(page))?.flags['testament-method']).toBeUndefined()
    await capture(page,info,'supplies-chart-erased')
    expect(errors).toEqual([])
  }finally{await context.close()}
})
