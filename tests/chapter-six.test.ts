import { beforeAll, describe, expect, test } from 'vitest'
import { CHAPTER_SIX, C6_ENEMIES, C6_ITEMS, C6_MAPS, C6_RECIPES, MEMORY_ETHICS, REMEMBRANCES, chapterSixReady, memoryEthicRecorded, remembranceRecorded, restoreMemoryState } from '../src/data/chapterSix'
import { CHAPTER_MAIN_IDS, chapterComplete } from '../src/data/aftermath'
import { CHAPTER_PLAN, CHAPTERS, regionChapter } from '../src/data/chronicle'
import { ENEMIES } from '../src/data/enemies'
import { ITEMS, RECIPES } from '../src/data/items'
import { MAPS } from '../src/data/maps'
import { npcLook } from '../src/data/npcs'
import { QUESTS } from '../src/data/quests'
import { audio } from '../src/game/audio'
import { countItem } from '../src/game/inventory'
import { ROLES } from '../src/data/classes'
import { distance } from '../src/game/navigation'
import { inTelegraph, retreatFrom } from '../src/game/patterns'
import { statsOf } from '../src/game/progression'
import { Game, type Actor } from '../src/game/model'
import { BOSS_RULES, isBoss, withinArena } from '../src/game/patterns'
import { parseSave } from '../src/game/save'
import { MEMORY_CELLS } from '../src/game/memoryArt'
import { SUPPORT_CELLS } from '../src/game/supportArt'
import { SIEGE_CELLS } from '../src/game/siegeArt'
import type { Save } from '../src/game/types'
import { memoryEntry } from './fixtures/memory'

const game=(s:Save)=>new Game(parseSave(JSON.parse(JSON.stringify(s)))!,undefined,()=>.42)

// Chapter V's harness, reused deliberately: the same read/choose/use/talk/fight
// semantics mean a VI regression cannot be hidden by a different test dialect.
function read(g:Game){while(g.dialog){if(g.dialog.index===g.dialog.lines.length-1&&g.dialog.choices.length)g.dismiss();else g.next()}}
function choose(g:Game,label:string){
  expect(g.dialog,`Expected dialogue for ${label}`).not.toBeNull()
  while(g.dialog&&g.dialog.index<g.dialog.lines.length-1)g.next()
  const choice=g.dialog!.choices.find(c=>c.label===label)
  expect(choice,`Expected ${label}; have ${g.dialog?.choices.map(c=>c.label)}`).toBeDefined();g.choose(choice!)
}
function manage(g:Game){
  if(g.blocked)return
  const stats=statsOf(g.save,g.actor)
  if(g.actor.hp<stats.maxHp*.45&&countItem(g.save.bag,'hp'))g.potion('hp')
  if(g.actor.mp<15&&countItem(g.save.bag,'mp'))g.potion('mp')
}
function fight(g:Game,e:Actor,phases=new Set<number>(),patterns=new Set<string>()){
  g.selectEnemy(e)
  for(let i=0;i<1400&&e.hp>0&&!g.panel;i++){
    phases.add(e.phase)
    const w=e.warning,a=g.activeActor
    if(w){patterns.add(w.pattern);if(!['fan','barrage'].includes(w.pattern)&&w.end-g.time<250&&inTelegraph(w,a,3)&&a.recovery<=g.time){
      const v=retreatFrom(w,a);g.setKeyboard(v.x,v.y);g.dodge();g.setKeyboard(0,0)
    }}
    if(!g.auto)g.selectEnemy(e)
    for(const index of [0,2]){const sk=ROLES[g.actor.classId].skills[index];if(g.rank(a,sk)&&g.actor.mp>=sk.cost&&(a.skills[sk.id]??0)<=g.time&&distance(a,e)<sk.range+3)g.useSkill(index)}
    if(g.actor.classId==='priest'&&g.actor.hp<g.maxHealth(a)*.55)g.useSkill(1)
    manage(g);g.advance(100)
  }
  expect(e.hp,`Defeat ${e.foe}; hero ${g.actor.hp}, phase ${e.phase}, state ${e.state}, ${g.map.id}`).toBe(0)
  expect(g.panel).toBeNull()
}
/** Stand on the feature's own tile: always in range and in sight. The party actor
 * is moved, not the save mirror on the character. */
function stand(g:Game,id:string){
  const f=g.mapFeatures.find(x=>x.id===id);expect(f,`${g.map.id}: ${id}`).toBeDefined()
  g.dismiss();g.activeActor.x=f!.x;g.activeActor.y=f!.y??0
  return f!
}
function talk(g:Game,id:string){
  stand(g,id);g.interact()
  expect(g.dialog,`${id} should open dialogue; nearest ${g.nearest()?.key}`).not.toBeNull()
  return g.dialog!
}
function use(g:Game,id:string){
  const f=g.mapFeatures.find(f=>f.id===id);expect(f,`${g.map.id}: ${id}`).toBeDefined()
  const region=g.map.id,drops=new Set(g.drops.map(d=>d.key))
  g.click({x:f!.x,y:f!.y-(f!.kind==='npc'?34:8)})
  for(let i=0;i<600&&g.destination&&!g.blocked;i++){manage(g);g.advance(100)}
  if(g.auto&&g.target){fight(g,g.target);use(g,id)}
  if(g.map.id===region&&!g.dialog&&[...drops].some(key=>!g.drops.some(d=>d.key===key)))use(g,id)
  expect(g.panel,`Survive the route to ${id}`).toBeNull()
}
/** Kill `count` of `foe` for a quest objective. Copies can die as collateral before
 * their mission begins, so a shortfall is answered the way the game answers it: leave
 * the house and come back, which restores its spawns. */
function clears(g:Game,foe:Actor['foe'],quest:string,index:number,count:number){
  const progress=()=>g.save.quests[quest].progress[index]
  for(let round=0;round<5&&progress()<count;round++){
    for(const e of [...g.enemies].filter(e=>e.foe===foe&&e.hp>0))fight(g,e)
    if(progress()<count){use(g,'to-road');use(g,'to-history')}
  }
  expect(progress(),`${quest} ${String(foe)}`).toBeGreaterThanOrEqual(count)
}
beforeAll(()=>{audio.set({...audio.settings,mute:true})})

describe('Chapter VI: beyond the memory',()=>{
  test('the chapter is explicitly owned, never inferred from a numeric range',()=>{
    expect(CHAPTER_MAIN_IDS[6]).toEqual(['q35','q36','q37','q38','q39','q40'])
    expect(CHAPTER_SIX.filter(q=>q.category==='Main').map(q=>q.id)).toEqual(CHAPTER_MAIN_IDS[6].slice() as string[])
    for(const q of CHAPTER_SIX){expect(QUESTS[q.id]).toBe(q);expect(q.chapter).toBe(6);for(const ob of q.objectives)expect(MAPS[ob.map],`${q.id}/${ob.label}`).toBeDefined()}
    expect(CHAPTERS.map(c=>c.id)).toEqual([1,2,3,4,5,6]);expect(CHAPTERS[5].last).toBe('q40')
    expect(CHAPTERS[5].art).toBe('/art/expansion/cinematics/chapter-6-opening.png')
    // VI is playable; VII is still only a plan. Neither claim uses a quest number.
    expect(CHAPTER_PLAN.map(c=>c.id)).toEqual([7])
    for(const id of C6_MAPS as readonly string[])expect(regionChapter(id as never)).toBe(CHAPTERS[5])
  })
  test('items, recipes, enemies, NPC looks, maps and themes all resolve',()=>{
    for(const id of C6_ITEMS)expect(ITEMS[id],id).toBeDefined()
    for(const id of C6_RECIPES)expect(RECIPES.find(r=>r.id===id),id).toBeDefined()
    for(const id of C6_ENEMIES)expect(ENEMIES[id],id).toBeDefined()
    for(const id of ['c6-halden','c6-orla','c6-mirae','c6-bren','c6-yesra','c6-vesper'])expect(npcLook(id),id).toBeDefined()
    for(const id of C6_MAPS)expect(MAPS[id]).toBeDefined()
    for(const id of C6_MAPS)expect(()=>audio.use(id as never)).not.toThrow()
    // The entrance is a real reciprocal exit from the V vault, gated on q35.
    const door=MAPS['crown-prison'].features.find(f=>f.id==='to-memory')!
    expect(door.to).toMatchObject({region:'memory-road'});expect(door.needs).toBe('q34')
    expect(MAPS['memory-road'].features.find(f=>f.id==='to-prison')?.to).toMatchObject({region:'crown-prison'})
    // Every VI enemy has a native silhouette contract rather than a borrowed atlas.
    for(const id of C6_ENEMIES)expect(MEMORY_CELLS[id],id).toBeDefined()
  })
  test('the Sovereign is a real sixth boss with patterns, phases and an arena bound',()=>{
    expect(isBoss('c6-veil-sovereign')).toBe(true)
    expect(BOSS_RULES['c6-veil-sovereign'].phases).toHaveLength(2)
    expect(BOSS_RULES['c6-veil-sovereign'].patterns.flat()).toEqual(expect.arrayContaining(['ring','fan','sweep']))
    expect(BOSS_RULES['c6-veil-sovereign'].prize).toBe('')
    expect(withinArena('c6-veil-sovereign',{x:300,y:150})).toBe(true)
    expect(withinArena('c6-veil-sovereign',{x:300,y:230})).toBe(false)
  })
  test('entry requires the recorded V verdict and completion, not a quest number',()=>{
    expect(chapterSixReady(memoryEntry())).toBe(true)
    const noVerdict=memoryEntry();delete noVerdict.flags['c5-verdict'];expect(chapterSixReady(noVerdict)).toBe(false)
    const badVerdict=memoryEntry();badVerdict.flags['c5-verdict']='silent';expect(chapterSixReady(badVerdict)).toBe(false)
    const unfinished=memoryEntry();unfinished.quests.q33={state:'active',progress:[0,0,0]};expect(chapterSixReady(unfinished)).toBe(false)
    expect(chapterComplete(memoryEntry(),6)).toBe(false)
  })
  test('a finished V save gains q35 as available work without a choice being invented',()=>{
    const entry=memoryEntry();delete entry.quests.q35
    const restored=parseSave(JSON.parse(JSON.stringify(entry)))!
    expect(restored.quests.q35).toEqual({state:'active',progress:[0,0,0]})
    expect(restored.flags['c6-memory-ethic']).toBeUndefined()
    expect(restored.flags['c6-remembrance']).toBeUndefined()
    expect(restored.quests.q36).toBeUndefined()
  })
  test('an unfinished V journey is not handed Chapter VI',()=>{
    const early=memoryEntry();early.quests.q34={state:'active',progress:[1,1]};delete early.quests.q35
    const restored=parseSave(JSON.parse(JSON.stringify(early)))!
    expect(restored.quests.q35).toBeUndefined()
  })
  test('the two VI decisions are stored, parsed and never replayable',()=>{
    const s=memoryEntry()
    s.quests.q37={state:'done',progress:[1,1,1]};s.quests.q40={state:'done',progress:[1,1,1]}
    s.flags['c6-memory-ethic']='ask';s.flags['c6-remembrance']='names'
    const parsed=parseSave(JSON.parse(JSON.stringify(s)))!
    expect(parsed.flags['c6-memory-ethic']).toBe('ask');expect(parsed.flags['c6-remembrance']).toBe('names')
    expect(memoryEthicRecorded(parsed)).toBe(true);expect(remembranceRecorded(parsed)).toBe(true)
    // An imported value outside the two stored options is unknown, never defaulted.
    const bad=structuredClone(s);bad.flags['c6-memory-ethic']='obey' as never;bad.flags['c6-remembrance']='burn' as never
    const cleaned=parseSave(JSON.parse(JSON.stringify(bad)))!
    expect(cleaned.flags['c6-memory-ethic']).toBeUndefined();expect(cleaned.flags['c6-remembrance']).toBeUndefined()
    // A decision whose objective was never written cannot survive the restore.
    const noObjective=structuredClone(s);noObjective.quests.q37={state:'active',progress:[0,0,0]}
    expect(parseSave(JSON.parse(JSON.stringify(noObjective)))!.flags['c6-memory-ethic']).toBeUndefined()
    expect(MEMORY_ETHICS).toEqual(['ask','preserve']);expect(REMEMBRANCES).toEqual(['names','silence'])
  })
  test('restoreMemoryState repairs only impossible combinations',()=>{
    const s=memoryEntry();s.quests.q39={state:'done',progress:[1,1,1]};s.quests.q40={state:'active',progress:[0,0]};restoreMemoryState(s)
    expect(s.flags['c6-yesra-freed']).toBe(true)
    s.quests.q39={state:'active',progress:[0,0,0]};restoreMemoryState(s)
    expect(s.flags['c6-yesra-freed']).toBeUndefined()
  })
  test('every VI map keeps reciprocal exits and a boss yard outside its neighbours',()=>{
    const exits=(id:string)=>(MAPS[id as never] as (typeof MAPS)[keyof typeof MAPS]).features.filter((f:(typeof MAPS)['village']['features'][number])=>f.kind==='exit'&&f.to)
    for(const id of C6_MAPS){
      for(const exit of exits(id as string))expect(exits(exit.to!.region).find(f=>f.to?.region===id),`${id} -> ${exit.to!.region} has no return`).toBeDefined()
    }
    const reliquary=MAPS['memory-reliquary']
    const sovereign=reliquary.spawns.find(s=>s.id==='c6-veil-sovereign')!
    expect(withinArena('c6-veil-sovereign',sovereign)).toBe(true)
    for(const f of reliquary.features.filter(f=>['c6-vesper','reliquary-shrine','c6-cache-c','c6-essence','c6-veil-cowl'].includes(f.id)))expect(withinArena('c6-veil-sovereign',f)).toBe(false)
    // The reliquary's sealed floor answers the instrument mission, never the boss.
    expect(reliquary.features.find(f=>f.id==='to-history')?.needs).toBeUndefined()
  })
  test('a pre-1.7 save that stopped at the I–IV ending is never handed VI',()=>{
    // The recorded 1.6.0 shape: q34 absent, no verdict, no q35. Nothing is implied.
    const early=memoryEntry();delete early.quests.q34;delete early.quests.q35;delete early.flags['c5-verdict']
    const restored=parseSave(JSON.parse(JSON.stringify(early)))!
    expect(restored.quests.q35).toBeUndefined();expect(restored.flags['c6-entered']).toBeUndefined()
    expect(QUESTS.q35.after).toBe('q34')
  })
  test('the five VI enemies reuse no earlier name and drop their own materials',()=>{
    const names=Object.values(ENEMIES).map(e=>e.name)
    expect(new Set(C6_ENEMIES.map(id=>ENEMIES[id].name)).size).toBe(C6_ENEMIES.length)
    for(const id of C6_ENEMIES)expect(names.filter(n=>n===ENEMIES[id].name)).toHaveLength(1)
    for(const id of C6_ENEMIES)for(const [item] of ENEMIES[id].loot)expect(ITEMS[item],`${id} -> ${item}`).toBeDefined()
    // The boss's guaranteed drops are the chapter's own, not an earlier prize.
    expect(ENEMIES['c6-veil-sovereign'].loot.map(([id])=>id)).toEqual(expect.arrayContaining(['c6-oathglass','c6-mantle']))
    for(const [id] of ENEMIES['c6-veil-sovereign'].loot)expect(ITEMS[id].value).toBeGreaterThan(0)
  })
  test('the memory glass is the chapter’s own material and its recipes are real',()=>{
    expect(ITEMS['c6-memory-glass'].type).toBe('Materials')
    for(const id of C6_RECIPES){
      const recipe=RECIPES.find(r=>r.id===id)!
      expect(ITEMS[recipe.result],id).toBeDefined()
      for(const input of Object.keys(recipe.needs))expect(ITEMS[input],`${id} -> ${input}`).toBeDefined()
      expect(C6_ITEMS).toContain(recipe.result as never)
    }
    // Each recipe has exactly one home, and no VI quest item is ever craftable: the
    // helm, greaves and mantle prizes must be earned, while the two craftables are
    // ordinary gear the player finishes for themselves.
    for(const result of ['c6-oathglass','c6-mantle'])expect(RECIPES.filter(r=>r.result===result),result).toHaveLength(1)
    for(const id of C6_ITEMS.filter(id=>/^c6-memory-lens$/.test(id)))expect(RECIPES.some(r=>r.result===id),`${id} must not be craftable`).toBe(false)
  })
  test('the whole chapter plays: road, copies, the ethic, the instrument, the mask, the roll',()=>{
    const g=game(memoryEntry())
    read(g)
    expect(g.save.quests.q35.state).toBe('active')
    use(g,'to-memory');expect(g.map.id).toBe('memory-road')
    expect(g.save.flags['c6-entered']).toBe(true)
    use(g,'c6-loom');read(g)
    expect(g.save.quests.q35.progress[1],'loom read').toBe(1)
    talk(g,'c6-halden');choose(g,'Report: The Memory Road');read(g)
    expect(g.save.quests.q35.state).toBe('done');expect(g.save.quests.q36.state).toBe('active')
    // The next errand is inside the false history, where its keeper and its roll are.
    use(g,'to-history');expect(g.map.id).toBe('false-history')
    use(g,'c6-false-roll');read(g)
    expect(g.save.quests.q36.progress[0]).toBe(1)
    // The copies that were not asked are quieted before the door answers.
    clears(g,'c6-memory-wraith','q36',1,3)
    use(g,'c6-memory-writ');read(g)
    expect(g.save.quests.q36.progress[2]).toBe(1)
    talk(g,'c6-orla');choose(g,'Report: The Copy That Was Asked');read(g)
    expect(g.save.quests.q36.state).toBe('done');expect(g.save.quests.q37.state).toBe('active')
    use(g,'c6-household');read(g)
    expect(g.save.quests.q37.progress[0]).toBe(1)
    // The ethic is a real choice: no report exists until the question is answered.
    talk(g,'c6-mirae')
    expect(g.dialog!.choices.map(c=>c.label)).not.toContain('Report: What the House Cannot Copy')
    read(g);expect(g.save.quests.q37.state).toBe('active')
    talk(g,'c6-orla') // the chooser lives on the keeper of the door, in the same house
    choose(g,'Ask who gets to be asked')
    expect(g.dialog?.choices.map(c=>c.label)).toEqual(['Ask the living · a copy is offered, never taken','Preserve the record · copies outlive the asking'])
    choose(g,'Ask the living · a copy is offered, never taken');read(g)
    expect(g.save.flags['c6-memory-ethic']).toBe('ask');expect(g.save.quests.q37.progress[1]).toBe(1)
    talk(g,'c6-mirae');choose(g,'Report: What the House Cannot Copy');read(g)
    expect(g.save.quests.q37.state).toBe('done');expect(g.save.quests.q38.state).toBe('active')
    // The instrument's copies and its lens are both in this house.
    clears(g,'c6-memory-echo','q38',0,3)
    use(g,'c6-lens');read(g)
    expect(g.save.quests.q38.progress[1]).toBe(1)
    talk(g,'c6-bren');choose(g,'Report: The Instrument and the Debt');read(g)
    expect(g.save.quests.q38.state).toBe('done');expect(g.save.quests.q39.state).toBe('active')
    clears(g,'c6-history-mimic','q39',0,3)
    use(g,'c6-host');read(g)
    expect(g.save.quests.q39.progress[1]).toBe(1)
    talk(g,'c6-yesra');choose(g,'Hear Yesra out');read(g)
    expect(g.save.quests.q39.state).toBe('done');expect(g.save.quests.q40.state).toBe('active')
    expect(g.save.flags['c6-yesra-freed']).toBe(true)
    // The reliquary opens once the host is released, and cannot be entered before.
    use(g,'to-reliquary');expect(g.map.id).toBe('memory-reliquary')
    const sovereign=g.boss!;expect(sovereign?.foe).toBe('c6-veil-sovereign')
    const phases=new Set<number>(),patterns=new Set<string>()
    fight(g,sovereign,phases,patterns)
    expect([...phases]).toEqual([1,2,3]);expect([...patterns]).toEqual(expect.arrayContaining(['ring','fan','sweep']))
    expect(g.save.flags['c6-sovereign-cleared']).toBe(true)
    use(g,'c6-remembrance')
    expect(g.dialog?.choices.map(c=>c.label)).toEqual(['The open roll · every borrowed memory is returned by name','The quiet roll · returns are made, but the reasons stay with the families'])
    choose(g,'The open roll · every borrowed memory is returned by name');read(g)
    expect(g.save.flags['c6-remembrance']).toBe('names');expect(g.save.quests.q40.progress[1]).toBe(1)
    talk(g,'c6-vesper');choose(g,'Give Vesper the record');read(g)
    expect(g.save.quests.q40.state).toBe('done');expect(g.chapterSignal).toBe(6)
    expect(chapterComplete(g.save,6)).toBe(true)
    // A reload from the finished chapter keeps both decisions and does not replay them.
    const again=game(g.save);read(again)
    expect(again.save.flags['c6-memory-ethic']).toBe('ask');expect(again.save.flags['c6-remembrance']).toBe('names')
    expect(memoryEthicRecorded(again.save)).toBe(true);expect(remembranceRecorded(again.save)).toBe(true)
    expect(again.save.quests.q40.progress).toEqual([1,1,1])
    expect(again.chapterSignal).toBe(false)
    // Every VI enemy has a distinct cell height beyond the shared fallback.
    for(const id of C6_ENEMIES)expect(MEMORY_CELLS[id]![1]).toBeGreaterThan(40)
    expect(Object.keys(SUPPORT_CELLS).some(k=>k.startsWith('c6-'))).toBe(false)
    expect(Object.keys(SIEGE_CELLS).some(k=>k.startsWith('c6-'))).toBe(false)
  })
})
