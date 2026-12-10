import { describe, expect, test } from 'vitest'
import { CHAPTER_FOUR, RELAY_RETURNS, RELAY_SOURCES, sanctuaryRoute, testamentAccountable, testamentCare, voluntaryWitness } from '../src/data/chapterFour'
import { CHAPTERS, ECHOES, isEchoFound, narrativeRecord, regionChapter } from '../src/data/chronicle'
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
import { testamentEntry, type NorthernAccount } from './fixtures/testament'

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
function clear(g:Game){for(const e of [...g.enemies])if(e.hp>0&&!e.summoned)fight(g,e)}
function use(g:Game,id:string){
  const f=g.mapFeatures.find(f=>f.id===id);expect(f,`${g.map.id}: ${id}`).toBeDefined()
  const region=g.map.id,drops=new Set(g.drops.map(d=>d.key))
  g.click({x:f!.x,y:f!.y-(f!.kind==='npc'?34:8)})
  for(let i=0;i<400&&g.destination&&!g.blocked;i++){manage(g);g.advance(100)}
  if(g.auto&&g.target){fight(g,g.target);use(g,id)}
  // A fallen foe may have dropped loot on a console. Pick it up, then click again.
  if(g.map.id===region&&!g.dialog&&[...drops].some(key=>!g.drops.some(d=>d.key===key)))use(g,id)
  expect(g.panel,`Survive the route to ${id}`).toBeNull()
}
function admit(g:Game){
  use(g,'to-pilgrim');expect(g.map.id).toBe('pilgrim');expect(g.save.quests.q22.progress).toEqual([1,0,0])
  use(g,'admissions-board');read(g);use(g,'naima');choose(g,'Present the northern account');read(g)
  expect(g.save.quests.q22.state).toBe('done')
}
function rounds(g:Game){
  use(g,'naima');choose(g,'Ask about The Last Ordinary Errand');choose(g,'Accept quest')
  clear(g);use(g,'manual-pump');read(g);use(g,'naima');choose(g,'Report: The Last Ordinary Errand');read(g)
  expect(g.save.quests['side-rounds'].state).toBe('done');expect(countItem(g.save.bag,'handlamp')).toBe(1)
}
const cases:[ClassId,NorthernAccount,'relay'|'sever','commons'|'escrow',boolean,boolean,boolean][]=[
  ['knight','signed','relay','commons',false,true,true],
  ['assassin','writ','sever','escrow',true,true,true],
  ['warlock','unsigned','relay','commons',false,true,false],
  ['priest','unsigned','sever','escrow',true,true,true],
  ['ranger','writ','sever','commons',false,false,false],
  ['warrior','signed','relay','escrow',false,true,true],
]
describe('Chapter IV: The Channel’s Testament',()=>{
  test.each(cases)('%s plays the five preserved sanctuary quests: %s account / %s / %s',(classId,account,method,custody,prepared,safe,accountable)=>{
    let g=new Game(testamentEntry(classId,account),undefined,()=>.42)
    admit(g);expect(g.save.flags['sanctuary-route']).toBe(account==='signed'?'witness':account==='writ'?'writ':'service')
    expect(g.mapFeatures.some(f=>f.id==='witness-stair')).toBe(account==='signed')
    if(prepared)rounds(g)
    use(g,account==='signed'?'witness-stair':'to-sanctuary');expect(g.map.id).toBe('sanctuary')
    expect(g.enemies.filter(e=>e.foe==='sunward')).toHaveLength(account==='writ'?2:0)
    clear(g);use(g,'testament-table');expect(g.dialog?.lines.join(' ')).toContain('Read both research letters');read(g)
    use(g,'echo-first-letter');expect(g.dialog?.lines.join(' ')).toContain('the release worked');read(g)
    use(g,'echo-second-letter');read(g);use(g,'testament-table')
    expect(g.dialog?.caption).toContain('Lyra’s refusal');expect(JSON.stringify(g.dialog?.lines)).toContain('my strand is a reference')
    expect(g.save.flags['lyra-refused']).toBe(true);expect(g.save.quests.q23.state).toBe('done');read(g)
    use(g,'to-annex');expect(g.map.id).toBe('annex');expect(g.boss).toBeUndefined();expect(g.gate).toBe(false)
    clear(g);use(g,'source-selector');expect(g.save.flags['relay-source']).toBeUndefined();read(g)
    use(g,'mercy-console');expect(g.dialog?.choices).toEqual([]);read(g)
    use(g,'annex-contract');read(g);use(g,'source-selector');use(g,'return-selector')
    expect(g.save.flags['relay-source']).toBe('ward');expect(g.save.flags['relay-return']).toBe('keeper')
    expect(g.save.quests.q24.progress).toEqual([1,0,0]);expect(g.gate).toBe(false)
    // The partial circuit survives a real parser/constructor round trip, still unfinished.
    g=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!,undefined,()=>.42);clear(g)
    expect(g.save.flags['testament-method']).toBeUndefined();expect(g.save.flags['relay-calibrated']).toBeUndefined()
    use(g,'return-selector');expect(g.save.flags['relay-calibrated']).toBe(true);expect(g.gate).toBe(false)
    use(g,'mercy-console');choose(g,method==='relay'?'Build the patient-controlled relay':'Cut the feed; take the wards dark');read(g)
    expect(g.gate).toBe(true);expect(g.save.quests.q24.state).toBe('done');expect(g.save.quests.q25.progress).toEqual([0,0])
    expect(g.enemies.filter(e=>e.hp>0&&!e.summoned&&e.foe==='votive')).toHaveLength(method==='sever'?1:0)
    use(g,'annex-shrine')
    const boss=g.boss!,phases=new Set<number>(),patterns=new Set<string>();expect(boss.foe).toBe('inquisitor');fight(g,boss,phases,patterns)
    expect([...phases]).toEqual([1,2,3]);expect(patterns.has('spikes')).toBe(true)
    expect(g.save.quests.q25.progress).toEqual([1,0]);expect(g.save.flags['inquisitor-cleared']).toBe(true)
    expect(g.toasts.some(t=>t.text.includes('Last Bell Clapper'))).toBe(false)
    g=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!,undefined,()=>.42)
    expect(g.boss).toBeUndefined();expect(g.drops.every(d=>!d.stack||d.stack.id.length>0)).toBe(true)
    clear(g);use(g,'annex-release');expect(JSON.stringify(g.dialog?.lines)).toContain('Bring the refusal too');read(g)
    expect(countItem(g.save.bag,'release-edge')).toBe(1);expect(g.save.quests.q25.state).toBe('done')
    use(g,'annex-lift');expect(g.map.id).toBe('pilgrim');use(g,'naima');choose(g,'Decide who holds the release instructions')
    choose(g,custody==='commons'?'Publish a commons of release instructions':'Place the protocol in wardkeepers’ escrow')
    expect(g.save.quests.q26.state).toBe('done');expect(g.chapterSignal).toBe(false);expect(g.dialog?.caption).toContain('The sanctuary protocol')
    expect(g.save.flags['testament-safe']).toBe(safe);expect(g.save.flags['testament-accountable']).toBe(accountable)
    expect(g.save.flags['testament-custody']).toBe(custody);expect(g.main?.id).toBe('q27');expect(g.save.quests.q28).toEqual({state:'active',progress:[0,0,0]});expect(g.save.tracked).toBe('q28');read(g)
    const restored=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!)
    expect(restored.save.flags['testament-safe']).toBe(safe);expect(restored.save.flags['testament-accountable']).toBe(accountable)
    for(const id of ['q22','q23','q24','q25','q26'])expect(restored.save.quests[id].state,id).toBe('done')
    expect(restored.save.quests.q27).toEqual({state:'active',progress:[0,0,0]});expect(restored.save.quests.q28).toEqual({state:'active',progress:[0,0,0]})
    const reward=custody==='commons'?'open-hand':'wardglass',before=restored.save.gold
    expect(countItem(restored.save.bag,reward)).toBe(1);use(restored,'naima')
    expect(restored.dialog?.choices.some(c=>/Decide|Report/.test(c.label))).toBe(false)
    expect(countItem(restored.save.bag,reward)).toBe(1);expect(restored.save.gold).toBe(before)
    const record=JSON.stringify(narrativeRecord(restored.save))
    expect(record).toContain('Chapters VI–VII');expect(record).toContain(custody==='commons'?'instructions are public':'protocol in escrow')
    expect(record).toContain(safe?'usable ward':'required relocation');expect(record).toContain(accountable?'People who can correct':'without independent countersignatures')
  })
  test('a version-one northern ending acquires q22 once and preserves active side tracking',()=>{
    const old=testamentEntry();delete old.quests.q22;old.tracked='q21'
    const parsed=parseSave(old)!
    expect(parsed.version).toBe(1);expect(parsed.quests.q22).toEqual({state:'active',progress:[0,0,0]});expect(parsed.tracked).toBe('q22')
    expect(parsed.flags['testament-method']).toBeUndefined();expect(parsed.flags['testament-custody']).toBeUndefined()
    expect(parseSave(new Game(parsed).save)?.quests.q22).toEqual(parsed.quests.q22)
    const side=testamentEntry();delete side.quests.q22;side.tracked='side-hearth';side.quests['side-hearth']={state:'active',progress:[0]}
    expect(parseSave(side)?.tracked).toBe('side-hearth')
    side.region='pilgrim';expect(parseSave(side)?.quests.q22.progress).toEqual([1,0,0])
  })
  test('imported booleans cannot manufacture a voluntary signature or a completed circuit',()=>{
    const s=testamentEntry('ranger','unsigned');s.flags['witness-backed']=true
    expect(voluntaryWitness(s)).toBe(false);expect(sanctuaryRoute(s)).toBe('service');expect(testamentAccountable(s)).toBe(false)
    s.flags['covenant-trust']='trust';s.flags['witness-backed']='yes';expect(voluntaryWitness(s)).toBe(false)
    s.flags['covenant-witness']='sealed';s.flags['witness-backed']=true;expect(sanctuaryRoute(s)).toBe('writ')
    advanceTo(s,23);s.flags['sanctuary-route']='witness';s.flags['annex-gate']=true;s.flags['relay-calibrated']=true;s.flags['testament-method']='invented';s.flags['testament-custody']='invented'
    const parsed=parseSave(s)!
    expect(parsed.flags['sanctuary-route']).toBe('writ');expect(parsed.flags['annex-gate']).toBeUndefined();expect(parsed.flags['relay-calibrated']).toBeUndefined()
    expect(parsed.flags['testament-method']).toBeUndefined();expect(parsed.flags['testament-custody']).toBeUndefined()
  })
  test('a wrong selector pair never sends a live load; dismissal and reload do not choose a method',()=>{
    const s=advanceTo(testamentEntry(),23);s.region='annex';Object.assign(s,coord(21,33));s.quests.q24.progress[0]=1
    let g=new Game(s,undefined,()=>.42);clear(g)
    use(g,'source-selector');use(g,'source-selector');use(g,'return-selector');use(g,'return-selector')
    expect(g.save.flags['relay-source']).toBe('ground');expect(g.save.flags['relay-return']).toBe('release');expect(g.save.quests.q24.progress[1]).toBe(0)
    use(g,'source-selector');expect(g.save.flags['relay-source']).toBe('person');expect(g.save.quests.q24.progress[1]).toBe(0)
    use(g,'source-selector');expect(g.save.quests.q24.progress[1]).toBe(1)
    use(g,'mercy-console');read(g);expect(g.save.flags['testament-method']).toBeUndefined();expect(g.gate).toBe(false)
    g=new Game(parseSave(g.save)!,undefined,()=>.42);expect(g.boss).toBeUndefined();expect(g.gate).toBe(false)
    use(g,'mercy-console');choose(g,'Build the patient-controlled relay');read(g)
    expect(g.boss?.foe).toBe('inquisitor');expect(g.enemies.filter(e=>e.foe==='inquisitor')).toHaveLength(1)
    use(g,'mercy-console');read(g);expect(g.enemies.filter(e=>e.foe==='inquisitor')).toHaveLength(1)
  })
  test('earlier preparations, not the final custody button, determine care and witnesses',()=>{
    for(const account of ['signed','unsigned','writ'] as const)for(const method of ['relay','sever'] as const)for(const prepared of [false,true]){
      const s=testamentEntry('priest',account);s.flags['testament-method']=method
      if(prepared)s.quests['side-rounds']={state:'done',progress:[1]}
      expect(testamentCare(s)).toBe(method==='relay'||prepared);expect(testamentAccountable(s)).toBe(account==='signed'||prepared)
      for(const custody of ['commons','escrow']){s.flags['testament-custody']=custody;expect(testamentCare(s)).toBe(method==='relay'||prepared);expect(testamentAccountable(s)).toBe(account==='signed'||prepared)}
    }
  })
  test('the Inquisitor’s second phase ring leaves a genuinely safe centre',()=>{
    for(const radius of [0,40,88]){
      const s=advanceTo(testamentEntry('knight'),24);s.flags['testament-method']='relay';s.region='annex';s.active=[];Object.assign(s,coord(29,16))
      const g=new Game(s,undefined,()=>.42),e=g.boss!
      // Isolate authoritative pattern geometry; full fights above earn all three phases.
      e.phase=2;e.hp=g.maxHealth(e)*.65;g.enemies=[e];Object.assign(g.activeActor,{x:e.x+radius,y:e.y});const hp=g.actor.hp
      for(let i=0;i<30&&!e.warning;i++)g.advance(50)
      expect(e.warning?.pattern).toBe('ring');expect(inTelegraph(e.warning!,g.activeActor)).toBe(radius===40)
      const end=e.warning!.end;while(g.time<=end+30)g.advance(50)
      if(radius===40)expect(g.actor.hp).toBeLessThan(hp);else expect(g.actor.hp).toBe(hp)
    }
  })
  test('only the new annex gate controls its physical grating; every IV identifier resolves',()=>{
    const entry=coord(29,40),arena=coord(29,14)
    expect(pathfind(MAPS.annex,entry,arena,false)).toHaveLength(0);expect(pathfind(MAPS.annex,entry,arena,true).length).toBeGreaterThan(0)
    const s=advanceTo(testamentEntry(),23);s.region='annex';Object.assign(s,entry);s.flags.gate=true;s.flags['water-gates']=true;s.flags['witness-gate']=true
    expect(new Game(s).gate).toBe(false)
    const f=MAPS.covenant.features.find(f=>f.id==='to-pilgrim')!;expect(f.needs).toBe('q21')
    s.quests.q21.state='active';expect(new Game(s).unlocked(f)).toBe(false)
    expect(RELAY_SOURCES).toEqual(['person','ward','ground']);expect(RELAY_RETURNS).toEqual(['closed','keeper','release'])
    for(const id of ['pilgrim','sanctuary','annex'] as const)expect(regionChapter(id)).toBe(CHAPTERS[3])
    for(const q of CHAPTER_FOUR){expect(q.chapter).toBe(4);expect(QUESTS[q.id]).toBe(q);for(const ob of q.objectives)expect(MAPS[ob.map]).toBeDefined()}
  })
  test('letters and Lyra’s decision do not leak into a northern checkpoint',()=>{
    const s=testamentEntry(),text=JSON.stringify(narrativeRecord(s))
    expect(ECHOES.filter(e=>isEchoFound(s,e.id)&&['pilgrim','sanctuary','annex'].includes(e.region))).toEqual([])
    expect(text).not.toMatch(/Serev|Mercy Clause|Lyra refused|refused transfer/)
    for(const flag of ['relay-source','relay-return'])s.flags[flag]='unsupported'
    const p=parseSave(s)!;expect(p.flags['relay-source']).toBeUndefined();expect(p.flags['relay-return']).toBeUndefined()
  })
})
