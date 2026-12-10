import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { coord } from '../src/data/maps'
import type { Save } from '../src/game/types'
import { legacyFourthEnd } from './fixtures/aftermath'

const canvas='[data-testid="world"] canvas',marker='.map-surface--small svg g[transform]'
const saved=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('veilbound-save-1')??'null') as Save|null)
async function load(page:Page,s:Save){
  s.settings.motion=false
  await page.goto('/');await page.getByRole('button',{name:'Load Game',exact:true}).click()
  await page.locator('input[type="file"]').setInputFiles({name:'existing-journey.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))})
  await page.getByRole('button',{name:'Import to Slot',exact:true}).click();await page.getByRole('button',{name:'Load',exact:true}).click()
  await expect(page.locator(canvas)).toBeVisible();await page.evaluate(()=>document.fonts.ready.then(()=>null))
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
async function position(page:Page,axis:'x'|'y'){
  const p=(await page.locator(marker).getAttribute('transform'))!.match(/translate\(([^ ]+) ([^)]+)\)/)!
  return Number(p[axis==='x'?1:2])
}
/** Actual keyboard movement on the same touch layout; no debug position mutation. */
async function walk(page:Page,key:string,axis:'x'|'y',target:number,less=true){
  await page.keyboard.down(key)
  try{
    const check=expect.poll(()=>position(page,axis),{timeout:18000,intervals:[60]})
    if(less)await check.toBeLessThanOrEqual(target);else await check.toBeGreaterThanOrEqual(target)
  }finally{await page.keyboard.up(key)}
}
async function bounds(page:Page,labels:string[],width:number,height:number){
  for(const label of labels){
    const button=page.getByRole('button',{name:label,exact:true});await expect(button).toBeVisible()
    const b=(await button.boundingBox())!;expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44)
    expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);expect(b.y+b.height).toBeLessThanOrEqual(height)
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
}

for(const [width,height,method,label] of [[844,390,'public','Publish the command; redact its destinations'],[320,568,'quiet','Send private recalls; retain the original']] as const){
  test(`the ${method} countermand is an explicit touch choice and a real return to Veyra at ${width}×${height}`,async({browser},info)=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    try{
      const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
      const s=legacyFourthEnd('knight','relay','commons','signed',false,'Story');s.region='training';Object.assign(s,coord(51,25))
      // Disclosed checkpoint after reading the carbon, before the new decision.
      s.quests.q27={state:'active',progress:[1,0,0]};s.flags['echo:dispatch-carbon']=true;s.tracked='q27'
      await load(page,s);await page.getByRole('button',{name:'Examine Countermand Press',exact:true}).tap();await read(page)
      await bounds(page,['Publish the command; redact its destinations','Send private recalls; retain the original'],width,height)
      await capture(page,info,`recall-choice-${method}-${width}`)
      await page.locator('.story-dismiss').tap()
      expect((await saved(page))?.flags['covenant-recall']).toBeUndefined()
      await page.getByRole('button',{name:'Examine Countermand Press',exact:true}).tap();await read(page)
      await page.getByRole('button',{name:label,exact:true}).tap();await read(page)
      await expect.poll(()=>saved(page)).toMatchObject({flags:{'covenant-recall':method},quests:{q27:{state:'active',progress:[1,1,0]}}})
      await walk(page,'ArrowLeft','x',5.6)
      await page.getByRole('button',{name:'Travel Ashen Covenant Outpost',exact:true}).tap()
      await expect(page.getByRole('heading',{name:'Ashen Covenant Outpost',exact:true})).toBeVisible()
      // The courtyard's southern wall opens only at the central arch.
      await walk(page,'ArrowDown','y',24.7,false);await walk(page,'ArrowLeft','x',30.6)
      await walk(page,'ArrowDown','y',28.15,false);await walk(page,'ArrowLeft','x',21.1)
      await page.getByRole('button',{name:'Talk Veyra',exact:true}).tap()
      await page.getByRole('button',{name:'Hear Veyra’s undertaking for the recall',exact:true}).tap()
      await expect(page.locator('.story-panel')).toContainText('Chapter III complete');await capture(page,info,`recall-undertaking-${method}`);await read(page)
      await expect.poll(()=>saved(page)).toMatchObject({quests:{q27:{state:'done'},q22:{state:'done'}},flags:{'covenant-recall':method,'covenant-witness':'free'}})
      await page.getByRole('button',{name:'Inventory',exact:true}).tap()
      await expect(page.locator('canvas[data-item-id="recall-docket"]')).toHaveAttribute('data-art-state','loaded')
      await page.locator('canvas[data-item-id="recall-docket"]').scrollIntoViewIfNeeded();await capture(page,info,`recall-inventory-${method}`)
      await page.getByRole('button',{name:'Close',exact:true}).tap()
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true)
      await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.locator(canvas)).toBeVisible()
      const after=(await saved(page))!;expect(after.quests.q27.state).toBe('done');expect(after.bag.filter(i=>i.id==='recall-docket')).toHaveLength(1);expect(after.flags['covenant-recall']).toBe(method)
      expect(errors).toEqual([])
    }finally{await context.close()}
  })
}

for(const [width,height,method,plan,label] of [[844,390,'relay','stay','Keep the hospice open; send a small escort'],[320,568,'sever','convoy','Accompany the patients’ staffed convoy']] as const){
  test(`the ${plan} handover follows a tested ward exit and survives offline on ${width}×${height}`,async({browser},info)=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    try{
      const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
      const s=legacyFourthEnd('knight',method,'escrow','unsigned',false,'Story');s.region='sanctuary';Object.assign(s,coord(40,32))
      // A real mission checkpoint after the rota, with the ward test still undone.
      s.quests.q28={state:'active',progress:[1,0,0]};s.flags['echo:ward-rota']=true;s.tracked='q28'
      await load(page,s);await page.getByRole('button',{name:'Examine Ordinary Ward Release',exact:true}).tap()
      await expect(page.locator('.story-line')).toContainText('handle sticks');await capture(page,info,`handover-ward-test-${width}`);await read(page)
      await expect.poll(()=>saved(page)).toMatchObject({quests:{q28:{state:'active',progress:[1,1,0]}}})
      await walk(page,'ArrowLeft','x',8.3)
      await page.getByRole('button',{name:'Travel Aurel Reach',exact:true}).tap();await expect(page.getByRole('heading',{name:'Aurel Reach',exact:true})).toBeVisible()
      await walk(page,'ArrowLeft','x',26.6);await walk(page,'ArrowDown','y',23.15,false)
      await page.getByRole('button',{name:'Talk Naima · Hospitaller',exact:true}).tap()
      await page.getByRole('button',{name:'Plan the wardkeepers’ handover',exact:true}).tap();await read(page)
      const labels=[...(method==='relay'?['Keep the hospice open; send a small escort']:[]),'Accompany the patients’ staffed convoy','Leave the plan undecided for now']
      await bounds(page,labels,width,height)
      if(method==='sever')await expect(page.getByRole('button',{name:'Keep the hospice open; send a small escort',exact:true})).toHaveCount(0)
      await capture(page,info,`handover-choice-${plan}-${width}`)
      await page.getByRole('button',{name:'Leave the plan undecided for now',exact:true}).tap()
      expect((await saved(page))?.flags['testament-handover']).toBeUndefined()
      await page.getByRole('button',{name:'Talk Naima · Hospitaller',exact:true}).tap();await page.getByRole('button',{name:'Plan the wardkeepers’ handover',exact:true}).tap();await read(page)
      await page.getByRole('button',{name:label,exact:true}).tap();await expect(page.locator('.story-panel')).toContainText('Chapter IV complete')
      await capture(page,info,`handover-ending-${plan}`);await read(page)
      await expect.poll(()=>saved(page)).toMatchObject({quests:{q28:{state:'done'}},flags:{'testament-handover':plan,'testament-safe':method==='relay','testament-custody':'escrow'}})
      await page.getByRole('button',{name:'Inventory',exact:true}).tap();await expect(page.locator('canvas[data-item-id="handover-book"]')).toHaveAttribute('data-art-state','loaded');await page.locator('canvas[data-item-id="handover-book"]').scrollIntoViewIfNeeded();await capture(page,info,`handover-inventory-${plan}`);await page.getByRole('button',{name:'Close',exact:true}).tap()
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true)
      await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.locator(canvas)).toBeVisible()
      const after=(await saved(page))!;expect(after.flags['testament-handover']).toBe(plan);expect(after.bag.filter(i=>i.id==='handover-book')).toHaveLength(1);expect(after.quests.q29).toBeUndefined()
      await page.getByRole('button',{name:'Journal',exact:true}).tap();await page.getByRole('button',{name:'Threads',exact:true}).tap()
      await expect(page.locator('.story-threads')).toContainText(plan==='stay'?'smaller escort':'staffed convoy')
      if(method==='sever')await expect(page.locator('.story-threads')).toContainText('does not erase the interrupted care')
      expect(errors).toEqual([])
    }finally{await context.close()}
  })
}
