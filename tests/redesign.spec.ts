import { test, expect, type Page } from '@playwright/test'
import { CLASSES } from '../src/game/types'
import { ROLES } from '../src/data/classes'

async function enter(page:Page){
  await page.getByRole('button',{name:'Begin Prologue',exact:true}).click()
  await page.getByRole('button',{name:'Skip prologue',exact:true}).click()
  await expect(page.locator('[data-testid="world"] canvas')).toBeVisible()
}

test('six appearances load lazily, changed dyes replace the atlas, exact icons render',async({page})=>{
  const requests=new Set<string>();page.on('request',r=>{if(r.url().includes('/art/redesign/'))requests.add(new URL(r.url()).pathname)})
  await page.goto('/');await page.getByRole('button',{name:'New Game',exact:true}).click()
  const preview=page.locator('.sprite-stage canvas')
  for(const id of CLASSES){
    await page.locator('.class-option').filter({hasText:ROLES[id].name}).click()
    await expect(preview).toHaveAttribute('data-art-state','loaded')
    await expect(preview).toHaveAttribute('data-atlas-key',new RegExp(`redesign-human-${id}-`))
    expect(await preview.evaluate((c:HTMLCanvasElement)=>c.getContext('2d')!.getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0))).toBe(true)
  }
  const before=await preview.evaluate((c:HTMLCanvasElement)=>c.toDataURL())
  await page.getByRole('button',{name:'Silver',exact:true}).click()
  await expect(preview).toHaveAttribute('data-art-state','loaded')
  await expect(preview).toHaveAttribute('data-atlas-key','redesign-human-warrior-5-0-0')
  expect(await preview.evaluate((c:HTMLCanvasElement)=>c.toDataURL())).not.toBe(before)
  await enter(page)
  await expect(page.locator('.skill-tile canvas').first()).toHaveAttribute('data-skill-id','warrior-1')
  await expect(page.locator('.skill-tile canvas').first()).toHaveAttribute('data-art-state','loaded')
  await page.keyboard.press('i')
  await expect(page.locator('.bag-grid canvas[data-item-id="hp"]')).toHaveAttribute('data-art-state','loaded')
  await expect(page.locator('.equipment-grid canvas[data-item-id="blade"]')).toHaveAttribute('data-art-state','loaded')
  await expect(page.locator('.equipment-grid button')).toHaveCount(10)
  // The 288 possible custom heroes are not eagerly downloaded into the scene.
  expect([...requests].filter(url=>url.includes('/humans/')).length).toBeLessThan(30)
})

test('missing active art uses procedural fallbacks without a broken world or request loop',async({browser})=>{
  const context=await browser.newContext({serviceWorkers:'block',baseURL:'http://localhost:4317'})
  try{
    const page=await context.newPage(),counts=new Map<string,number>(),errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/art/redesign/**',route=>{
      const url=new URL(route.request().url()).pathname;counts.set(url,(counts.get(url)??0)+1)
      return route.fulfill({status:404,body:'Deliberate missing-art test'})
    })
    await page.goto('/');await page.getByRole('button',{name:'New Game',exact:true}).click()
    await expect(page.locator('.sprite-stage canvas')).toHaveAttribute('data-art-state','fallback')
    await enter(page);await page.waitForTimeout(600)
    // The first objective counts real steps, so the walk is held until the world
    // actually reports progress rather than for a fixed wall-clock slice.
    const widget=page.locator('.quest-widget')
    await page.keyboard.down('w')
    await expect.poll(()=>widget.innerText(),{timeout:20000}).toContain('Dispel the Fractured Spark')
    await page.keyboard.up('w')
    expect(errors).toEqual([])
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(2) // one UI cache and one scene loader
    await page.keyboard.press('k');await expect(page.locator('.skill-glyph canvas')).toHaveCount(6)
  }finally{await context.close()}
})

test('Chronicle separates playable content from plans and the Threads journal is spoiler gated',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Open Chronicle'}).click()
  await expect(page.locator('.chronicle-edition')).toContainText(process.env.VITE_STORY_EDITION==='original'?'original dark-fantasy chronicle':'not official canon')
  const roadmap=page.getByRole('region',{name:'Planned chapters'})
  await expect(roadmap).toContainText('not playable')
  // Chapters V and VI have shipped, so only VII remains on the roadmap. Both are
  // described as playable, never advertised as plans and never as endings.
  await expect(roadmap).toContainText('Chapter V is playable')
  await expect(roadmap).toContainText('Chapter VI is playable')
  await expect(roadmap).not.toContainText('Chapter VI is planned')
  await expect(page.locator('.chapter-roadmap li')).toHaveCount(1)
  await expect(page.locator('.chapter-roadmap li').first()).toContainText('VII')
  await expect(page.getByRole('button',{name:/Start.*Chapter III/})).toHaveCount(0)
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await page.getByRole('button',{name:'New Game',exact:true}).click();await enter(page)
  await page.keyboard.press('j');await page.getByRole('button',{name:'Threads',exact:true}).click()
  await expect(page.locator('.story-threads li')).toHaveCount(1)
  await expect(page.locator('.story-threads')).toContainText('The second cup')
  await expect(page.locator('.story-threads')).not.toContainText('Seris')
})

for(const [width,height] of [[844,390],[390,844]] as const){
  test(`touch control targets and long story navigation fit ${width}×${height}`,async({browser})=>{
    const context=await browser.newContext({baseURL:'http://localhost:4317',viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    try{
      const page=await context.newPage();await page.goto('/');await page.getByRole('button',{name:'New Game',exact:true}).click()
      await page.getByRole('button',{name:'Begin Prologue',exact:true}).click()
      for(let i=0;i<3;i++){
        const next=page.locator('.opening-next'),bounds=(await next.boundingBox())!
        if(width>height)expect(bounds.y+bounds.height).toBeLessThanOrEqual(height)
        await next.click()
      }
      await expect(page.locator('[data-testid="world"] canvas')).toBeVisible()
      const targets=await page.locator('.classic-action-zone button,.classic-joystick,.classic-member,.world-tools button,.map-hud .icon-button').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {label:n.getAttribute('aria-label'),x:b.x,y:b.y,w:b.width,h:b.height}}))
      for(const target of targets){expect(target.w,target.label??'target').toBeGreaterThanOrEqual(44);expect(target.h).toBeGreaterThanOrEqual(44);expect(target.x+target.w).toBeLessThanOrEqual(width);expect(target.y+target.h).toBeLessThanOrEqual(height)}
      for(const [i,a] of targets.entries())for(const b of targets.slice(i+1))expect(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y,`${a.label} overlaps ${b.label}`).toBe(false)
      await page.getByRole('button',{name:'Inventory',exact:true}).click()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
      await expect(page.getByRole('dialog',{name:'Inventory',exact:true})).toBeVisible()
    }finally{await context.close()}
  })
}
