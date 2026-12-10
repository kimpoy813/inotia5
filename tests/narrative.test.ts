import { describe, expect, test } from 'vitest'
import { BELL_REVELATION, CHAPTERS, CHAPTER_PLAN, ECHOES, isEchoFound, narrativeRecord } from '../src/data/chronicle'
import { lore } from '../src/data/continuity'
import { OPENINGS } from '../src/data/opening'
import { QUESTS } from '../src/data/quests'
import { coord } from '../src/data/maps'
import { Game } from '../src/game/model'
import { createSave } from '../src/game/progression'
import { parseSave } from '../src/game/save'
import { advanceTo, legacyEnding } from './fixtures/journeys'

function choose(g:Game,label:string){
  expect(g.dialog).not.toBeNull()
  while(g.dialog&&g.dialog.index<g.dialog.lines.length-1)g.next()
  const option=g.dialog!.choices.find(c=>c.label===label);expect(option,label).toBeDefined();g.choose(option!)
}
function iona(g:Game){g.dismiss();g.click({...coord(35,16),y:coord(35,16).y-34});for(let i=0;i<20&&!g.dialog;i++)g.advance(100)}

describe('rewritten story and saved consequences',()=>{
  test('new journeys have a personal objective without future revelations',()=>{
    const save=createSave('Aster','warrior'),before=JSON.stringify(save),text=JSON.stringify(narrativeRecord(save))
    expect(text).toContain('sibling');expect(text).not.toMatch(/Seris|Caldus|bargain|third bell|Kiyan.*survived/)
    expect(JSON.stringify(save)).toBe(before)
    expect(ECHOES.filter(e=>isEchoFound(save,e.id))).toEqual([])
  })
  test('first quest unlocks the erased watchbook without exposing later memories',()=>{
    const save=createSave('Aster','priest');save.quests.q1.state='done'
    expect(ECHOES.filter(e=>isEchoFound(save,e.id)).map(e=>e.id)).toEqual(['echo-watchbook'])
    save.flags['echo:echo-bellrope']=true
    expect(isEchoFound(parseSave(save)!,'echo-bellrope')).toBe(true)
    expect(isEchoFound(save,'echo-watch')).toBe(false)
  })
  test.each(['hidden','warned'] as const)('the %s route records its actual cost after legacy restoration',decision=>{
    const save=parseSave(legacyEnding('assassin',decision))!,record=narrativeRecord(save),text=JSON.stringify(record)
    expect(save.quests.q11.state).toBe('active')
    expect(text).toContain(decision==='warned'?'Bailiffs':'canal route')
    expect(text).not.toContain(decision==='warned'?'canal route':'Bailiffs')
    expect(text).not.toContain('A choice was withheld')
    save.quests.q14={state:'done',progress:[1]}
    expect(narrativeRecord(save).find(r=>r.title==='A choice was withheld')?.text).toContain('Seris withheld the risk')
  })
  test.each([
    ['names','Read the names in public','dawnseal','A city of witnesses','A door opened quietly'],
    ['sheltered','Shelter the names with the families','cipherheart','A door opened quietly','A city of witnesses'],
  ] as const)('%s is chosen in dialogue, survives reload, and rewards only once',(fate,label,reward,present,absent)=>{
    const save=advanceTo(legacyEnding('ranger','warned'),15)
    save.region='capital';Object.assign(save,coord(35,17));const g=new Game(save)
    iona(g);choose(g,'Decide what happens to the names')
    // Reading or backing away is not a decision.
    expect(g.save.flags['bell-fate']).toBeUndefined();g.dismiss()
    expect(g.save.quests.q16.state).toBe('active')
    iona(g);choose(g,'Decide what happens to the names');choose(g,label)
    expect(g.save.flags['bell-fate']).toBe(fate);expect(g.save.quests.q16.state).toBe('done')
    expect(g.dialog?.caption).toContain('Chapter II complete')
    const restored=new Game(parseSave(JSON.parse(JSON.stringify(g.save)))!)
    const text=JSON.stringify(narrativeRecord(restored.save))
    expect(text).toContain(present);expect(text).not.toContain(absent)
    expect(restored.save.bag.filter(s=>s.id===reward)).toHaveLength(1)
    iona(restored);expect(restored.dialog?.choices.some(c=>c.label.includes('names'))).toBe(false)
    expect(restored.save.bag.filter(s=>s.id===reward)).toHaveLength(1)
  })
  test('the protagonist speaks in their own name and is not replaced by a companion',()=>{
    const g=new Game(createSave('Nerin','warlock'));g.say('seris',BELL_REVELATION)
    while(g.dialog&&g.dialog.portrait!=='hero')g.next()
    expect(g.dialog?.speaker).toBe('Nerin');expect(g.dialog?.portrait).toBe('hero')
    expect(JSON.stringify(g.dialog?.lines)).toContain('Then we ask what they want')
    expect(g.save.flags['met:hero']).toBeUndefined()
  })
  test('the original-only vocabulary replaces every franchise proper-name token',()=>{
    const input='{assassin} met {channel} in {homeland}; the {order} called her the {channelTitle}.'
    expect(lore(input,'unofficial')).toBe('Kiyan met Eara in Berkel; the Shadow Tribe called her the Channel of Light.')
    const result=lore(input,'original')
    expect(result).toBe('Kael Veyr met Aelia Venn in Veyrholm; the Ashen Covenant called her the Dawn Channel.')
    expect(result).not.toMatch(/Kiyan|Eara|Berkel|Shadow Tribe|Channel of Light|\{/)
  })
  test('chapter availability and quest IDs never imply the planned campaign is playable',()=>{
    // Six chapters ship; only VII is still a plan. Playability is proven by the
    // chapter list itself, never by a quest number or a map name.
    expect(CHAPTERS.map(c=>c.id)).toEqual([1,2,3,4,5,6]);expect(CHAPTER_PLAN.map(c=>c.id)).toEqual([7])
    expect(CHAPTER_PLAN.every(c=>c.status==='planned')).toBe(true)
    for(const chapter of CHAPTERS)expect(QUESTS[chapter.last]).toBeDefined()
    expect(OPENINGS[1].map(s=>s.id)).toEqual(['morning-bell','empty-line','mark-answers'])
    expect(OPENINGS[2].map(s=>s.id)).toEqual(['oath-shard-recap','ashen-recap'])
    expect(JSON.stringify(OPENINGS)).not.toMatch(/(?:Kiyan|Eara) (?:is dead|died|survived|has returned)/)
  })
})
