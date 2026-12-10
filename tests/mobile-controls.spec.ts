import { legacyFourthEnd } from './fixtures/aftermath'
import { test,expect,type Page } from '@playwright/test'
import { testamentEntry } from './fixtures/testament'
import type { Save } from '../src/game/types'
import { coord } from '../src/data/maps'
import { createSave } from '../src/game/progression'
import { uiTexture } from './fixtures/touch'
import { advanceTo } from './fixtures/journeys'
const marker='.map-surface--small svg g[transform]'
const point=async(page:Page,label:string,id:number)=>{const b=(await page.getByRole('button',{name:label,exact:true}).boundingBox())!;return {x:b.x+b.width/2,y:b.y+b.height/2,id}}
async function seed(page:Page,save:Save){
  await page.addInitScript(s=>{if(!sessionStorage.getItem('mobile-fixture')){localStorage.setItem(`veilbound-save-${s.slot}`,JSON.stringify(s));sessionStorage.setItem('mobile-fixture','1')}},save)
  await page.goto('/');await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.locator('[data-testid="world"] canvas')).toBeVisible()
}
function chapterFour(){const s=testamentEntry('ranger');s.region='pilgrim';Object.assign(s,coord(26,27));s.settings.motion=false;return s}
async function assertNoOverlap(page:Page,width:number,height:number){
  const bounds=await page.locator('.classic-action-zone button,.classic-joystick,.classic-member,.world-tools button,.map-hud .icon-button,.map-open,.quest-widget,.chapter-cleared .icon-button').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {label:n.getAttribute('aria-label')??n.className,x:b.x,y:b.y,w:b.width,h:b.height}}))
  for(const b of bounds){expect(b.w,b.label).toBeGreaterThanOrEqual(44);expect(b.h,b.label).toBeGreaterThanOrEqual(44);expect(b.x,b.label).toBeGreaterThanOrEqual(0);expect(b.y,b.label).toBeGreaterThanOrEqual(0);expect(b.x+b.w,b.label).toBeLessThanOrEqual(width+.1);expect(b.y+b.h,b.label).toBeLessThanOrEqual(height+.1)}
  for(const [i,a] of bounds.entries())for(const b of bounds.slice(i+1))expect(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y,`${a.label} overlaps ${b.label}`).toBe(false)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
}
for(const [width,height] of [[844,390],[667,375],[390,844],[320,568],[1024,600]] as const){
  test(`classic touch controls fit ${width}x${height}, all shortcuts and menus work`,async({browser},info)=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    try{
      const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await seed(page,chapterFour())
      await expect(page.locator('.classic-arc .classic-slot')).toHaveCount(6);await expect(page.locator('.classic-member')).toHaveCount(3)
      await expect(page.locator('.action-strip')).toHaveCount(0);await assertNoOverlap(page,width,height)
      for(const [selector,id,property] of [
        ['.classic-joystick','joystick-base'],['.classic-joystick > span','joystick-knob'],
        ['.classic-primary','attack-normal'],['.classic-slot-0','quickslot-normal'],
        ['.classic-target','target-cycle'],['.classic-dodge','dodge'],['.classic-page','page-switch'],
        ['.classic-member','party-frame'],['.map-hud','minimap-frame','border-image-source'],
        ['.classic-vitals .meter--hp','hp-frame','border-image-source'],
        ['.classic-vitals .meter--mp','mp-frame','border-image-source'],
        ['.classic-vitals .meter--xp','xp-frame','border-image-source'],
      ])await uiTexture(page.locator(selector),id,property)
      await page.screenshot({path:info.outputPath(`classic-${width}x${height}.png`),animations:'disabled'})
      await page.getByRole('button',{name:'Switch quick slots',exact:true}).tap();await expect(page.locator('.classic-arc')).toHaveAttribute('aria-label','Quick slots page 2')
      await expect(page.getByRole('button',{name:'Use Spirit Arrow',exact:true})).toBeVisible()
      await page.getByRole('button',{name:'Open Menu',exact:true}).tap();await page.getByRole('button',{name:'Quickslot Assignments',exact:true}).tap()
      await uiTexture(page.locator('.shortcut-pages fieldset'),'panel-corner','border-image-source')
      await page.getByLabel('Page 1 slot 1').selectOption('5');await page.getByLabel('Page 2 slot 4').selectOption('3')
      await page.screenshot({path:info.outputPath(`shortcuts-${width}x${height}.png`),animations:'disabled'})
      await page.getByRole('button',{name:'Close',exact:true}).tap()
      for(const [button,dialog] of [['Inventory','Inventory'],['Character','Character'],['Skillbook','Skillbook'],['Journal','Quest Journal'],['Party','Party'],['Open World Map','World Map'],['Quest journal','Quest Journal']]){
        await page.getByRole('button',{name:button,exact:true}).tap();await expect(page.getByRole('dialog',{name:dialog,exact:true})).toBeVisible()
        await page.getByRole('button',{name:'Close',exact:true}).tap()
      }
      await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();await expect(page.locator('.classic-arc')).toHaveAttribute('aria-label','Quick slots page 2')
      await page.getByRole('button',{name:'Switch quick slots',exact:true}).tap();await expect(page.getByRole('button',{name:'Use Spirit Arrow',exact:true})).toBeVisible()
      // Nonzero CSS safe-area insets are emulated here; this is not physical notch testing.
      await page.locator('.classic-touch').evaluate((el,landscape)=>{for(const [key,value] of Object.entries(landscape?{l:24,r:24,t:0,b:10}:{l:12,r:12,t:24,b:20}))(el as HTMLElement).style.setProperty(`--safe-${key}`,`${value}px`)},width>height)
      await assertNoOverlap(page,width,height)
      await page.screenshot({path:info.outputPath(`safe-area-${width}x${height}.png`),animations:'disabled'})
      expect(errors).toEqual([])
    }finally{await context.close()}
  })
}

test('real CDP multi-touch: move, cast once, change party and open a modal without stuck input',async({browser},info)=>{
  const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  try{
    const page=await context.newPage();await seed(page,chapterFour());const cdp=await context.newCDPSession(page)
    const base=await point(page,'Movement joystick',1),movement={...base,y:base.y-30}
    const before=await page.locator(marker).getAttribute('transform')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[movement]})
    await expect(page.locator(marker)).not.toHaveAttribute('transform',before!)
    // Trap is cast at the actor, so a targeted enemy or debug API is unnecessary.
    const skill=await point(page,'Use Snare Trap',2)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[movement,skill]})
    await expect(page.getByRole('button',{name:'Use Snare Trap',exact:true}).locator('.cooldown-num')).toBeVisible()
    await uiTexture(page.getByRole('button',{name:'Use Snare Trap',exact:true}),'quickslot-pressed')
    await page.screenshot({path:info.outputPath('moving-pressed-skill.png')})
    const cooldown=await page.getByRole('button',{name:'Use Snare Trap',exact:true}).locator('.cooldown-num').innerText()
    await page.waitForTimeout(400)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[skill]})
    await uiTexture(page.getByRole('button',{name:'Use Snare Trap',exact:true}),'quickslot-disabled')
    expect(Number(await page.getByRole('button',{name:'Use Snare Trap',exact:true}).locator('.cooldown-num').innerText())).toBeLessThanOrEqual(Number(cooldown))
    // The northward path reaches the hospice wall. Steer back into the open square.
    movement.y=base.y+30
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[movement]})
    const moved=await page.locator(marker).getAttribute('transform');await page.waitForTimeout(180);await expect(page.locator(marker)).not.toHaveAttribute('transform',moved!)
    const member=await point(page,'Control Lyra',3)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[movement,member]})
    await expect(page.getByRole('button',{name:'Control Lyra',exact:true})).toHaveAttribute('aria-pressed','true')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[member]})
    await page.waitForTimeout(180);const stopped=await page.locator(marker).getAttribute('transform')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...movement,x:movement.x+6}]});await page.waitForTimeout(300)
    await expect(page.locator(marker)).toHaveAttribute('transform',stopped!)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[movement]})
    const inventory=await point(page,'Inventory',4)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[movement,inventory]})
    await expect(page.getByRole('dialog',{name:'Inventory',exact:true})).toBeVisible()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
    await page.getByRole('button',{name:'Close',exact:true}).tap();const after=await page.locator(marker).getAttribute('transform');await page.waitForTimeout(350)
    await expect(page.locator(marker)).toHaveAttribute('transform',after!)
    await page.screenshot({path:info.outputPath('multi-touch-after-switch.png')})
    const thumb=page.locator('.classic-joystick > span');await expect(thumb).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)')
  }finally{await context.close()}
})

test('Always and Never explicitly choose the layout; desktop shortcuts remain intact',async({page})=>{
  const save=chapterFour();save.settings.controls='Always';await seed(page,save)
  await expect(page.locator('.classic-action-zone')).toBeVisible();await page.getByRole('button',{name:'Open Menu',exact:true}).click();await page.getByRole('button',{name:'Settings',exact:true}).click()
  await page.getByLabel('Touch controls',{exact:true}).selectOption('Never');await page.getByRole('button',{name:'Close',exact:true}).click()
  await expect(page.locator('.classic-action-zone')).toHaveCount(0);await expect(page.locator('.action-strip')).toBeVisible()
  await page.keyboard.press('k');await expect(page.getByRole('dialog',{name:'Skillbook',exact:true})).toBeVisible()
})


test('CDP move plus contextual attack defeats a target; blur and lost capture stop the held pad',async({browser},info)=>{
  const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width:667,height:375},isMobile:true,hasTouch:true})
  try{
    const page=await context.newPage(),s=createSave('Nerin','ranger');s.quests.q1.progress[0]=40;Object.assign(s,coord(20,20));await seed(page,s)
    await uiTexture(page.locator('.classic-slot-2'),'quickslot-locked')
    await expect(page.getByText('A spark breaks free in the square',{exact:true})).toBeVisible()
    await page.getByRole('button',{name:'Select target',exact:true}).tap()
    await expect(page.getByRole('meter',{name:'Target HP',exact:true})).toBeVisible()
    const cdp=await context.newCDPSession(page),base=await point(page,'Movement joystick',1),move={...base,x:base.x-28}
    const before=await page.locator(marker).getAttribute('transform');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[move]})
    const attack=await point(page,'Basic attack',2);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[move,attack]})
    await expect(page.locator('.classic-primary')).toHaveClass(/is-pressed/)
    await uiTexture(page.locator('.classic-primary'),'attack-pressed')
    await expect(page.locator(marker)).not.toHaveAttribute('transform',before!)
    // The starter bow can defeat the Spark in one hit; its HP meter is then removed.
    // Assert the actual kill objective rather than polling an intermediate damaged frame.
    await expect(page.locator('.quest-widget')).toContainText('Return to Captain Tarek')
    await page.screenshot({path:info.outputPath('moving-contextual-attack.png')})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[attack]})
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await page.waitForTimeout(150);const stopped=await page.locator(marker).getAttribute('transform')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...move,x:move.x+4}]});await page.waitForTimeout(250)
    await expect(page.locator(marker)).toHaveAttribute('transform',stopped!)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
    // Capture must settle before releasing it. Releasing inside gotpointercapture
    // does not dispatch lostpointercapture until the browser's next pointer update.
    await page.locator('.classic-joystick').evaluate(pad=>pad.addEventListener('gotpointercapture',e=>(pad as HTMLElement).dataset.testPointer=String((e as PointerEvent).pointerId),{once:true}))
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[move]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...move,x:move.x+4}]})
    await page.locator('.classic-joystick').evaluate(pad=>{const id=Number((pad as HTMLElement).dataset.testPointer);if(!pad.hasPointerCapture(id))throw Error('The test finger was not captured');pad.releasePointerCapture(id);delete (pad as HTMLElement).dataset.testPointer})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...move,x:move.x+8}]})
    await expect(page.locator('.classic-joystick > span')).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)')
    await page.waitForTimeout(150);const released=await page.locator(marker).getAttribute('transform');await page.waitForTimeout(200)
    await expect(page.locator(marker)).toHaveAttribute('transform',released!)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
  }finally{await context.close()}
})


test('holding a skill through its cooldown does not recast; fresh contact can cast again',async({browser},info)=>{
  const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  try{
    const page=await context.newPage();await seed(page,chapterFour());const cdp=await context.newCDPSession(page)
    const skill=page.getByRole('button',{name:'Use Snare Trap',exact:true}),finger=await point(page,'Use Snare Trap',1)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]})
    await expect(skill.locator('.cooldown-num')).toBeVisible()
    await expect(skill.locator('.cooldown-num')).toHaveCount(0,{timeout:10000})
    await page.waitForTimeout(450);await expect(skill.locator('.cooldown-num')).toHaveCount(0)
    await expect(skill).toHaveClass(/is-pressed/)
    await page.screenshot({path:info.outputPath('held-skill-no-repeat.png')})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]})
    await expect(skill.locator('.cooldown-num')).toBeVisible()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
    await expect(skill).not.toHaveClass(/is-pressed/)
  }finally{await context.close()}
})

test('keyboard activation is accessible and stale key-repeat cannot resume movement after a modal',async({page})=>{
  const save=chapterFour();save.settings.controls='Always';await seed(page,save)
  const toggle=page.getByRole('button',{name:'Switch quick slots',exact:true})
  await toggle.focus();await page.keyboard.press('Space')
  await expect(page.locator('.classic-arc')).toHaveAttribute('aria-label','Quick slots page 2')
  await expect(page.locator('.classic-dodge small')).toHaveCount(0)
  await page.keyboard.press('Enter');await expect(page.locator('.classic-arc')).toHaveAttribute('aria-label','Quick slots page 1')
  await page.getByRole('button',{name:'Open Menu',exact:true}).click();await page.getByRole('button',{name:'Settings',exact:true}).click()
  await page.getByLabel('Touch controls',{exact:true}).selectOption('Never');await page.getByRole('button',{name:'Close',exact:true}).click()
  const before=await page.locator(marker).getAttribute('transform');await page.keyboard.down('s')
  await expect(page.locator(marker)).not.toHaveAttribute('transform',before!)
  await page.keyboard.press('i');await expect(page.getByRole('dialog',{name:'Inventory',exact:true})).toBeVisible();await page.keyboard.press('Escape')
  const stopped=await page.locator(marker).getAttribute('transform')
  // Playwright's repeated down for an already-held key sends repeat:true.
  await page.keyboard.down('s');await page.waitForTimeout(300);await expect(page.locator(marker)).toHaveAttribute('transform',stopped!)
  await page.keyboard.up('s');await page.keyboard.down('s');await expect(page.locator(marker)).not.toHaveAttribute('transform',stopped!)
  await page.keyboard.up('s')
})


for(const [width,height] of [[844,390],[320,568]] as const){
  test(`boss tells stay clear of touch controls with safe-area insets at ${width}x${height}`,async({browser},info)=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},isMobile:true,hasTouch:true})
    try{
      const page=await context.newPage(),save=advanceTo(testamentEntry('knight','signed','Story'),24)
      save.region='annex';Object.assign(save,coord(29,23));save.flags['testament-method']='relay';save.settings.motion=false
      await seed(page,save)
      await page.locator('.classic-touch').evaluate((el,portrait)=>{for(const [key,value] of Object.entries(portrait?{l:12,r:12,t:24,b:20}:{l:24,r:24,t:0,b:10}))(el as HTMLElement).style.setProperty(`--safe-${key}`,`${value}px`)},width<height)
      await page.getByRole('button',{name:'Select target',exact:true}).tap();await page.getByRole('button',{name:'Basic attack',exact:true}).tap()
      await expect(page.locator('.boss-hud .boss-tell')).toBeVisible()
      await assertNoOverlap(page,width,height)
      const boss=await page.locator('.boss-hud').boundingBox()
      expect(boss).not.toBeNull()
      const controls=await page.locator('.classic-action-zone button,.classic-joystick,.classic-member,.world-tools button,.map-hud,.quest-widget').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {label:n.getAttribute('aria-label')??n.className,x:b.x,y:b.y,width:b.width,height:b.height}}))
      for(const button of controls)expect(boss!.x<button.x+button.width&&boss!.x+boss!.width>button.x&&boss!.y<button.y+button.height&&boss!.y+boss!.height>button.y,`Boss tell overlaps ${button.label}`).toBe(false)
      await page.screenshot({path:info.outputPath(`boss-safe-area-${width}x${height}.png`),animations:'disabled'})
    }finally{await context.close()}
  })
}

test('a chapter completion notice cannot cover menus or controls on the smallest portrait layout',async({browser},info)=>{
  const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width:320,height:568},isMobile:true,hasTouch:true})
  try{
    const page=await context.newPage(),save=legacyFourthEnd('knight','relay','commons','signed',false,'Story')
    save.quests.q28={state:'active',progress:[1,1,0]};save.tracked='q28'
    save.region='pilgrim';Object.assign(save,coord(25,23));save.flags['testament-method']='relay';save.settings.motion=false
    await seed(page,save)
    await page.locator('.classic-touch').evaluate(el=>{for(const [key,value] of Object.entries({l:12,r:12,t:24,b:20}))(el as HTMLElement).style.setProperty(`--safe-${key}`,`${value}px`)})
    await page.getByRole('button',{name:'Talk Naima · Hospitaller',exact:true}).tap()
    const decision=page.getByRole('button',{name:'Plan the wardkeepers’ handover',exact:true})
    await expect(decision).toBeVisible();await decision.tap()
    for(let i=0;i<8;i++){const next=page.locator('.story-panel').getByRole('button',{name:/^(Continue|Return)$/});if(!await next.count())break;await next.tap()}
    await page.getByRole('button',{name:'Keep the hospice open; send a small escort',exact:true}).tap()
    for(let i=0;i<12&&await page.locator('.story-panel').isVisible();i++){const next=page.locator('.story-panel').getByRole('button',{name:/^(Continue|Return)$/});if(!await next.count())break;await next.tap()}
    await expect(page.locator('.chapter-cleared')).toContainText('Chapter IV complete')
    await expect(page.locator('.toast').filter({hasText:'Quest complete'})).toHaveClass(/sr-only/)
    await assertNoOverlap(page,320,568)
    await page.screenshot({path:info.outputPath('chapter-notice-320x568.png')})
    await page.getByRole('button',{name:'Journal',exact:true}).tap();await expect(page.getByRole('dialog',{name:'Quest Journal',exact:true})).toBeVisible()
    await page.getByRole('button',{name:'Close',exact:true}).tap();await page.getByRole('button',{name:'Dismiss chapter notice',exact:true}).tap()
    await expect(page.locator('.chapter-cleared')).toHaveCount(0)
  }finally{await context.close()}
})
