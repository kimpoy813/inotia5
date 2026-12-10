/* Explicit art-authoring tool, never part of a normal build. Output defaults to ignored art-drafts/. */
import { chromium } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
const apply=process.argv.includes('--apply')
const group=process.argv.find(s=>s.startsWith('--group='))?.slice(8)
const only=process.argv.find(s=>s.startsWith('--only='))?.slice(7).split(',')
const output=resolve(apply?'public/art/redesign':'art-drafts/refined')
const manifest=JSON.parse(await readFile(new URL('../public/art/redesign/manifest.json',import.meta.url),'utf8'))
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--disable-webgl']})
try {
  const page=await browser.newPage()
  await page.goto(process.env.ECLIPSE_ART_URL??'http://127.0.0.1:5173')
  const results=await page.evaluate(async({manifest,group,only})=>{
    const {humanAtlas}=await import('/src/game/peopleArt.ts')
    const {enemyAtlas,propTexture,featureTexture,groundTexture}=await import('/src/game/pixels.ts')
    const {npcLook}=await import('/src/data/npcs.ts')
    const {MAPS}=await import('/src/data/maps.ts')
    const {itemIconTexture,skillIconTexture}=await import('/src/game/itemArt.ts')
    const {effectAtlas}=await import('/src/game/effectArt.ts')
    const base=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src='/art/commons/terrain.png'})
    const results=[]
    for(const [kind,entries] of Object.entries(manifest)) {
      if(group&&kind!==group)continue
      if(!['human','enemy','terrain','props','features','items','skills','effects'].includes(kind))continue
      for(const [key,def] of Object.entries(entries)){
        if(only&&!only.includes(key))continue
        let canvas
        if(kind==='human'){
          const named=npcLook(key),parts=key.split('-'),look=named??{classId:parts[0],dye:+parts[1],skin:+parts[2],style:+parts[3]}
          canvas=humanAtlas(look.classId,look.dye,look.skin,look.style,named?key:undefined)
        }else if(kind==='enemy'){const phase=key.match(/^(inquisitor)-phase-([23])$/);canvas=enemyAtlas(phase?phase[1]:key,phase?+phase[2]:1).a}
        else if(kind==='props'){
          const p=key.lastIndexOf('-'),name=key.slice(0,p),variant=+key.slice(p+1)
          canvas=propTexture(name,variant,['shelf','lift'].includes(name)?'archive':['bell','organ'].includes(name)?'bellvault':['balcony','wardhall'].includes(name)?'capital':'village')
        }else if(kind==='features'){
          const p=key.lastIndexOf('-');canvas=featureTexture(key.slice(0,p),+key.slice(p+1))
        }else if(kind==='items')canvas=itemIconTexture(key)
        else if(kind==='skills')canvas=skillIconTexture(key)
        else if(kind==='effects')canvas=effectAtlas(key)
        else if(kind==='terrain'){
          canvas=document.createElement('canvas');canvas.width=80;canvas.height=208
          const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false
          for(const [i,ground] of def.rows.entries()){
            // Homogeneous neighbors avoid baking false shorelines into an atlas swatch.
            const m={...MAPS[key],w:7,h:3,tiles:Array(21).fill(ground)}
            ctx.drawImage(groundTexture(m,1,1,5,1,base),0,i*16)
          }
        }
        results.push({path:def.url.replace('/art/redesign/',''),png:canvas.toDataURL('image/png').split(',')[1]})
      }
    }
    return results
  },{manifest,group,only})
  for(const {path,png} of results){const dest=resolve(output,path);if(!dest.startsWith(output+'/'))throw new Error('Invalid path');await mkdir(dirname(dest),{recursive:true});await writeFile(dest,Buffer.from(png,'base64'))}
  console.log(`${results.length} native atlases written to ${output}. ${apply?'Applied explicitly.':'Review these before applying with --apply.'}`)
}finally{await browser.close()}
