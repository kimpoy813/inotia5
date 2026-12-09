import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { MAPS, TILE, coord } from '../src/data/maps'
import type { RegionId, Save } from '../src/game/types'
import { northernEntry } from './fixtures/north'
import { advanceTo } from './fixtures/journeys'

const canvas='[data-testid="world"] canvas',marker='.map-surface--small svg g[transform]'
const saved=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('veilbound-save-1')??'null') as Save|null)
async function capture(page:Page,info:TestInfo,name:string){
  await page.screenshot({path:info.outputPath(`${name}.png`),animations:'disabled'})
  if(process.env.ECLIPSE_CAPTURE_DIR){await mkdir(resolve(process.env.ECLIPSE_CAPTURE_DIR),{recursive:true});await page.screenshot({path:resolve(process.env.ECLIPSE_CAPTURE_DIR,`${name}.png`),animations:'disabled'})}
}
async function load(page:Page,save:Save){
  await page.goto('/');await page.getByRole('button',{name:'Load Game',exact:true}).click()
  await page.locator('input[type="file"]').setInputFiles({name:'northern-checkpoint.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))})
  await page.getByRole('button',{name:'Import to Slot',exact:true}).click();await page.getByRole('button',{name:'Load',exact:true}).click()
  await expect(page.locator(canvas)).toBeVisible();await page.evaluate(()=>document.fonts.ready.then(()=>null));await page.waitForTimeout(400)
}
async function read(page:Page){
  for(let i=0;i<14&&await page.locator('.story-panel').isVisible();i++){
    const next=page.locator('.story-panel').getByRole('button',{name:/^(Continue|Return)$/})
    if(!await next.count())return
    await next.click()
  }
}
async function clickFeature(p:Page,region:RegionId,id:string){
  const f=MAPS[region].features.find(f=>f.id===id)!,map=MAPS[region],surface=p.locator(canvas),box=(await surface.boundingBox())!
  const view=await surface.evaluate((el:HTMLCanvasElement)=>({w:el.width,h:el.height})),pos=(await p.locator(marker).getAttribute('transform'))!.match(/translate\(([^ ]+) ([^)]+)\)/)!
  const x=Number(pos[1])*TILE,y=Number(pos[2])*TILE,clamp=(n:number,max:number)=>Math.round(Math.max(0,Math.min(Math.max(0,max),n)))
  const sx=clamp(x-view.w/2-5,map.w*TILE-view.w),sy=clamp(y-9-view.h/2-5,map.h*TILE-view.h)
  await p.mouse.click(box.x+(f.x-sx)/view.w*box.width,box.y+(f.y-(f.kind==='npc'?34:8)-sy)/view.h*box.height)
}
function stage(last:number,region:RegionId,x:number,y:number){
  const s=advanceTo(northernEntry('knight','hidden','Story'),last);s.region=region;Object.assign(s,coord(x,y));s.settings.motion=false
  if(last>=18)Object.assign(s.flags,{'covenant-trust':'trust','covenant-oath-decided':true})
  if(last>=19)s.flags['covenant-proof']='verified'
  if(last>=20)Object.assign(s.flags,{'witness-gate':true,'executioner-cleared':true})
  return s
}

test('a real Chapter II export unlocks the northern road and introduces Oren',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  const s=northernEntry('ranger','hidden','Story');delete s.quests.q17;s.tracked='q16'
  await load(page,s);await page.getByRole('button',{name:'Travel Northern Road · Covenant Outpost',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Ashen Covenant Outpost',exact:true})).toBeVisible()
  await clickFeature(page,'covenant','oren')
  await expect(page.getByRole('dialog',{name:'Conversation with Oren',exact:true})).toBeVisible()
  await expect(page.locator('.story-portrait img')).toHaveAttribute('src','/art/portraits/oren.webp')
  await expect.poll(()=>page.locator('.story-portrait img').evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button',{name:'Ask about the obsolete cipher',exact:true}).click();await capture(page,info,'north-oren-dialogue');await read(page)
  await expect.poll(()=>saved(page)).toMatchObject({region:'covenant',tracked:'q18',quests:{q17:{state:'done'}}})
  await page.keyboard.press('j');await page.getByRole('button',{name:'People',exact:true}).click()
  await page.getByRole('button',{name:'Oren',exact:true}).click();await expect(page.locator('.record-entry')).toContainText('The Unreliable Witness')
  expect(errors).toEqual([])
})

for(const [width,height,trust,label] of [[844,390,'trust','Keep Veyra beside you; keep the commission'],[390,844,'distance','Set a boundary; refuse her private route']] as const){
  test(`saved kill order remains a deliberate reachable choice on ${width}×${height}`,async({browser},info)=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    try{
      const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
      const s=stage(17,'training',50,13);s.quests.q18.progress[0]=1;s.flags['echo:signature-register']=true
      await load(page,s);await page.getByRole('button',{name:'Examine Sealed Termination Order',exact:true}).tap()
      await read(page)
      const option=page.getByRole('button',{name:label,exact:true});await expect(option).toBeVisible()
      for(const button of await page.locator('.story-actions button').all()){
        const r=(await button.boundingBox())!;expect(r.height).toBeGreaterThanOrEqual(44);expect(r.x+r.width).toBeLessThanOrEqual(width);expect(r.y+r.height).toBeLessThanOrEqual(height)
      }
      const portrait=(await page.locator('.story-portrait').boundingBox())!
      expect(portrait.height / portrait.width).toBeCloseTo(1.25,1)
      await capture(page,info,`north-order-${width}`)
      await page.getByRole('button',{name:/^Leave/}).tap()
      expect((await saved(page))?.flags['covenant-trust']).toBeUndefined()
      await page.getByRole('button',{name:'Examine Sealed Termination Order',exact:true}).tap();await read(page);await option.tap()
      await expect.poll(()=>saved(page)).toMatchObject({flags:{'covenant-trust':trust,'covenant-oath-decided':true},quests:{q18:{state:'done'}}})
      await read(page);await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();await expect(page.locator(canvas)).toBeVisible()
      await page.getByRole('button',{name:'Journal',exact:true}).tap();await page.getByRole('button',{name:'Threads',exact:true}).tap()
      await expect(page.locator('.story-threads')).toContainText('Veyra’s blank completion')
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);expect(errors).toEqual([])
    }finally{await context.close()}
  })
}

test('executioner fight, oath gate and sibling letter use the production renderer and combat',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  await load(page,stage(19,'witness',26,30))
  await page.getByRole('button',{name:'Examine Oath Latch',exact:true}).click()
  await expect.poll(()=>saved(page)).toMatchObject({flags:{'witness-gate':true}})
  await page.keyboard.down('w');await page.waitForTimeout(850);await page.keyboard.up('w')
  await page.keyboard.press('Tab');await page.keyboard.press('f');await page.keyboard.press('1')
  await expect(page.getByRole('meter',{name:'Boss HP'})).toBeVisible()
  await expect(page.getByRole('meter',{name:'Boss HP'})).not.toHaveAttribute('aria-valuenow','2120')
  await capture(page,info,'north-executioner')
  await expect(page.locator('.boss-hud .eyebrow')).toContainText(/Phase II$/,{timeout:20000})
  await capture(page,info,'north-executioner-phase-two')
  await page.keyboard.press('3');await page.keyboard.press('q')
  await expect(page.locator('.boss-hud .eyebrow')).toContainText(/Phase III$/,{timeout:20000})
  await capture(page,info,'north-executioner-phase-three')
  await expect(page.locator('.quest-widget')).toContainText('Unseal the message',{timeout:30000})
  await clickFeature(page,'witness','unbinding-brazier')
  await expect(page.locator('.story-panel')).toContainText('A living hand')
  await page.locator('.story-panel').getByRole('button',{name:'Continue',exact:true}).click()
  await expect(page.locator('.story-panel')).toContainText('I did not agree to be kept')
  await capture(page,info,'north-sibling-letter');await read(page)
  await expect.poll(()=>saved(page)).toMatchObject({tracked:'q21',quests:{q20:{state:'done'}},flags:{'executioner-cleared':true}})
  expect(errors).toEqual([])
})

for(const [fate,label,backed,reward] of [['free','Leave his testimony voluntary and correctable',true,'free-witness'],['sealed','Seal the winter account into a binding writ',false,'sealed-writ']] as const){
  test(`northern ${fate} testimony and local reward survive an offline reload`,async({page,context},info)=>{
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
    await load(page,stage(20,'covenant',24,26))
    await page.getByRole('button',{name:'Talk Oren · Retired Courier',exact:true}).click()
    await page.getByRole('button',{name:'Decide how to carry the testimony',exact:true}).click();await read(page)
    await page.getByRole('button',{name:label,exact:true}).click()
    await expect(page.locator('.story-panel')).toContainText('Northern testimony');await capture(page,info,`north-ending-${fate}`);await read(page)
    await expect.poll(()=>saved(page)).toMatchObject({flags:{'covenant-witness':fate,'witness-backed':backed},quests:{q21:{state:'done'}}})
    expect((await saved(page))?.bag.filter(s=>s.id===reward)).toHaveLength(1)
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await context.setOffline(true);await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.locator(canvas)).toBeVisible()
    await expect(page.locator('.quest-widget')).toContainText('The Order That Outlived Its Author')
    await expect.poll(()=>saved(page)).toMatchObject({tracked:'q27',quests:{q22:{state:'active'},q27:{state:'active',progress:[0,0,0]}}})
    await capture(page,info,`north-complete-${fate}`)
    await page.keyboard.press('j');await page.getByRole('button',{name:'Threads',exact:true}).click()
    await expect(page.locator('.story-threads')).toContainText(fate==='free'?'freely signed':'official writ')
    await expect(page.locator('.story-threads')).toContainText('Chapter IV follows the pilgrim road')
    expect((await saved(page))?.bag.filter(s=>s.id===reward)).toHaveLength(1);expect(errors).toEqual([])
  })
}

test('selected story edition is visible in the Chronicle and northern witness dialogue',async({page},info)=>{
  const original=process.env.VITE_STORY_EDITION==='original'
  await page.goto('/');await page.getByRole('button',{name:'Open Chronicle',exact:true}).click()
  await expect(page.locator('.chronicle-edition')).toContainText(original?'Original-world edition':'Unofficial imagined continuation')
  if(original)await expect(page.locator('.chronicle-edition')).not.toContainText('Inotia')
  await page.getByRole('button',{name:'Close',exact:true}).click()
  const s=stage(18,'covenant',24,26);s.quests.q19={state:'ready',progress:[1,1]};s.flags['echo:echo-chalk']=true;s.flags['echo:echo-footprints']=true
  await load(page,s);await page.getByRole('button',{name:'Talk Oren · Retired Courier',exact:true}).click()
  await page.getByRole('button',{name:'Report: What Snow Remembers',exact:true}).click()
  await expect(page.locator('.story-line')).toContainText(original?'Kael Veyr':'Kiyan')
  await expect(page.locator('.story-line')).not.toContainText(original?'Kiyan':'Kael Veyr')
  await capture(page,info,`north-edition-${original?'original':'unofficial'}`)
})
