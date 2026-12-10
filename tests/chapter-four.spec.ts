import { test, expect, type Page, type TestInfo } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { MAPS, TILE, coord } from '../src/data/maps'
import type { RegionId, Save } from '../src/game/types'
import { advanceTo } from './fixtures/journeys'
import { testamentEntry, type NorthernAccount } from './fixtures/testament'

const canvas='[data-testid="world"] canvas',marker='.map-surface--small svg g[transform]'
const saved=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('veilbound-save-1')??'null') as Save|null)
async function capture(page:Page,info:TestInfo,name:string){
  await page.screenshot({path:info.outputPath(`${name}.png`),animations:'disabled'})
  if(process.env.ECLIPSE_CAPTURE_DIR){await mkdir(resolve(process.env.ECLIPSE_CAPTURE_DIR),{recursive:true});await page.screenshot({path:resolve(process.env.ECLIPSE_CAPTURE_DIR,`${name}.png`),animations:'disabled'})}
}
async function load(page:Page,save:Save){
  await page.goto('/');await page.getByRole('button',{name:'Load Game',exact:true}).click()
  await page.locator('input[type="file"]').setInputFiles({name:'sanctuary-checkpoint.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))})
  await page.getByRole('button',{name:'Import to Slot',exact:true}).click();await page.getByRole('button',{name:'Load',exact:true}).click()
  await expect(page.locator(canvas)).toBeVisible();await page.evaluate(()=>document.fonts.ready.then(()=>null));await page.waitForTimeout(450)
}
async function read(page:Page){
  for(let i=0;i<16&&await page.locator('.story-panel').isVisible();i++){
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
/** Isolated production-browser checkpoints; full unpatched journeys live in chapter-four.test.ts. */
function stage(last:number,region:RegionId,x:number,y:number,account:NorthernAccount='signed'){
  const s=advanceTo(testamentEntry('knight',account,'Story'),last);s.region=region;Object.assign(s,coord(x,y));s.settings.motion=false
  if(last>=24)s.flags['testament-method']='relay'
  return s
}

test('a real northern export opens the pilgrim road and Naima’s witness door',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  const s=testamentEntry('knight','signed','Story');delete s.quests.q22;s.tracked='q21'
  await load(page,s);await page.getByRole('button',{name:'Travel Pilgrim Road · Aurel Reach',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Aurel Reach',exact:true})).toBeVisible();await page.waitForTimeout(350)
  await clickFeature(page,'pilgrim','admissions-board')
  await expect(page.locator('.story-panel')).toContainText('Admission: injury');await capture(page,info,'testament-admissions');await read(page)
  await clickFeature(page,'pilgrim','naima');await expect(page.getByRole('dialog',{name:'Conversation with Naima',exact:true})).toBeVisible()
  await expect(page.locator('.story-portrait img')).toHaveAttribute('src','/art/portraits/naima.webp')
  await expect.poll(()=>page.locator('.story-portrait img').evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button',{name:'Present the northern account',exact:true}).click()
  await expect(page.locator('.story-line')).toContainText('Use the witness door');await capture(page,info,'testament-naima');await read(page)
  await expect.poll(()=>saved(page)).toMatchObject({tracked:'q23',flags:{'sanctuary-route':'witness'},quests:{q22:{state:'done'}}})
  await page.keyboard.press('j');await page.getByRole('button',{name:'People',exact:true}).click();await page.getByRole('button',{name:'Naima',exact:true}).click()
  await expect(page.locator('.record-entry')).toContainText('Hospitaller of Aurel Reach');expect(errors).toEqual([])
})

test('the corrected research leads to Lyra’s refusal, not a new vessel or forced recruitment',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  const s=stage(22,'sanctuary',47,15);s.quests.q23.progress[0]=1;s.flags['echo:echo-first-letter']=true
  delete s.companions.lyra;s.active=['tarek']
  await load(page,s);await page.getByRole('button',{name:'Examine The Corrected Experiment',exact:true}).click()
  await expect(page.locator('.story-line')).toContainText('My earlier calculation was wrong');await capture(page,info,'testament-correction');await read(page)
  await clickFeature(page,'sanctuary','testament-table')
  await expect(page.locator('.story-panel')).toContainText('Lyra’s refusal')
  await expect(page.locator('.story-portrait img')).toHaveAttribute('src','/art/portraits/lyra.webp')
  await capture(page,info,'testament-lyra');await read(page)
  await expect.poll(()=>saved(page)).toMatchObject({tracked:'q24',flags:{'lyra-refused':true},quests:{q23:{state:'done'}}})
  expect((await saved(page))?.companions.lyra).toBeUndefined();expect(errors).toEqual([])
})

test('the real feed and return selectors unlock only a tested, deliberately chosen release',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  await load(page,stage(23,'annex',12,31))
  await page.getByRole('button',{name:'Examine Joint Research Contract',exact:true}).click();await read(page)
  await clickFeature(page,'annex','source-selector');await expect.poll(()=>saved(page)).toMatchObject({flags:{'relay-source':'ward'}})
  await expect(page.locator('.quest-widget')).toContainText('Locked loop');await capture(page,info,'testament-circuit-locked')
  await clickFeature(page,'annex','return-selector');await expect.poll(()=>saved(page)).toMatchObject({flags:{'relay-return':'keeper'}})
  expect((await saved(page))?.flags['annex-gate']).toBeUndefined()
  await page.waitForTimeout(250);await clickFeature(page,'annex','return-selector')
  await expect.poll(()=>saved(page)).toMatchObject({flags:{'relay-return':'release','relay-calibrated':true},quests:{q24:{progress:[1,1,0]}}})
  expect((await saved(page))?.flags['annex-gate']).toBeUndefined();await capture(page,info,'testament-circuit-calibrated')
  await page.waitForTimeout(250);await clickFeature(page,'annex','mercy-console');await expect(page.locator('.story-panel')).toBeVisible();await read(page)
  await page.getByRole('button',{name:'Build the patient-controlled relay',exact:true}).click();await read(page)
  await expect.poll(()=>saved(page)).toMatchObject({flags:{'testament-method':'relay','annex-gate':true},quests:{q24:{state:'done'},q25:{state:'active'}}})
  expect(errors).toEqual([])
})

for(const [width,height,method,label] of [[844,390,'relay','Build the patient-controlled relay'],[390,844,'sever','Cut the feed; take the wards dark']] as const){
  test(`the laboratory method is a reachable, non-default touch choice on ${width}×${height}`,async({browser},info)=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    try{
      const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
      const s=stage(23,'annex',29,29);s.quests.q24.progress=[1,1,0]
      await load(page,s);await page.getByRole('button',{name:'Examine The Mercy Console',exact:true}).tap();await read(page)
      const option=page.getByRole('button',{name:label,exact:true});await expect(option).toBeVisible()
      for(const button of await page.locator('.story-actions button').all()){
        const r=(await button.boundingBox())!;expect(r.height).toBeGreaterThanOrEqual(44);expect(r.x+r.width).toBeLessThanOrEqual(width);expect(r.y+r.height).toBeLessThanOrEqual(height)
      }
      const portrait=(await page.locator('.story-portrait').boundingBox())!;expect(portrait.height/portrait.width).toBeCloseTo(1.25,1)
      await capture(page,info,`testament-method-${width}`)
      await page.getByRole('button',{name:/^Leave/}).tap();expect((await saved(page))?.flags['testament-method']).toBeUndefined()
      await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();await expect(page.locator(canvas)).toBeVisible()
      await page.getByRole('button',{name:'Examine The Mercy Console',exact:true}).tap();await read(page);await option.tap()
      await expect.poll(()=>saved(page)).toMatchObject({flags:{'testament-method':method,'annex-gate':true},quests:{q24:{state:'done'},q25:{state:'active'}}})
      await read(page);await page.getByRole('button',{name:'Journal',exact:true}).tap();await page.getByRole('button',{name:'Threads',exact:true}).tap()
      await expect(page.locator('.story-threads')).toContainText(method==='relay'?'patient-controlled relay':'Emergency votives awoke')
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);expect(errors).toEqual([])
    }finally{await context.close()}
  })
}

test('the Radiant Inquisitor has three rendered phases, then the patients can release themselves',async({page},info)=>{
  const errors:string[]=[],phases=new Set<string>();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/enemies/inquisitor'))phases.add(r.url().split('/').at(-1)!)})
  await load(page,stage(24,'annex',29,23))
  await page.keyboard.press('Tab');await page.keyboard.press('f');await page.keyboard.press('1')
  await expect(page.getByRole('meter',{name:'Boss HP'})).toBeVisible()
  await expect(page.getByRole('meter',{name:'Boss HP'})).not.toHaveAttribute('aria-valuenow','2680')
  await expect(page.locator('.boss-hud')).toContainText('The Mercy Clause');await capture(page,info,'testament-inquisitor')
  await expect(page.locator('.boss-hud .eyebrow')).toContainText(/Phase II$/,{timeout:20000});await capture(page,info,'testament-inquisitor-phase-two')
  await page.keyboard.press('3');await page.keyboard.press('q')
  await expect(page.locator('.boss-hud .eyebrow')).toContainText(/Phase III$/,{timeout:20000});await capture(page,info,'testament-inquisitor-phase-three')
  await expect(page.locator('.quest-widget')).toContainText('Open the patients’ manual release',{timeout:30000})
  await clickFeature(page,'annex','annex-release');await expect(page.locator('.story-panel')).toContainText('A refusal in your sibling’s hand')
  await capture(page,info,'testament-release');await read(page)
  await expect.poll(()=>saved(page)).toMatchObject({tracked:'q26',flags:{'inquisitor-cleared':true},quests:{q25:{state:'done'}}})
  expect((await saved(page))?.bag.filter(i=>i.id==='release-edge')).toHaveLength(1)
  expect(phases).toEqual(new Set(['inquisitor.png','inquisitor-phase-2.png','inquisitor-phase-3.png']));expect(errors).toEqual([])
})

for(const [custody,label,account,method,backed,reward] of [
  ['commons','Publish a commons of release instructions','signed','relay',true,'open-hand'],
  ['escrow','Place the protocol in wardkeepers’ escrow','unsigned','sever',false,'wardglass'],
] as const){
  test(`the ${custody} protocol keeps its consequences, privacy and reward after an offline reload`,async({page,context},info)=>{
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
    const s=stage(25,'pilgrim',25,23,account);s.flags['testament-method']=method
    await load(page,s);await page.getByRole('button',{name:'Talk Naima · Hospitaller',exact:true}).click()
    await page.getByRole('button',{name:'Decide who holds the release instructions',exact:true}).click()
    await expect(page.locator('.story-line')).toContainText('patients keep their own names');await read(page)
    expect((await saved(page))?.flags['testament-custody']).toBeUndefined()
    await page.getByRole('button',{name:label,exact:true}).click();await expect(page.locator('.story-panel')).toContainText('The sanctuary protocol')
    await capture(page,info,`testament-ending-${custody}`);await read(page)
    await expect.poll(()=>saved(page)).toMatchObject({quests:{q26:{state:'done'}},flags:{'testament-custody':custody,'testament-safe':backed,'testament-accountable':backed}})
    expect((await saved(page))?.bag.filter(i=>i.id===reward)).toHaveLength(1)
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true)
    await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.locator(canvas)).toBeVisible()
    await expect(page.locator('.quest-widget')).toContainText('The Shift After the Miracle')
    await expect.poll(()=>saved(page)).toMatchObject({tracked:'q28',quests:{q28:{state:'active',progress:[0,0,0]}}})
    await capture(page,info,`testament-complete-${custody}`)
    await page.keyboard.press('j');await page.getByRole('button',{name:'Threads',exact:true}).click()
    await expect(page.locator('.story-threads')).toContainText('Chapters VI–VII and the full-campaign endings remain unimplemented')
    await expect(page.locator('.story-threads')).toContainText(custody==='commons'?'patient identities are not':'Patient identities stay private')
    await expect(page.locator('.story-threads')).toContainText(backed?'usable ward':'required relocation')
    expect((await saved(page))?.bag.filter(i=>i.id===reward)).toHaveLength(1);expect(errors).toEqual([])
  })
}

test('the sanctuary research uses the selected story edition and never confirms a missing person’s fate',async({page},info)=>{
  const original=process.env.VITE_STORY_EDITION==='original'
  await page.goto('/');await page.getByRole('button',{name:'Open Chronicle',exact:true}).click()
  // Six chapters are playable now; only VII remains on the roadmap, and V and VI are
  // never offered as starting points because they are played, not skipped to.
  await expect(page.locator('.chapter-detail-card')).toHaveCount(6)
  await expect(page.locator('.chapter-roadmap li')).toHaveCount(1)
  await expect(page.getByRole('button',{name:/Start.*Chapter V/})).toHaveCount(0)
  await expect(page.getByRole('button',{name:/Start.*Chapter VI/})).toHaveCount(0)
  await expect(page.getByRole('button',{name:/Start.*Chapter IV/})).toHaveCount(0)
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await load(page,stage(22,'sanctuary',10,15));await page.getByRole('button',{name:'Examine First Research Letter',exact:true}).click()
  await expect(page.locator('.story-line')).toContainText(original?'Aelia Venn':'Eara')
  await expect(page.locator('.story-line')).not.toContainText(original?'Eara':'Aelia Venn')
  await expect(page.locator('.story-line')).not.toContainText('survived')
  await capture(page,info,`testament-edition-${original?'original':'unofficial'}`)
})
