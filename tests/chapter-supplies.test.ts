import { afterAll, describe, expect, test } from 'vitest'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { SUPPORT_ENEMIES, SUPPORT_FEATURES, SUPPORT_QUESTS, SUPPORT_RECIPES, SUPPORT_SPAWNS, SUPPLY_ITEMS } from '../src/data/chapterSupplies'
import { narrativeRecord } from '../src/data/chronicle'
import { ENEMIES } from '../src/data/enemies'
import { ITEMS, RECIPES } from '../src/data/items'
import { MAPS, coord } from '../src/data/maps'
import { QUEST_LIST, QUESTS } from '../src/data/quests'
import { ART } from '../src/game/assetRegistry'
import { CAPACITY, MAX_STACK, countItem, craft } from '../src/game/inventory'
import { Game } from '../src/game/model'
import { distance, open, pathfind } from '../src/game/navigation'
import { parseSave } from '../src/game/save'
import { CLASSES, type CompanionId } from '../src/game/types'
import { legacyFourthEnd } from './fixtures/aftermath'
import { rgbaPng } from './fixtures/png'
import { clear, choose, read, use } from './fixtures/simulation'
import { suppliesEntry } from './fixtures/supplies'

const quest3='c3-side-testimony',quest4='c4-side-testimony'
const solution3='Count six nights from the issue date',solution4='Use cool light across the paper'
const mistakes3='Treat the missing return stamp as desertion',mistakes4='Concentrate the hot beam on the erasure'
const reload=(g:Game)=>new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!,undefined,()=>.42)
function accept(g:Game,chapter:3|4){
  const q=QUESTS[chapter===3?quest3:quest4]
  use(g,q.giver!);choose(g,`Ask about ${q.title}`);choose(g,'Accept quest')
}
function collected(g:Game,id:string,qty:number){
  const feature=g.mapFeatures.find(f=>f.id===id)!,before=countItem(g.save.bag,feature.item!)
  use(g,id)
  expect(g.save.flags[`taken:${id}`],id).toBe(true)
  expect(countItem(g.save.bag,feature.item!),id).toBeGreaterThanOrEqual(before+qty)
}
const pairs=[['tarek','lyra'],['tarek','veyra'],['lyra','veyra']] as const
const configurations=CLASSES.flatMap(classId=>(['Story','Adventure','Veteran'] as const).flatMap(difficulty=>pairs.map(pair=>[classId,difficulty,pair] as const)))
type Sample={chapter:3|4;classId:string;difficulty:string;party:readonly CompanionId[];startingLevel:number;endingLevel:number;seconds:number;tonics:Record<string,number>;minimumHeroHpPercent:number;fallen:string[]}
const balance:Sample[]=[]
function observe(g:Game,chapter:3|4,party:readonly CompanionId[]){
  if(party.includes('veyra'))g.recruit('veyra')
  for(const id of [...g.save.active])if(!party.includes(id))g.roster(id)
  for(const id of party)if(!g.save.active.includes(id))g.roster(id)
  const sample:Sample={chapter,classId:g.save.hero.classId,difficulty:g.save.settings.difficulty,party,startingLevel:g.save.level,endingLevel:0,seconds:g.save.playtime,tonics:{},minimumHeroHpPercent:100,fallen:[]}
  const watch=(game:Game)=>{
    const potion=game.potion.bind(game),advance=game.advance.bind(game)
    game.potion=id=>{const before=countItem(game.save.bag,id);potion(id);sample.tonics[id]=(sample.tonics[id]??0)+Math.max(0,before-countItem(game.save.bag,id))}
    game.advance=dt=>{
      advance(dt)
      const hero=game.party.find(a=>a.key==='hero')!
      sample.minimumHeroHpPercent=Math.min(sample.minimumHeroHpPercent,100*game.health(hero)/game.maxHealth(hero))
      for(const a of game.party)if(!game.health(a)&&!sample.fallen.includes(a.key))sample.fallen.push(a.key)
    }
    return game
  }
  watch(g)
  return {reload:(game:Game)=>watch(reload(game)),finish:(game:Game)=>{
    sample.endingLevel=game.save.level;sample.seconds=Math.round((game.save.playtime-sample.seconds)*10)/10
    sample.minimumHeroHpPercent=Math.round(sample.minimumHeroHpPercent*10)/10;balance.push(sample)
  }}
}
afterAll(()=>{
  const output=process.env.ECLIPSE_BALANCE_OUT
  if(output){mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify({schema:1,seed:'.42',method:'Prepared post-prerequisite checkpoints; actual optional routes, existing encounters, reloads and crafting. HP sampled after each model advance; not human or frame-rate testing.',expectedJourneys:108,observedJourneys:balance.length,journeys:balance},null,2)+'\n')}
})

describe('optional III–IV testimony and regional supplies',()=>{
  test('all additions are explicit, with no new main identity or replacement geometry',()=>{
    // V added six main and two side missions; VI adds six more main missions.
    expect(QUEST_LIST.filter(q=>q.category==='Main')).toHaveLength(40)
    expect(QUEST_LIST.filter(q=>q.category==='Side')).toHaveLength(12)
    expect(Object.keys(ITEMS)).toHaveLength(75);expect(RECIPES).toHaveLength(14)
    expect(Object.keys(ENEMIES)).toHaveLength(35);expect(Object.keys(MAPS)).toHaveLength(20)
    expect(QUESTS.q29?.chapter).toBe(5);expect(SUPPORT_QUESTS.every(q=>q.chapter===3||q.chapter===4)).toBe(true)
    for(const ids of [SUPPLY_ITEMS,SUPPORT_RECIPES,SUPPORT_ENEMIES,SUPPORT_FEATURES,SUPPORT_SPAWNS])expect(new Set(ids).size).toBe(ids.length)
    const features=Object.values(MAPS).flatMap(m=>m.features),spawns=Object.values(MAPS).flatMap(m=>m.spawns)
    expect(features.filter(f=>(SUPPORT_FEATURES as readonly string[]).includes(f.id))).toHaveLength(16)
    expect(spawns.filter(s=>(SUPPORT_SPAWNS as readonly string[]).includes(s.key))).toHaveLength(7)
    for(const q of SUPPORT_QUESTS){expect(QUESTS[q.id]).toBe(q);expect(q.objectives.map(o=>o.event)).toEqual(['inspect','puzzle']);expect(ITEMS[q.prize!]).toBeDefined()}
    for(const id of SUPPORT_ENEMIES)expect(ENEMIES[id].loot[0][1]).toBe(1)
    for(const f of features)if(f.qty!==undefined)expect(Number.isInteger(f.qty)&&f.qty>0&&f.qty<=MAX_STACK).toBe(true)
  })
  test('all optional locations are actually open and reachable before either boss gate opens',()=>{
    const entries={covenant:coord(6,33),training:coord(5,26),pilgrim:coord(5,28),sanctuary:coord(7,32),annex:coord(29,40)}
    for(const [region,entry] of Object.entries(entries)){
      // Claimed spawns become real enemies at this point; testing them as
      // path targets would wrongly treat a body as closed geometry.
      const spawned=new Set(MAPS[region as keyof typeof entries].spawns.filter(s=>(SUPPORT_SPAWNS as readonly string[]).includes(s.key)).map(s=>s.id))
      const map={...MAPS[region as keyof typeof entries],spawns:MAPS[region as keyof typeof entries].spawns.filter(s=>!spawned.has(s.id))}
      for(const point of map.features.filter(f=>(SUPPORT_FEATURES as readonly string[]).includes(f.id))){
        expect(open(map,point.x,point.y,false,5),`${region}/${point.id}`).toBe(true)
        const route=pathfind(map,entry,point,false)
        expect(route.length,`${region}/${point.id}`).toBeGreaterThan(0)
        expect(distance(route.at(-1)!,point),`${region}/${point.id}`).toBeLessThan(1)
      }
      // Spawn keys themselves sit on open, reachable ground even with their allies present.
      const withAllies={...MAPS[region as keyof typeof entries],spawns:[]}
      for(const point of MAPS[region as keyof typeof entries].spawns.filter(s=>(SUPPORT_SPAWNS as readonly string[]).includes(s.key))){
        expect(open(withAllies,point.x,point.y,false,5),`${region}/${point.id}`).toBe(true)
        expect(pathfind(withAllies,entry,point,false).length,`${region}/${point.id}`).toBeGreaterThan(0)
      }
    }
  })
  test.each(configurations)('%s on %s with %s corrects six unpaid nights through real paths, enemies and choices',(classId,difficulty,pair)=>{
    let g=new Game(suppliesEntry(3,classId,difficulty),undefined,()=>.42)
    const observation=observe(g,3,pair)
    const tracked=g.save.tracked
    expect(g.enemies.some(e=>e.foe==='frostHound')).toBe(false)
    expect(g.mapFeatures.some(f=>f.id==='c3-pay-counter')).toBe(false)
    accept(g,3);expect(g.save.tracked).toBe(tracked)
    expect(g.enemies.filter(e=>e.foe==='frostHound')).toHaveLength(2)
    g.track(quest3);use(g,'c3-pay-counter');expect(g.dialog?.choices).toEqual([]);read(g)
    expect(g.save.quests[quest3].progress).toEqual([0,0])
    clear(g);collected(g,'c3-steel-a',4);collected(g,'c3-ore',2);collected(g,'c3-boots-cache',1)
    use(g,'to-training');clear(g)
    use(g,'c3-winter-ledger');read(g);expect(g.save.quests[quest3].progress).toEqual([1,0])
    collected(g,'c3-steel-b',3);collected(g,'c3-dust',2);collected(g,'c3-hood',1)
    use(g,'training-return')
    expect(g.guidance()?.points).toEqual(MAPS.covenant.features.filter(f=>f.id==='c3-pay-counter'))
    use(g,'c3-pay-counter');choose(g,mistakes3);read(g);expect(g.save.quests[quest3].progress).toEqual([1,0])
    use(g,'c3-pay-counter');choose(g,'Leave the record unchanged for now');g=observation.reload(g)
    expect(g.save.quests[quest3].progress).toEqual([1,0])
    use(g,'c3-pay-counter');choose(g,solution3);read(g);expect(g.save.quests[quest3].state).toBe('ready')
    use(g,'oren');choose(g,`Report: ${QUESTS[quest3].title}`);read(g)
    expect(g.save.quests[quest3].state).toBe('done');expect(countItem(g.save.bag,'c3-gloves')).toBe(1);expect(g.save.flags['echo:c3-pay-correction']).toBe(true)
    const gold=g.save.gold
    use(g,'oren');expect(g.dialog?.choices.some(c=>c.label===`Report: ${QUESTS[quest3].title}`)).toBe(false);read(g)
    expect(g.save.gold).toBe(gold);expect(g.save.quests.q18.progress).toEqual([0,0])
    expect(g.save.flags['covenant-trust']).toBeUndefined();expect(g.save.flags['covenant-proof']).toBeUndefined()
    expect(g.save.flags['covenant-witness']).toBeUndefined();expect(g.save.flags['covenant-recall']).toBeUndefined()
    expect(craft(g.save,'c3-forge')).toContain('not available');expect(craft(g.save,'c3-tailor')).toBeNull()
    expect(countItem(g.save.bag,'c3-coat')).toBe(1)
    g=observation.reload(g);expect(countItem(g.save.bag,'c3-gloves')).toBe(1);expect(g.save.flags['taken:c3-steel-a']).toBe(true)
    expect(g.mapFeatures.some(f=>f.id==='c3-steel-a')).toBe(false);expect(JSON.stringify(narrativeRecord(g.save))).toContain('A debt, not a verdict');observation.finish(g)
  })
  test.each(configurations)('%s on %s with %s recovers a chart without rewriting the main sanctuary decisions',(classId,difficulty,pair)=>{
    let g=new Game(suppliesEntry(4,classId,difficulty),undefined,()=>.42)
    const observation=observe(g,4,pair)
    accept(g,4);g.track(quest4);clear(g)
    collected(g,'c4-crystal-a',4);collected(g,'c4-ore',2);collected(g,'c4-boots-cache',1)
    use(g,'to-sanctuary');expect(g.enemies.filter(e=>e.foe==='radiantHusk')).toHaveLength(2);clear(g)
    use(g,'c4-erased-chart');read(g);expect(g.save.quests[quest4].progress).toEqual([1,0])
    collected(g,'c4-dust',2);collected(g,'c4-visor',1);use(g,'to-annex')
    expect(g.gate).toBe(false);expect(g.boss).toBeUndefined();expect(g.enemies.filter(e=>e.foe==='prismGuard')).toHaveLength(1)
    clear(g);collected(g,'c4-crystal-b',3)
    expect(g.guidance()?.points).toEqual(MAPS.annex.features.filter(f=>f.id==='c4-raking-bench'))
    use(g,'c4-raking-bench');choose(g,mistakes4);read(g);expect(g.save.quests[quest4].progress).toEqual([1,0])
    use(g,'c4-raking-bench');read(g);g=observation.reload(g);clear(g)
    expect(g.save.quests[quest4].progress).toEqual([1,0]);use(g,'c4-raking-bench');choose(g,solution4);read(g)
    expect(g.save.quests[quest4].state).toBe('ready');expect(g.gate).toBe(false)
    use(g,'annex-return');use(g,'sanctuary-return');use(g,'naima');choose(g,`Report: ${QUESTS[quest4].title}`);read(g)
    expect(g.save.quests[quest4].state).toBe('done');expect(countItem(g.save.bag,'c4-ring')).toBe(1)
    expect(g.save.quests.q24.progress).toEqual([0,0,0]);expect(g.save.flags['testament-method']).toBeUndefined()
    expect(g.save.flags['testament-custody']).toBeUndefined();expect(g.save.flags['testament-safe']).toBeUndefined()
    expect(g.save.flags['testament-accountable']).toBeUndefined();expect(g.save.flags['covenant-witness']).toBe('free')
    expect(craft(g.save,'c4-forge')).toContain('not available');expect(craft(g.save,'c4-tailor')).toBeNull()
    g=observation.reload(g);expect(countItem(g.save.bag,'c4-coat')).toBe(1);expect(countItem(g.save.bag,'c4-ring')).toBe(1)
    expect(JSON.stringify(narrativeRecord(g.save))).toContain('Not measured');observation.finish(g)
  })
  test('an unretrieved chart, leaving a conversation or an old save never pre-completes a puzzle',()=>{
    const s=suppliesEntry(4);s.region='annex';Object.assign(s,coord(47,36));s.quests[quest4]={state:'active',progress:[0,0]}
    const g=new Game(s,undefined,()=>.42);use(g,'c4-raking-bench');expect(g.dialog?.choices).toEqual([]);expect(JSON.stringify(g.dialog?.lines)).toContain('erased chart');read(g)
    expect(reload(g).save.quests[quest4]).toEqual({state:'active',progress:[0,0]})
    const old=legacyFourthEnd(),restored=new Game(parseSave(old)!)
    expect(restored.save.quests[quest3]).toBeUndefined();expect(restored.save.quests[quest4]).toBeUndefined()
    expect(restored.save.flags['testament-handover']).toBeUndefined()
    use(restored,'naima');expect(restored.dialog?.choices.some(c=>c.label===`Ask about ${QUESTS[quest4].title}`)).toBe(true)
  })
  test('quantity caches are atomic against a nearly full stack, persist once, and credit the whole collection',()=>{
    const s=suppliesEntry(3);Object.assign(s,coord(38,33))
    s.bag=[{id:'c3-froststeel',qty:97,plus:0},...Array.from({length:CAPACITY-1},()=>({id:'iron',qty:1,plus:0}))]
    let g=new Game(s);const before=structuredClone(g.save.bag);use(g,'c3-steel-a')
    expect(g.save.bag).toEqual(before);expect(g.save.flags['taken:c3-steel-a']).toBeUndefined()
    expect(g.trade('sell',1)).toBe(true);collected(g,'c3-steel-a',4)
    expect(countItem(g.save.bag,'c3-froststeel')).toBe(101);expect(g.save.bag.filter(i=>i.id==='c3-froststeel').map(i=>i.qty)).toEqual([99,2])
    g=reload(g);expect(g.mapFeatures.some(f=>f.id==='c3-steel-a')).toBe(false)
    expect(g.trade('sell',1)).toBe(true)
    g.save.quests['side-iron']={state:'active',progress:[0]}
    collected(g,'c3-ore',2);expect(g.save.quests['side-iron']).toEqual({state:'ready',progress:[2]})
    const snapshot=structuredClone(g.save);g.click(MAPS.covenant.features.find(f=>f.id==='c3-ore')!);for(let i=0;i<20;i++)g.advance(100)
    expect(countItem(g.save.bag,'ore')).toBe(countItem(snapshot.bag,'ore'));expect(countItem(reload(g).save.bag,'c3-froststeel')).toBe(101)
  })
  test.each([3,4] as const)('chapter %s has enough fixed stock for both recipes without enemy drops; failed crafting spends nothing',chapter=>{
    const s=legacyFourthEnd();s.bag=[]
    const g=new Game(s),regions=chapter===3?['covenant','training'] as const:['pilgrim','sanctuary','annex'] as const
    // Count one-time, physically reachable stock only, never the repeatable enemy loot.
    for(const region of regions)for(const f of MAPS[region].features)if((SUPPORT_FEATURES as readonly string[]).includes(f.id)&&f.item&&ITEMS[f.item].type==='Materials')g.save.bag.push({id:f.item,qty:f.qty??1,plus:0})
    const recipes=RECIPES.filter(r=>r.id.startsWith(`c${chapter}-`)),cost=recipes.reduce((n,r)=>n+r.gold,0),gold=g.save.gold
    for(const r of recipes)expect(craft(g.save,r.id),r.id).toBeNull()
    expect(g.save.gold).toBe(gold-cost)
    for(const r of recipes)expect(countItem(g.save.bag,r.result)).toBe(1)
    const r=recipes[0],materials=Object.entries(r.needs).map(([id,n])=>({id,qty:n+1,plus:0}))
    g.save.bag=[...materials,...Array.from({length:CAPACITY-materials.length},()=>({id:'iron',qty:1,plus:0}))]
    const before=structuredClone(g.save)
    expect(craft(g.save,r.id)).toContain('full');expect(g.save.gold).toBe(before.gold);expect(g.save.bag).toEqual(before.bag)
    g.save.bag=materials.slice(0,1);const without=structuredClone(g.save.bag)
    expect(craft(g.save,r.id)).toContain('Missing');expect(g.save.bag).toEqual(without);expect(g.save.gold).toBe(before.gold)
    expect(new Game(parseSave(g.save)!).save.bag).toEqual(g.save.bag)
  })
  test.each([3,4] as const)('chapter %s reward survives a full bag, travel and reload without duplicating payment',chapter=>{
    const s=legacyFourthEnd(),q=QUESTS[chapter===3?quest3:quest4],prize=q.prize!
    s.region=chapter===3?'covenant':'pilgrim';Object.assign(s,chapter===3?coord(28,28):coord(25,23))
    s.quests[q.id]={state:'ready',progress:[1,1]};s.bag=Array.from({length:CAPACITY},()=>({id:'iron',qty:1,plus:0}))
    let g=new Game(s,undefined,()=>.42);const gold=g.save.gold
    use(g,q.end);choose(g,`Report: ${q.title}`);read(g)
    expect(g.save.gold).toBe(gold+q.gold);expect(countItem(g.save.bag,prize)).toBe(0)
    expect(g.drops.filter(d=>d.stack?.id===prize)).toHaveLength(1)
    use(g,chapter===3?'to-pilgrim':'pilgrim-return');g=reload(g)
    expect(g.drops.some(d=>d.stack?.id===prize)).toBe(false)
    use(g,chapter===3?'pilgrim-return':'to-pilgrim');g=reload(g)
    expect(g.drops.filter(d=>d.stack?.id===prize)).toHaveLength(1)
    expect(g.trade('sell',0)).toBe(true)
    g.click(g.drops.find(d=>d.stack?.id===prize)!);for(let i=0;i<450&&g.destination&&!g.blocked;i++)g.advance(100)
    expect(countItem(g.save.bag,prize)).toBe(1);expect(g.drops.some(d=>d.stack?.id===prize)).toBe(false)
    const paid=g.save.gold;use(g,q.end);expect(g.dialog?.choices.some(c=>c.label===`Report: ${q.title}`)).toBe(false);read(g)
    expect(g.save.gold).toBe(paid);expect(countItem(reload(g).save.bag,prize)).toBe(1)
  })
  test.each(['knight','warlock'] as const)('Prism Guard braces only the warned front against %s attacks',classId=>{
    function firstHit(side:'front'|'rear'|'unbraced'){
      const s=suppliesEntry(4,classId);s.active=[];s.region='annex';Object.assign(s,coord(47,35.3));s.quests[quest4]={state:'active',progress:[1,0]}
      const g=new Game(s,undefined,()=>.42),e=g.enemies.find(a=>a.foe==='prismGuard')!;g.enemies=[e]
      for(let i=0;i<20&&!e.warning;i++)g.advance(50)
      expect(e.warning?.pattern).toBe('sweep')
      if(side==='rear')Object.assign(g.activeActor,{x:e.x-Math.cos(e.warning!.angle)*21,y:e.y-Math.sin(e.warning!.angle)*21})
      if(side==='unbraced'){e.warning=undefined;e.recovery=g.time+2000}
      const hp=e.hp;g.selectEnemy(e)
      for(let i=0;i<18&&e.hp===hp;i++)g.advance(50)
      expect(e.hp).toBeLessThan(hp)
      return {damage:hp-e.hp,guard:g.visuals.some(v=>v.text==='GUARD')}
    }
    const front=firstHit('front'),rear=firstHit('rear'),free=firstHit('unbraced')
    expect(front.guard).toBe(true);expect(rear.guard).toBe(false);expect(free.guard).toBe(false)
    expect(front.damage).toBeLessThan(rear.damage);expect(rear.damage).toBe(free.damage)
  })
  test('all support icon files are distinct and all nine directional pose cells differ',()=>{
    const hashes=SUPPLY_ITEMS.map(id=>createHash('sha256').update(readFileSync(`public${ART.items[id].url}`)).digest('hex'))
    expect(new Set(hashes).size).toBe(SUPPLY_ITEMS.length)
    for(const id of SUPPORT_ENEMIES){
      const asset=ART.enemy[id],[cw,ch]=asset.cell,{width,rgba}=rgbaPng(readFileSync(`public${asset.url}`))
      for(let row=0;row<2;row++){
        const poses=[]
        for(let frame=0;frame<9;frame++){
          const hash=createHash('sha256')
          for(let dy=0;dy<ch;dy++)hash.update(rgba.subarray(((row*ch+dy)*width+frame*cw)*4,((row*ch+dy)*width+(frame+1)*cw)*4))
          poses.push(hash.digest('hex'))
        }
        expect(new Set(poses).size,`${id}/${row} (structural difference, not human motion approval)`).toBe(9)
      }
    }
  })
})
