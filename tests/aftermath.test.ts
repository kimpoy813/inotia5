import { describe, expect, test } from 'vitest'
import { AFTERMATH_QUESTS, CHAPTER_MAIN_IDS, chapterComplete, handoverRecorded, recallRecorded, restoreAftermathEntries } from '../src/data/aftermath'
import { narrativeRecord } from '../src/data/chronicle'
import { MAPS, coord } from '../src/data/maps'
import { QUEST_LIST, QUESTS } from '../src/data/quests'
import { CAPACITY, countItem, trade } from '../src/game/inventory'
import { Game } from '../src/game/model'
import { open, pathfind } from '../src/game/navigation'
import { parseSave } from '../src/game/save'
import { CLASSES } from '../src/game/types'
import { legacyFourthEnd } from './fixtures/aftermath'
import { clear, choose, read, use } from './fixtures/simulation'
import { testamentEntry } from './fixtures/testament'

const publicRecall='Publish the command; redact its destinations'
const privateRecall='Send private recalls; retain the original'
const stay='Keep the hospice open; send a small escort'
const convoy='Accompany the patients’ staffed convoy'
function inspectWard(g:Game){
  use(g,'ward-rota');read(g);use(g,'to-sanctuary');clear(g)
  use(g,'ward-exits');read(g);use(g,'sanctuary-return')
}
function plan(g:Game){use(g,'naima');choose(g,'Plan the wardkeepers’ handover')}

describe('additive six-mission chapter reconciliation',()=>{
  test('chapter ownership is explicit: no old q22 or map is reinterpreted as a kit alias',()=>{
    expect(QUESTS.q22.title).toBe('The Door Without a Roll');expect(QUESTS.q22.chapter).toBe(4)
    expect(QUESTS.q23.title).toBe('Letters to Nobody');expect(QUESTS.q26.title).toBe('The Hand That Closes the Book')
    expect(CHAPTER_MAIN_IDS[3]).toEqual(['q17','q18','q19','q20','q21','q27'])
    expect(CHAPTER_MAIN_IDS[4]).toEqual(['q22','q23','q24','q25','q26','q28'])
    expect(CHAPTER_MAIN_IDS[5]).toEqual(['q29','q30','q31','q32','q33','q34'])
    for(const [chapter,ids] of Object.entries(CHAPTER_MAIN_IDS))for(const id of ids)expect(QUESTS[id].chapter??1).toBe(Number(chapter))
    expect(new Set(QUEST_LIST.map(q=>q.id)).size).toBe(QUEST_LIST.length)
    expect(QUEST_LIST.filter(q=>q.category==='Main')).toHaveLength(40)
    expect(QUESTS.q29?.chapter).toBe(5);expect(QUESTS.q35?.chapter).toBe(6);expect(Object.keys(MAPS)).toHaveLength(20)
    expect(QUESTS.q10).toBeDefined();expect(QUESTS.q22.chapter).toBe(4)
  })
  test('old III and IV saves gain only unfinished availability, preserve side tracking and round-trip idempotently',()=>{
    const old=testamentEntry();delete old.quests.q22;old.tracked='side-hearth';old.quests['side-hearth']={state:'active',progress:[0]}
    const prior=structuredClone(old.quests),p=parseSave(old)!
    for(const [id,q] of Object.entries(prior))expect(p.quests[id],id).toEqual(q)
    expect(p.quests.q22).toEqual({state:'active',progress:[0,0,0]});expect(p.quests.q27).toEqual({state:'active',progress:[0,0,0]});expect(p.quests.q28).toBeUndefined()
    expect(p.tracked).toBe('side-hearth');expect(p.flags['covenant-recall']).toBeUndefined();expect(chapterComplete(p,3)).toBe(false)
    const fourth=legacyFourthEnd('warlock','sever','escrow','writ'),before=structuredClone(fourth.quests),parsed=parseSave(fourth)!
    for(const [id,q] of Object.entries(before))expect(parsed.quests[id],id).toEqual(q)
    expect(parsed.quests.q27.progress).toEqual([0,0,0]);expect(parsed.quests.q28.progress).toEqual([0,0,0]);expect(parsed.flags['testament-safe']).toBe(false)
    expect(parsed.flags['testament-handover']).toBeUndefined();expect(parsed.flags['covenant-recall']).toBeUndefined()
    expect(parsed.quests.q29).toBeUndefined();expect(chapterComplete(parsed,4)).toBe(false)
    const once=JSON.stringify(parsed);restoreAftermathEntries(parsed);expect(JSON.stringify(parsed)).toBe(once)
    expect(parseSave(JSON.parse(once))?.quests).toEqual(parsed.quests)
  })
  test('a current IV tracker is not stolen by the newly restored northern episode',()=>{
    const s=testamentEntry();s.quests.q22.progress=[1,1,0];s.region='pilgrim';s.tracked='q22'
    const g=new Game(parseSave(s)!);expect(g.save.tracked).toBe('q22');expect(g.main?.id).toBe('q22')
    use(g,'naima');expect(g.dialog?.choices.some(c=>c.label==='Present the northern account')).toBe(true)
  })
  test.each(CLASSES)('%s completes both new episodes with actual movement, encounters, choices and persistent rewards',classId=>{
    const method=CLASSES.indexOf(classId)%2?'quiet':'public',handover=CLASSES.indexOf(classId)%2?'convoy':'stay'
    let g=new Game(legacyFourthEnd(classId,'relay',method==='quiet'?'escrow':'commons'),undefined,()=>.42)
    const oldChoices={witness:g.save.flags['covenant-witness'],custody:g.save.flags['testament-custody'],safe:g.save.flags['testament-safe']}
    expect(g.save.quests.q27.progress).toEqual([0,0,0]);expect(g.save.quests.q28.progress).toEqual([0,0,0])
    use(g,'pilgrim-return');use(g,'to-training');clear(g)
    use(g,'countermand-press');expect(g.dialog?.choices).toEqual([]);read(g)
    use(g,'dispatch-carbon');expect(g.save.quests.q27.progress).toEqual([1,0,0]);read(g)
    use(g,'countermand-press');read(g);expect(g.save.flags['covenant-recall']).toBeUndefined()
    g=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!,undefined,()=>.42);clear(g)
    expect(g.save.quests.q27.progress).toEqual([1,0,0]);use(g,'countermand-press');choose(g,method==='public'?publicRecall:privateRecall);read(g)
    expect(recallRecorded(g.save)).toBe(true);expect(g.save.quests.q27.progress).toEqual([1,1,0])
    use(g,'countermand-press');expect(g.dialog?.choices).toEqual([]);read(g)
    use(g,'training-return');use(g,'veyra-covenant');choose(g,'Hear Veyra’s undertaking for the recall')
    expect(g.chapterSignal).toBe(3);expect(g.save.quests.q27.state).toBe('done');expect(chapterComplete(g.save,3)).toBe(true);read(g)
    expect(countItem(g.save.bag,'recall-docket')).toBe(1)
    use(g,'to-pilgrim');plan(g);expect(g.dialog?.choices).toEqual([]);read(g)
    inspectWard(g);plan(g);choose(g,'Leave the plan undecided for now')
    expect(g.save.flags['testament-handover']).toBeUndefined();expect(g.save.quests.q28.progress).toEqual([1,1,0])
    plan(g);choose(g,handover==='stay'?stay:convoy)
    expect(g.chapterSignal).toBe(4);expect(g.dialog?.caption).toContain('Chapter IV complete');read(g)
    expect(g.save.quests.q28.state).toBe('done');expect(chapterComplete(g.save,4)).toBe(true);expect(handoverRecorded(g.save)).toBe(true)
    expect(g.main).toBeUndefined();expect(g.save.quests.q29).toBeUndefined()
    expect(g.save.flags['covenant-recall']).toBe(method);expect(g.save.flags['testament-handover']).toBe(handover)
    expect(g.save.flags['covenant-witness']).toBe(oldChoices.witness);expect(g.save.flags['testament-custody']).toBe(oldChoices.custody);expect(g.save.flags['testament-safe']).toBe(oldChoices.safe)
    g=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!,undefined,()=>.42)
    expect(countItem(g.save.bag,'recall-docket')).toBe(1);expect(countItem(g.save.bag,'handover-book')).toBe(1)
    use(g,'naima');expect(g.dialog?.choices.some(c=>/handover|Report/.test(c.label))).toBe(false);read(g)
    for(const id of ['recall-docket','handover-book']){
      const index=g.save.bag.findIndex(s=>s.id===id);expect(g.drop(index)).toBe(false);expect(trade(g.save,'sell',index)).toBe('That item cannot be sold.')
      g.potion(id);expect(countItem(g.save.bag,id)).toBe(1)
    }
    const record=JSON.stringify(narrativeRecord(g.save));expect(record).toContain(method==='public'?'destinations are redacted':'Private counterorders');expect(record).toContain(handover==='stay'?'smaller escort':'staffed convoy')
  })
  test('unsafe prior care restricts the stay plan, while late preparation does not erase the old cost',()=>{
    let g=new Game(legacyFourthEnd('priest','sever','escrow','unsigned'),undefined,()=>.42)
    inspectWard(g);plan(g)
    expect(g.dialog?.choices.some(c=>c.label===stay)).toBe(false);expect(g.dialog?.choices.some(c=>c.label===convoy)).toBe(true);read(g)
    expect(g.save.flags['testament-handover']).toBeUndefined();expect(g.save.flags['testament-safe']).toBe(false)
    use(g,'naima');choose(g,'Ask about The Last Ordinary Errand');choose(g,'Accept quest');clear(g)
    use(g,'manual-pump');read(g);use(g,'naima');choose(g,'Report: The Last Ordinary Errand');read(g)
    expect(g.save.flags['testament-safe']).toBe(false)
    g=new Game(parseSave(g.save)!,undefined,()=>.42);plan(g);choose(g,stay);read(g)
    expect(g.save.flags['testament-handover']).toBe('stay');expect(g.save.flags['handover-ward-ready']).toBe(true);expect(g.save.flags['testament-safe']).toBe(false)
    expect(JSON.stringify(narrativeRecord(g.save))).toContain('does not erase the interrupted care')
  })
  test('unrecognised and premature flags cannot select a recall or a handover on import',()=>{
    const s=legacyFourthEnd();s.flags['covenant-recall']='public';s.flags['testament-handover']='stay'
    const p=parseSave(s)!;expect(p.flags['covenant-recall']).toBeUndefined();expect(p.flags['testament-handover']).toBeUndefined()
    p.quests.q27.progress=[1,1,0];p.flags['covenant-recall']='invented';p.quests.q28.progress=[1,1,0];p.flags['testament-handover']='invented'
    const again=parseSave(p)!;expect(again.flags['covenant-recall']).toBeUndefined();expect(again.flags['testament-handover']).toBeUndefined()
    expect(again.quests.q27.state).toBe('active');expect(again.quests.q28.state).toBe('active')
    delete again.flags['testament-custody'];again.region='pilgrim';Object.assign(again,coord(26,23))
    const g=new Game(again);plan(g);expect(JSON.stringify(g.dialog?.lines)).toContain('does not record who accepted custody');choose(g,convoy);read(g)
    expect(g.save.flags['testament-custody']).toBeUndefined();expect(g.save.flags['testament-handover']).toBe('convoy')
  })
  test('full-bag evidence survives travel/reload once, and an interrupted award is repaired without a decision',()=>{
    const s=legacyFourthEnd();restoreAftermathEntries(s);s.region='covenant';Object.assign(s,coord(21,27))
    s.quests.q27={state:'ready',progress:[1,1,1]};s.flags['covenant-recall']='quiet';s.bag=Array.from({length:CAPACITY},()=>({id:'iron',qty:1,plus:0}))
    let g=new Game(s);use(g,'veyra-covenant');choose(g,`Report: ${QUESTS.q27.title}`);read(g)
    expect(g.save.quests.q27.state).toBe('done');expect(countItem(g.save.bag,'recall-docket')).toBe(0)
    const reward=g.drops.find(d=>d.stack?.id==='recall-docket')!;expect(reward).toBeDefined();expect(open(g.map,reward.x,reward.y,g.gate,3)).toBe(true)
    use(g,'to-pilgrim');g=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!)
    expect(g.drops.some(d=>d.stack?.id==='recall-docket')).toBe(false);expect(g.save.drops.covenant?.filter(d=>d.stack?.id==='recall-docket')).toHaveLength(1)
    use(g,'pilgrim-return');g=new Game(parseSave(g.save)!);expect(g.drops.filter(d=>d.stack?.id==='recall-docket')).toHaveLength(1)
    // Actually make room and recover the preserved ground record, not just its metadata.
    expect(g.drop(0)).toBe(true)
    const ground=g.drops.find(d=>d.stack?.id==='recall-docket')!
    g.click(ground);for(let i=0;i<450&&g.destination&&!g.blocked;i++)g.advance(100)
    expect(countItem(g.save.bag,'recall-docket')).toBe(1);expect(g.drops.some(d=>d.stack?.id==='recall-docket')).toBe(false)
    const lost=structuredClone(g.save);lost.drops={};lost.bag=[]
    const repaired=new Game(parseSave(lost)!);expect(countItem(repaired.save.bag,'recall-docket')).toBe(1)
    expect(repaired.save.flags['covenant-recall']).toBe('quiet');expect(repaired.save.flags['testament-handover']).toBeUndefined()
    expect(countItem(new Game(parseSave(repaired.save)!).save.bag,'recall-docket')).toBe(1)
  })
  test('new episode features are reachable with their existing gates; puzzle guidance finds the physical press',()=>{
    const s=legacyFourthEnd();s.region='training';Object.assign(s,coord(5,26));const g=new Game(s);g.track('q27')
    for(const [region,entry,ids] of [['training',coord(5,26),['dispatch-carbon','countermand-press']],['pilgrim',coord(27,24),['ward-rota']],['sanctuary',coord(7,32),['ward-exits']]] as const){
      for(const id of ids){const f=MAPS[region].features.find(f=>f.id===id)!;expect(open(MAPS[region],f.x,f.y,true,3),id).toBe(true);expect(pathfind(MAPS[region],entry,f,true).length,id).toBeGreaterThan(0)}
    }
    g.save.quests.q27.progress[0]=1
    expect(g.guidance()?.points).toEqual(MAPS.training.features.filter(f=>f.id==='countermand-press'))
    for(const q of AFTERMATH_QUESTS)expect(q.objectives.map(o=>o.count)).toEqual([1,1,1])
  })
})
