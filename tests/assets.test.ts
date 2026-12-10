import { describe, expect, test } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import manifest from '../public/art/redesign/manifest.json'
import { ART, ART_GROUPS, assetDimensions, assetRef, humanAsset, humanFrame, terrainAsset, validateManifest, variantAsset } from '../src/game/assetRegistry'
import { CLASSES } from '../src/game/types'
import { COMPANIONS, SKILLS } from '../src/data/classes'
import { ITEMS } from '../src/data/items'
import { ENEMIES } from '../src/data/enemies'
import { MAPS } from '../src/data/maps'
import { rgbaPng } from './fixtures/png'
import { EFFECT_IDS, SKILL_EFFECTS } from '../src/game/effectArt'
import { STATUS_ART } from '../src/game/statusArt'
import { npcLook } from '../src/data/npcs'
import { SIEGE_CELLS } from '../src/game/siegeArt'
import { MEMORY_CELLS } from '../src/game/memoryArt'

describe('local asset integration contract',()=>{
  test('manifest is valid and every PNG has its declared dimensions',()=>{
    expect(validateManifest(manifest)).toEqual([])
    let count=0
    for(const group of ART_GROUPS)for(const asset of Object.values(ART[group])){
      const path=`public${asset.url}`;expect(existsSync(path),path).toBe(true)
      const bytes=readFileSync(path);expect(bytes.subarray(1,4).toString()).toBe('PNG')
      expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],path).toEqual(assetDimensions(asset));count++
    }
    expect(count).toBe(647)
  })
  test('all hero combinations, enemies, regions and exact item/ability IDs resolve',()=>{
    for(const classId of CLASSES)for(let dye=0;dye<6;dye++)for(let skin=0;skin<4;skin++)for(let style=0;style<2;style++)expect(humanAsset({classId,dye,skin,style})).toBeDefined()
    // A native siege silhouette is still an explicit appearance contract even
    // before its refined atlas is authored (the runtime draws siegeArt directly).
    for(const id of Object.keys(ENEMIES))if(!SIEGE_CELLS[id as keyof typeof SIEGE_CELLS]&&!MEMORY_CELLS[id as keyof typeof MEMORY_CELLS])expect(assetRef('enemy',id),id).toBeDefined()
    for(const id of Object.keys(SIEGE_CELLS))expect(ENEMIES[id as keyof typeof ENEMIES],id).toBeDefined()
    for(const id of Object.keys(MEMORY_CELLS))expect(ENEMIES[id as keyof typeof ENEMIES],id).toBeDefined()
    for(const id of Object.keys(MAPS) as (keyof typeof MAPS)[])expect(terrainAsset(id)).toBeDefined()
    for(const m of Object.values(MAPS))for(const f of m.features)if(f.icon)expect(variantAsset('features',f.icon),`${m.id}/${f.id}`).toBeDefined()
    for(const id of Object.keys(ITEMS))expect(assetRef('items',id)).toBeDefined()
    for(const id of Object.keys(SKILLS))expect(assetRef('skills',id)).toBeDefined()
  })
  test('named appearances and aliases only resolve when all appearance fields match',()=>{
    expect(humanAsset(COMPANIONS.veyra,'veyra-city')?.key).toBe('redesign-human-veyra')
    expect(humanAsset(npcLook('seris-archive'),'seris-archive')?.key).toBe('redesign-human-seris')
    expect(humanAsset({...COMPANIONS.veyra,dye:4},'veyra-city')?.key).toBe('redesign-human-assassin-4-2-1')
    expect(humanAsset({...COMPANIONS.tarek,skin:0},'tarek')?.key).toBe('redesign-human-warrior-3-0-0')
    expect(humanAsset({...COMPANIONS.lyra,style:0},'lyra')?.key).toBe('redesign-human-priest-1-0-0')
  })
  test('directions and poses keep original numeric frame indices and foot anchors',()=>{
    for(const [row,dir] of (['south','west','east','north'] as const).entries())for(let f=0;f<9;f++)expect(humanFrame(dir,f)).toBe(row*9+f)
    expect(humanFrame('east',99)).toBe(26);expect(humanFrame('south',NaN)).toBe(0)
    for(const atlas of Object.values(ART.human))expect(atlas.footPad).toBe(3)
  })
  test('fallbacks are explicit; stateful feature variants never wrap to unlocked',()=>{
    expect(assetRef('enemy','unknown')).toBeUndefined();expect(assetRef('items','__proto__')).toBeUndefined()
    expect(humanAsset({...COMPANIONS.lyra,dye:99})).toBeUndefined()
    expect(variantAsset('features','exit',0)?.key).not.toBe(variantAsset('features','exit',1)?.key)
    expect(variantAsset('features','wheel',0)?.key).not.toBe(variantAsset('features','wheel',1)?.key)
    expect(variantAsset('features','exit',3)).toBeUndefined()
    expect(variantAsset('props','pine',5)?.key).toBe('redesign-props-pine-2')
  })
  test('unsafe paths, wrong frame geometry and unsupported versions are rejected',()=>{
    const changed=structuredClone(manifest)
    changed.human['knight-0-0-0'].url='https://example.com/track.png'
    changed.enemy.warden.frames=8
    changed.features['exit-0'].url='/art/redesign/../bad.png'
    changed.terrain.village.rows.reverse()
    changed.version=2
    expect(validateManifest(changed)).toHaveLength(5)
    expect(validateManifest(null)).not.toHaveLength(0)
  })
})


describe('authored native cells and cosmetic mappings',()=>{
  test('every sprite pose and effect cell contains visible pixels',()=>{
    for(const group of ['human','enemy','effects'] as const)for(const [id,asset] of Object.entries(ART[group])){
      const {width,height,rgba}=rgbaPng(readFileSync(`public${asset.url}`)),[cw,ch]=asset.cell
      for(let y=0;y<height;y+=ch)for(let x=0;x<width;x+=cw){
        let pixels=0
        for(let dy=0;dy<ch;dy++)for(let dx=0;dx<cw;dx++)if(rgba[((y+dy)*width+x+dx)*4+3])pixels++
        expect(pixels,`${group}/${id} cell ${x/cw},${y/ch}`).toBeGreaterThan(4)
      }
    }
  })
  test('new expansion poses have transparent cell margins, including raised weapons and phase silhouettes',()=>{
    for(const asset of [ART.human.oren,ART.enemy.covenantScout,ART.enemy.ashbound,ART.enemy.executioner,ART.human.naima,ART.enemy.sunward,ART.enemy.votive,ART.enemy.inquisitor,ART.enemy['inquisitor-phase-2'],ART.enemy['inquisitor-phase-3'],ART.enemy.frostHound,ART.enemy.iceWraith,ART.enemy.radiantHusk,ART.enemy.prismGuard]){
      const {width,height,rgba}=rgbaPng(readFileSync(`public${asset.url}`)),[cw,ch]=asset.cell
      for(let y=0;y<height;y+=ch)for(let x=0;x<width;x+=cw){
        const alpha=(dx:number,dy:number)=>rgba[((y+dy)*width+x+dx)*4+3]
        for(let dx=0;dx<cw;dx++){expect(alpha(dx,0),`${asset.url} top ${x/cw}`).toBe(0);expect(alpha(dx,ch-1),`${asset.url} bottom ${x/cw}`).toBe(0)}
        for(let dy=0;dy<ch;dy++){expect(alpha(0,dy),`${asset.url} left ${x/cw}`).toBe(0);expect(alpha(cw-1,dy),`${asset.url} right ${x/cw}`).toBe(0)}
      }
    }
  })
  test('all 36 abilities and twelve statuses have explicit art mappings',()=>{
    expect(Object.keys(SKILL_EFFECTS).sort()).toEqual(Object.keys(SKILLS).sort())
    for(const effect of Object.values(SKILL_EFFECTS))expect(EFFECT_IDS).toContain(effect)
    for(const id of EFFECT_IDS)expect(assetRef('effects',id)).toBeDefined()
    expect(Object.keys(STATUS_ART).sort()).toEqual(['poison','burn','bleed','stun','slow','silence','sunder','might','regen','shield','root','veil'].sort())
  })
})
