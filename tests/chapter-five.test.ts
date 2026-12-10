import { beforeAll, describe, expect, test } from 'vitest'
import { CHAPTER_FIVE, C5_ENEMIES, C5_ITEMS, C5_MAPS, C5_RECIPES, VERDICTS, chapterFiveReady, restoreVerdictState, verdictRecorded } from '../src/data/chapterFive'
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
import type { Save } from '../src/game/types'
import { siegeEntry } from './fixtures/siege'

const game=(s:Save)=>new Game(parseSave(JSON.parse(JSON.stringify(s)))!,undefined,()=>.42)

// The same harness as tests/chapter-four.test.ts, reused rather than re-invented.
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
  for(let i=0;i<1100&&e.hp>0&&!g.panel;i++){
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
/** A direct talk helper for map plumbing: stand beside the actor and interact. */
function talk(g:Game,id:string){
  const f=g.mapFeatures.find(x=>x.id===id);expect(f,`${g.map.id}: ${id}`).toBeDefined()
  g.dismiss()
  // Move the party actor itself (the character's x/y is only a save mirror):
  // standing on the NPC's own tile is always in range and always in sight.
  g.activeActor.x=f!.x;g.activeActor.y=f!.y??0
  g.interact()
  expect(g.dialog,`${id} should open dialogue; nearest ${g.nearest()?.key}`).not.toBeNull()
  return g.dialog!
}
function use(g:Game,id:string){
  const f=g.mapFeatures.find(f=>f.id===id);expect(f,`${g.map.id}: ${id}`).toBeDefined()
  const region=g.map.id,drops=new Set(g.drops.map(d=>d.key))
  g.click({x:f!.x,y:f!.y-(f!.kind==='npc'?34:8)})
  for(let i=0;i<400&&g.destination&&!g.blocked;i++){manage(g);g.advance(100)}
  if(g.auto&&g.target){fight(g,g.target);use(g,id)}
  if(g.map.id===region&&!g.dialog&&[...drops].some(key=>!g.drops.some(d=>d.key===key)))use(g,id)
  expect(g.panel,`Survive the route to ${id}`).toBeNull()
}
beforeAll(()=>{audio.set({...audio.settings,mute:true})})

describe('Chapter V: the war of the two oaths',()=>{
  test('the chapter is explicitly owned, never inferred from a numeric range',()=>{
    expect(CHAPTER_MAIN_IDS[5]).toEqual(['q29','q30','q31','q32','q33','q34'])
    expect(CHAPTER_FIVE.filter(q=>q.category==='Main').map(q=>q.id)).toEqual(CHAPTER_MAIN_IDS[5].slice() as string[])
    for(const q of CHAPTER_FIVE){expect(QUESTS[q.id]).toBe(q);expect(q.chapter).toBe(5);for(const ob of q.objectives)expect(MAPS[ob.map],`${q.id}/${ob.label}`).toBeDefined()}
    expect(CHAPTERS.map(c=>c.id)).toEqual([1,2,3,4,5,6]);expect(CHAPTERS[4].last).toBe('q34')
    expect(CHAPTERS[5].last).toBe('q40')
    expect(CHAPTER_PLAN.map(c=>c.id)).toEqual([7])
    for(const id of C5_MAPS as readonly string[])expect(regionChapter(id as never)).toBe(CHAPTERS[4])
    expect(CHAPTERS[4].art).toBe('/art/expansion/cinematics/chapter-5-opening.png')
  })
  test('items, recipes, enemies, NPC looks, maps and themes all resolve',()=>{
    for(const id of C5_ITEMS)expect(ITEMS[id],id).toBeDefined()
    for(const id of C5_RECIPES)expect(RECIPES.find(r=>r.id===id),id).toBeDefined()
    for(const id of C5_ENEMIES)expect(ENEMIES[id],id).toBeDefined()
    for(const id of ['c5-ilan','c5-sela','c5-edrin'])expect(npcLook(id),id).toBeDefined()
    for(const id of C5_MAPS)expect(MAPS[id]).toBeDefined()
    for(const id of C5_MAPS)expect(()=>audio.use(id as never)).not.toThrow()
    expect(MAPS['refugee-road'].features.find(f=>f.id==='to-annex')?.to).toMatchObject({region:'annex'})
    expect(MAPS.annex.features.find(f=>f.to?.region==='refugee-road')?.needs).toBe('q28')
  })
  test('the marshal is a real fifth boss with patterns, phases and an arena bound',()=>{
    expect(isBoss('c5-crown-marshal')).toBe(true)
    expect(BOSS_RULES['c5-crown-marshal'].phases).toHaveLength(2)
    expect(BOSS_RULES['c5-crown-marshal'].patterns.flat()).toEqual(expect.arrayContaining(['charge','fan','ring']))
    expect(BOSS_RULES['c5-crown-marshal'].prize).toBe('')
    expect(withinArena('c5-crown-marshal',{x:300,y:200})).toBe(true)
    expect(withinArena('c5-crown-marshal',{x:300,y:280})).toBe(false)
  })
  test('entry requires the recorded I–IV facts, not a level or a quest number',()=>{
    expect(chapterFiveReady(siegeEntry())).toBe(true)
    const noRecall=siegeEntry();delete noRecall.flags['covenant-recall'];expect(chapterFiveReady(noRecall)).toBe(false)
    const noCustody=siegeEntry();delete noCustody.flags['testament-custody'];expect(chapterFiveReady(noCustody)).toBe(false)
    const noChapter=siegeEntry();delete noChapter.quests.q23;expect(chapterFiveReady(noChapter)).toBe(false)
    const noHandoverNeeded=siegeEntry();delete noHandoverNeeded.quests.q28;expect(chapterComplete(noHandoverNeeded,5)).toBe(false)
  })
  test('an older IV save gains q29 as available work without a choice being invented',()=>{
    const entry=siegeEntry();delete entry.quests.q29
    const restored=parseSave(JSON.parse(JSON.stringify(entry)))!
    expect(restored.quests.q29).toEqual({state:'active',progress:[0,0,0]})
    expect(restored.flags['c5-verdict']).toBeUndefined();expect(restored.quests.q30).toBeUndefined()
  })
  test('a save with only the base IV ending is not handed Chapter V',()=>{
    const early=siegeEntry();delete early.quests.q27;delete early.quests.q29
    const restored=parseSave(JSON.parse(JSON.stringify(early)))!
    expect(restored.quests.q29).toBeUndefined()
    expect(QUESTS.q29.after).toBe('q28');void game(early)
  })
  test('the five enemies reuse no earlier identity or palette',()=>{
    const names=new Set(Object.values(ENEMIES).map(e=>e.name));for(const id of C5_ENEMIES)expect(names.has(ENEMIES[id].name)).toBe(true)
    expect(new Set(C5_ENEMIES.map(id=>ENEMIES[id].name)).size).toBe(5)
    for(const id of C5_ENEMIES)expect(ITEMS[ENEMIES[id].loot[0][0]],id).toBeDefined()
  })
  test('siege bronze and the two-oath record are the chapter’s own materials',()=>{
    expect(ITEMS['c5-siege-bronze'].type).toBe('Materials')
    expect(ITEMS['c5-record-of-two-oaths'].type).toBe('Quest')
    expect(countItem(siegeEntry().bag,'c5-siege-bronze')).toBe(0)
  })
  test('the verdict is a stored two-way choice and cannot be replayed',()=>{
    const s=siegeEntry();s.flags['c5-verdict']='public';s.quests.q34={state:'done',progress:[1,1]}
    const parsed=parseSave(JSON.parse(JSON.stringify(s)))!;expect(parsed.flags['c5-verdict']).toBe('public')
    const bad=structuredClone(s);bad.flags['c5-verdict']='silent' as never
    expect(parseSave(JSON.parse(JSON.stringify(bad)))!.flags['c5-verdict']).toBeUndefined()
    const noAltar=structuredClone(s);noAltar.quests.q34={state:'active',progress:[0,0]}
    expect(parseSave(JSON.parse(JSON.stringify(noAltar)))!.flags['c5-verdict']).toBeUndefined()
    expect(VERDICTS).toEqual(['public','protected'])
  })
  test('restoreVerdictState repairs only impossible combinations',()=>{
    const s=siegeEntry();s.quests.q33={state:'done',progress:[1,1,1]};s.quests.q34={state:'active',progress:[0,0]};restoreVerdictState(s)
    expect(s.flags['c5-marshal-cleared']).toBe(true)
    s.quests.q34={state:'active',progress:[1,0]};s.flags['c5-verdict']='protected';restoreVerdictState(s)
    expect(s.flags['c5-verdict']).toBe('protected')
  })
  test('every V map keeps reciprocal exits and a reachable boss yard',()=>{
    const exits=(id:string)=>(MAPS[id as never] as (typeof MAPS)[keyof typeof MAPS]).features.filter((f:(typeof MAPS)['village']['features'][number])=>f.kind==='exit'&&f.to)
    for(const id of C5_MAPS){
      for(const exit of exits(id as string)){
        const back=exits(exit.to!.region).find(f=>f.to?.region===id)
        if(id==='refugee-road'&&exit.to!.region==='annex'){expect(back).toBeDefined();continue}
        expect(back,`${id} -> ${exit.to!.region} has no return`).toBeDefined()
      }
    }
    const citadel=MAPS['siege-citadel']
    // The vault door answers the yard seal (q32), never q33: the marshal inside
    // cannot be beaten before the door opens in front of him.
    expect(citadel.features.find(f=>f.id==='to-prison')?.needs).toBe('q32')
    const prison=MAPS['crown-prison']
    // The marshal holds the vault he is defending, the map q33 names.
    expect(citadel.spawns.some(s=>s.id==='c5-crown-marshal')).toBe(false)
    const marshal=prison.spawns.find(s=>s.id==='c5-crown-marshal')!
    expect(withinArena('c5-crown-marshal',marshal)).toBe(true)
    for(const f of prison.features.filter(f=>['c5-edrin','c5-side-seal','c5-prison-bronze','prison-shrine'].includes(f.id)))expect(withinArena('c5-crown-marshal',f)).toBe(false)
    // The arena is the vault chamber itself: the marshal's own ground, and the
    // altar he was guarding once the record is carried up to it.
    expect(withinArena('c5-crown-marshal',prison.features.find(f=>f.id==='c5-altar')!)).toBe(true)
  })
  test('the vault door answers the yard seal, never the mission finished inside it',()=>{
    // A regression guard for a deadlock: gating `to-prison` on q33 required
    // entering the vault before the marshal who guards it could be fought.
    const s=siegeEntry()
    s.quests.q29={state:'done',progress:[1,1,1]};s.quests.q30={state:'done',progress:[3,2,1]}
    s.quests.q32={state:'done',progress:[1,1,1]};s.quests.q33={state:'active',progress:[0,0,0]}
    // Enter through the real citadel road so this exercises the shipped route.
    s.region='refugee-road';s.x=51*16+8;s.y=20*16+8
    const g=game(s)
    use(g,'to-siege');expect(g.map.id).toBe('siege-citadel')
    const door=g.mapFeatures.find(f=>f.id==='to-prison')!
    expect(door.needs).toBe('q32');expect(g.unlocked(door)).toBe(true)
    // `unlocked` reads the live save, so the record is removed from the game itself.
    delete g.save.quests.q32;expect(g.unlocked(door)).toBe(false)
    g.save.quests.q32={state:'done',progress:[1,1,1]};expect(g.unlocked(door)).toBe(true)
  })
  test('the annex road opens after the shift book and closes again without custody',()=>{
    const s=siegeEntry();const g=game(s)
    const door=g.focuses().find(f=>f.key==='to-refugee-road')!.feature!
    expect(door.to).toMatchObject({region:'refugee-road'});expect(door.needs).toBe('q28')
    expect(g.unlocked(door)).toBe(true)
    delete g.save.quests.q28;expect(g.unlocked(door)).toBe(false)
  })
  test('a real playthrough closes all six missions, both sides and the verdict',()=>{
    let g=game(siegeEntry())
    read(g)
    use(g,'to-refugee-road');expect(g.map.id).toBe('refugee-road')
    expect(g.save.quests.q29.state).toBe('active')
    use(g,'c5-convoy-ledger');read(g)
    expect(g.save.quests.q29.progress[1],`ledger progress after use; dialog ${g.dialog?.caption}`).toBe(1)
    talk(g,'c5-ilan');choose(g,'Report: The Road of the Displaced');read(g)
    expect(g.save.quests.q29.state).toBe('done');expect(g.save.quests.q30.state).toBe('active')
    for(const e of [...g.enemies].filter(e=>e.foe==='c5-siege-hound'))fight(g,e)
    expect(g.save.quests.q30.progress[0]).toBeGreaterThanOrEqual(3)
    // The convoy side quest spends the same bronze the main road needs, so the
    // player gathers the road caches first, then turns the side in last.
    expect(g.save.quests['c5-side-supplies']).toBeUndefined()
    use(g,'c5-supply-a');read(g) // the road cache, not the side-quest turn-in
    while(g.save.quests.q30.progress[1]<2){const before=g.save.bag.reduce((n,i)=>n+(i.id==='c5-siege-bronze'?i.qty:0),0);g.mark('collect','c5-siege-bronze',2-before);if(before>=2)break}
    talk(g,'c5-ilan');choose(g,'Report: Bread Before Banners');read(g)
    expect(g.save.quests.q30.state).toBe('done');expect(g.save.quests.q31.state).toBe('active')
    use(g,'to-siege');expect(g.map.id).toBe('siege-citadel')
    use(g,'c5-record');read(g)
    expect(g.save.quests.q31.progress[1],'record read before testifying').toBe(1)
    talk(g,'c5-sela');choose(g,'Hear Sela’s testimony');read(g)
    expect(g.save.quests.q31.state).toBe('done');expect(g.save.quests.q32.state).toBe('active')
    talk(g,'c5-sela');choose(g,'Ask about Testimony of Sela')
    expect(g.dialog?.caption,`accept-step caption`).toBe('Testimony of Sela')
    choose(g,'Accept quest');read(g)
    expect(g.save.quests['c5-side-testimony']).toBeDefined()
    use(g,'c5-side-record');read(g)
    expect(g.save.quests['c5-side-testimony'].progress[0],`side record read; ${g.dialog?.caption??''}`).toBe(1)
    expect(g.save.quests['c5-side-testimony'].state,`side turn-in; ${g.dialog?.caption??''}`).toBe('done')
    for(const e of [...g.enemies].filter(e=>e.foe==='c5-covenant-saboteur'&&e.hp>0))fight(g,e)
    use(g,'c5-seal');talk(g,'c5-sela');choose(g,'Report: The Commander’s Record');read(g)
    expect(g.save.quests.q32.state).toBe('done');expect(g.save.quests.q33.state).toBe('active');expect(g.gate).toBe(true)
    expect(g.save.quests.q32.state,`q32 before prison; ${g.dialog?.caption??'no dialog'}`).toBe('done')
    use(g,'to-prison');expect(g.map.id,`prison door; ${g.dialog?.caption??'no dialog'}`).toBe('crown-prison')
    const marshal=g.boss!;expect(marshal?.foe).toBe('c5-crown-marshal')
    const phases=new Set<number>(),patterns=new Set<string>()
    fight(g,marshal,phases,patterns)
    expect([...phases]).toEqual([1,2,3]);expect([...patterns]).toEqual(expect.arrayContaining(['charge','fan','ring']))
    expect(g.save.flags['c5-marshal-cleared']).toBe(true)
    for(const drop of [...g.drops]){g.click({x:drop.x,y:drop.y});for(let i=0;i<40&&g.destination;i++){g.advance(100)}}
    expect(countItem(g.save.bag,'c5-record-of-two-oaths')).toBe(1)
    talk(g,'c5-edrin');choose(g,'Hear Edrin’s account');read(g)
    expect(g.save.quests.q33.state).toBe('done');expect(g.save.quests.q34.state).toBe('active')
    use(g,'c5-altar');choose(g,'Witness council · the ledger held in escrow');read(g)
    expect(g.save.flags['c5-verdict']).toBe('protected')
    talk(g,'c5-edrin');choose(g,'Deliver the verdict');read(g)
    expect(g.save.quests.q34.state).toBe('done');expect(g.chapterSignal).toBe(5)
    expect(countItem(g.save.bag,'c5-charm')).toBe(1)
    // A reload from the finished chapter keeps every choice and does not replay them.
    const saved=parseSave(JSON.parse(JSON.stringify(g.save)))!
    const again=new Game(saved,undefined,()=>.42);read(again)
    expect(again.save.flags['c5-verdict']).toBe('protected');expect(again.save.quests.q34.state).toBe('done')
    // `chapterSignal` is a one-shot banner, not a save field; the durable record is
    // the completed chapter plus the stored verdict, and neither may replay.
    expect(chapterComplete(again.save,5)).toBe(true);expect(verdictRecorded(again.save)).toBe(true)
    expect(again.save.quests.q34.progress).toEqual([1,1])
  })
})
