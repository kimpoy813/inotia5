import { describe, expect, test } from 'vitest'
import { CHAPTERS, ECHOES, isEchoFound, narrativeRecord, regionChapter } from '../src/data/chronicle'
import { CHAPTER_THREE } from '../src/data/chapterThree'
import { ROLES } from '../src/data/classes'
import { MAPS, coord } from '../src/data/maps'
import { QUESTS } from '../src/data/quests'
import { countItem } from '../src/game/inventory'
import { Game, type Actor } from '../src/game/model'
import { distance, pathfind } from '../src/game/navigation'
import { inTelegraph, retreatFrom } from '../src/game/patterns'
import { statsOf } from '../src/game/progression'
import { parseSave } from '../src/game/save'
import type { ClassId } from '../src/game/types'
import { advanceTo } from './fixtures/journeys'
import { northernEntry } from './fixtures/north'

function settle(g:Game){while(g.dialog){if(g.dialog.index===g.dialog.lines.length-1&&g.dialog.choices.length)g.dismiss();else g.next()}}
function choose(g:Game,label:string|RegExp){
  expect(g.dialog,`Expected dialogue: ${label}`).not.toBeNull()
  while(g.dialog&&g.dialog.index<g.dialog.lines.length-1)g.next()
  const option=g.dialog!.choices.find(c=>typeof label==='string'?c.label===label:label.test(c.label))
  expect(option,`Missing ${label} in ${g.dialog?.choices.map(c=>c.label).join(', ')}`).toBeDefined();g.choose(option!)
}
function manage(g:Game){
  if(g.blocked)return
  const stats=statsOf(g.save,g.actor)
  if(g.actor.hp<stats.maxHp*.45&&countItem(g.save.bag,'hp'))g.potion('hp')
  if(g.actor.mp<15&&countItem(g.save.bag,'mp'))g.potion('mp')
}
function fight(g:Game,e:Actor,patterns?:Set<string>,phases?:Set<number>){
  g.selectEnemy(e)
  for(let i=0;i<900&&e.hp>0&&!g.panel;i++){
    phases?.add(e.phase);const w=e.warning,a=g.activeActor
    if(w){patterns?.add(w.pattern);if(!['fan','barrage'].includes(w.pattern)&&w.end-g.time<250&&inTelegraph(w,a,3)&&a.recovery<=g.time){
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
function clear(g:Game){for(const e of [...g.enemies])if(e.hp>0&&!e.summoned)fight(g,e)}
function use(g:Game,id:string){
  const feature=g.mapFeatures.find(f=>f.id===id);expect(feature,`${g.map.id}: ${id}`).toBeDefined()
  const f=feature!
  g.click({x:f.x,y:f.y-(f.kind==='npc'?34:8)})
  for(let i=0;i<300&&g.destination&&!g.blocked;i++){manage(g);g.advance(100)}
  if(g.auto&&g.target){fight(g,g.target);use(g,id)}
  expect(g.panel,`Survive route to ${id}`).toBeNull()
}
function begin(g:Game){use(g,'to-covenant');expect(g.map.id).toBe('covenant');use(g,'oren');choose(g,'Ask about the obsolete cipher');settle(g)}
function evidence(g:Game,trust:'trust'|'distance',hearth=false){
  use(g,'to-training');clear(g)
  use(g,'signature-register');settle(g);use(g,'kill-order')
  choose(g,trust==='trust'?'Keep Veyra beside you; keep the commission':'Set a boundary; refuse her private route');settle(g)
  if(hearth){use(g,'echo-latch');settle(g)}
  use(g,'echo-chalk');settle(g);use(g,'to-witness')
  expect(g.boss).toBeUndefined();expect(g.gate).toBe(false)
  use(g,'echo-footprints');settle(g)
  use(g,'witness-latch');expect(g.dialog?.lines.join(' ')).toContain('back to Oren');settle(g)
  expect(g.gate).toBe(false);use(g,'witness-trail')
}

const routes:[ClassId,'trust'|'distance','verified'|'borrowed','free'|'sealed',boolean,boolean][]=[
  ['knight','trust','verified','free',false,true],
  ['assassin','distance','borrowed','sealed',true,false],
  ['warlock','distance','verified','free',false,false],
  ['priest','distance','verified','free',true,true],
  ['ranger','trust','borrowed','free',true,false],
  ['warrior','trust','verified','sealed',false,false],
]
describe('Chapter III: The Ashen Covenant',()=>{
  test.each(routes)('%s completes real northern quests: %s / %s / %s',(classId,trust,proof,fate,hearth,backed)=>{
    let g=new Game(northernEntry(classId,proof==='borrowed'?'warned':'hidden'),undefined,()=>.42)
    begin(g);expect(g.save.quests.q17.state).toBe('done')
    if(hearth){use(g,'oren');choose(g,'Ask about A Door with Two Hinges');choose(g,'Accept quest')}
    evidence(g,trust,hearth)
    expect(g.save.quests.q18.state).toBe('done');expect(g.save.quests.q19.state).toBe('ready')
    expect(g.mapFeatures.some(f=>f.id==='covenant-side-stair')).toBe(trust==='trust')
    if(hearth){use(g,'oren');choose(g,'Report: A Door with Two Hinges');settle(g);expect(countItem(g.save.bag,'hearthpin')).toBe(1)}
    use(g,'oren');choose(g,`Report: ${QUESTS.q19.title}`)
    choose(g,proof==='verified'?'Correct the account with the physical evidence':'Use the shrine’s memory; wake the old sentry');settle(g)
    expect(g.save.quests.q20.state).toBe('active')
    use(g,trust==='trust'?'covenant-side-stair':'to-training');clear(g);use(g,'to-witness')
    expect(g.enemies.filter(e=>!e.summoned&&e.foe==='ashbound')).toHaveLength(proof==='borrowed'?1:0)
    use(g,'witness-shrine');use(g,'witness-latch');expect(g.gate).toBe(true)
    const boss=g.boss!;expect(boss.foe).toBe('executioner')
    const patterns=new Set<string>(),phases=new Set<number>();fight(g,boss,patterns,phases)
    // A ranged burst may advance phase I before the first close cleave. Phase III still resolves.
    expect([...phases]).toEqual([1,2,3]);expect(patterns.has('spikes')).toBe(true)
    expect(g.save.quests.q20.progress).toEqual([1,0]);expect(g.save.flags['executioner-cleared']).toBe(true)
    // Restore between the fight and the brazier: no respawn, fake clapper or duplicate rewards.
    g=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!,undefined,()=>.42)
    expect(g.boss).toBeUndefined();expect(g.drops.every(d=>!d.stack||d.stack.id.length>0)).toBe(true)
    use(g,'unbinding-brazier');expect(g.save.quests.q20.state).toBe('done');expect(g.dialog?.lines.join(' ')).toContain('I did not agree to be kept');settle(g)
    expect(countItem(g.save.bag,'oathsteel')).toBe(1)
    use(g,'witness-trail');use(g,'oren');choose(g,'Decide how to carry the testimony')
    choose(g,fate==='free'?'Leave his testimony voluntary and correctable':'Seal the winter account into a binding writ')
    expect(g.chapterSignal).toBe(false);expect(g.save.flags['covenant-witness']).toBe(fate);expect(g.save.flags['witness-backed']).toBe(backed)
    expect(g.dialog?.caption).toContain('Northern testimony');expect(g.save.quests.q27).toEqual({state:'active',progress:[0,0,0]});expect(g.save.tracked).toBe('q27');settle(g)
    const restored=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!)
    expect(restored.main?.id).toBe('q22');expect(restored.save.quests.q22.progress).toEqual([0,0,0])
    for(const id of ['q17','q18','q19','q20','q21'])expect(restored.save.quests[id].state,id).toBe('done')
    expect(countItem(restored.save.bag,fate==='free'?'free-witness':'sealed-writ')).toBe(1)
    const text=JSON.stringify(narrativeRecord(restored.save));expect(text).toContain('Chapter IV');expect(text).toContain(backed?'freely signed':fate==='sealed'?'official writ':'has not signed')
    use(restored,'oren');expect(restored.dialog?.choices.some(c=>/Decide|Report/.test(c.label))).toBe(false)
    expect(countItem(restored.save.bag,fate==='free'?'free-witness':'sealed-writ')).toBe(1)
  })
  test('the executioner’s committed cleave damages its warning, not a sidestepped target',()=>{
    for(const leave of [false,true]){
      const s=advanceTo(northernEntry(),19);s.region='witness';Object.assign(s,coord(28,18));s.active=[];s.flags['witness-gate']=true
      const g=new Game(s,undefined,()=>.42),boss=g.boss!,before=g.actor.hp
      for(let i=0;i<20&&!boss.warning;i++)g.advance(100)
      expect(boss.warning?.pattern).toBe('sweep');expect(inTelegraph(boss.warning!,g.activeActor)).toBe(true)
      if(leave)g.setKeyboard(-1,0)
      for(let i=0;i<11;i++)g.advance(100)
      g.setKeyboard(0,0)
      if(leave)expect(g.actor.hp).toBe(before);else expect(g.actor.hp).toBeLessThan(before)
    }
  })
  test('a v1 Chapter II ending acquires q17 exactly once without inventing a decision',()=>{
    const old=northernEntry();delete old.quests.q17;old.tracked='q16'
    const parsed=parseSave(JSON.parse(JSON.stringify(old)))!
    expect(parsed.version).toBe(1);expect(parsed.quests.q17).toEqual({state:'active',progress:[0,0]});expect(parsed.tracked).toBe('q17')
    const g=new Game(parsed);expect(g.save.quests.q17.progress).toEqual([0,0]);expect(g.save.flags['covenant-trust']).toBeUndefined()
    expect(g.save.flags['covenant-proof']).toBeUndefined();expect(g.save.flags['covenant-witness']).toBeUndefined()
    expect(parseSave(g.save)?.quests.q17).toEqual(g.save.quests.q17)
    const side=northernEntry();delete side.quests.q17;side.tracked='side-watch';side.quests['side-watch']={state:'active',progress:[0,0]}
    expect(parseSave(side)?.tracked).toBe('side-watch')
  })
  test('order comparison, dismiss/reopen and reload cannot silently commit trust',()=>{
    const g=new Game(northernEntry(),undefined,()=>.42);begin(g);use(g,'to-training');clear(g)
    use(g,'kill-order');expect(g.dialog?.lines.join(' ')).toContain('signature register');settle(g)
    expect(g.save.quests.q18.progress).toEqual([0,0])
    use(g,'signature-register');settle(g);use(g,'kill-order');settle(g)
    expect(g.save.flags['covenant-trust']).toBeUndefined();expect(g.save.quests.q18.state).toBe('active')
    const reload=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!,undefined,()=>.42)
    use(reload,'kill-order');choose(reload,'Set a boundary; refuse her private route');settle(reload)
    expect(reload.save.quests.q18.state).toBe('done');expect(countItem(reload.save.bag,'covenant-key')).toBe(1)
    use(reload,'kill-order');expect(reload.dialog?.choices).toEqual([]);expect(countItem(reload.save.bag,'covenant-key')).toBe(1)
  })
  test('physical shrine gate, chapter exit and conditional route match actual progression',()=>{
    const north=MAPS.capital.features.filter(f=>f.id==='to-covenant');expect(north).toHaveLength(1);expect(north[0].needs).toBe('q16')
    const s=northernEntry();delete s.quests.q16;delete s.quests.q17
    const locked=new Game(s);expect(locked.unlocked(north[0])).toBe(false)
    const shrine=MAPS.witness,entry=coord(26,35),arena=coord(26,18)
    expect(pathfind(shrine,entry,arena,false)).toHaveLength(0);expect(pathfind(shrine,entry,arena,true).length).toBeGreaterThan(0)
    for(const id of ['covenant','training','witness'] as const)expect(regionChapter(id)).toBe(CHAPTERS[2])
    for(const q of CHAPTER_THREE){expect(q.chapter).toBe(3);for(const o of q.objectives)expect(MAPS[o.map]).toBeDefined()}
    expect(MAPS.covenant.features.some(f=>f.to?.region as string==='sanctuary')).toBe(false)
  })
  test('chapter-specific discoveries are not leaked into a pre-north save',()=>{
    const s=northernEntry();expect(ECHOES.filter(e=>isEchoFound(s,e.id)&&e.region==='training')).toEqual([])
    const text=JSON.stringify(narrativeRecord(s));expect(text).not.toContain('termination');expect(text).not.toContain('Hadrik');expect(text).not.toContain('winter memory')
    s.flags['covenant-trust']='unsupported';s.flags['covenant-proof']='wrong';s.flags['covenant-witness']='invented'
    const parsed=parseSave(s)!;for(const flag of ['covenant-trust','covenant-proof','covenant-witness'])expect(parsed.flags[flag]).toBeUndefined()
  })
})
