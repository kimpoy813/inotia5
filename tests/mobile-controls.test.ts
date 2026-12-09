import { describe, expect, test, vi } from 'vitest'
import { ROLES } from '../src/data/classes'
import { Game } from '../src/game/model'
import { createSave, makeCompanion } from '../src/game/progression'
import { assignShortcut, defaultShortcuts, parseShortcutBook, parseShortcutLayout, shortcutCharacter, loadShortcuts, storeShortcuts } from '../src/game/shortcuts'
import { coord } from '../src/data/maps'

const tick=(game:Game,ms=100)=>{for(let t=0;t<ms;t+=20)game.advance(20)}
function encounter(){
  const save=createSave('Aster','ranger');save.quests.q1.progress[0]=40;Object.assign(save,coord(23,18))
  const game=new Game(save,async()=>true,()=>.5);tick(game)
  const enemy=game.enemies.find(a=>a.foe==='omen')!;enemy.hp=2000;enemy.x=game.activeActor.x+45;enemy.y=game.activeActor.y
  game.selected=enemy.key
  return game
}

describe('safe per-character touch preferences',()=>{
  test('default pages expose all six skills and have four distinct editable slots each',()=>{
    expect(parseShortcutLayout(defaultShortcuts())).toEqual({page:0,pages:[[0,1,2,3],[4,5,0,1]]})
    expect(shortcutCharacter(createSave('Aster','priest'))).toBe('1:priest:hero')
  })
  test('all reassignments preserve access to every skill; tonics cannot be removed',()=>{
    let layout=defaultShortcuts()
    for(const page of [0,1] as const)for(let index=0;index<4;index++)for(const skill of [0,1,2,3,4,5] as const){
      layout=assignShortcut(layout,page,index,skill)
      expect(layout.pages[page][index]).toBe(skill)
      expect(parseShortcutLayout(layout)).not.toBeNull()
      expect(new Set(layout.pages.flat()).size).toBe(6)
    }
    expect(assignShortcut(layout,0,-1,2)).toEqual(layout)
  })
  test('storage failure retains validated assignments for the session and reports failure honestly',()=>{
    const key='2:assassin:veyra',layout=assignShortcut(defaultShortcuts(),0,0,5)
    vi.stubGlobal('localStorage',{getItem:()=>null,setItem:()=>{throw Error('Storage quota exceeded')}})
    try{
      expect(storeShortcuts(key,layout)).toBe(false)
      expect(loadShortcuts(key)).toEqual(layout)
      const copy=loadShortcuts(key);copy.pages[0][0]=0;expect(loadShortcuts(key)).toEqual(layout)
      expect(storeShortcuts('__proto__',layout)).toBe(false)
      const records=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>records.get(k)??null,setItem:(k:string,v:string)=>records.set(k,v)})
      expect(storeShortcuts(key,layout)).toBe(true);expect(loadShortcuts(key)).toEqual(layout)
    }finally{vi.unstubAllGlobals()}
  })
  test('rejects corrupt pages, unknown characters, duplicates and prototype keys',()=>{
    for(const value of [null,{}, {page:3,pages:[[0,1,2,3],[4,5,0,1]]},{page:0,pages:[[0,1,1,2],[0,1,3,5]]},{page:0,pages:[[0,1,2,3],[4,7,0,1]]}])expect(parseShortcutLayout(value)).toBeNull()
    const book=parseShortcutBook({version:1,characters:JSON.parse('{"__proto__":{"page":0},"1:ranger:hero":{"page":1,"pages":[[0,1,2,3],[4,5,0,1]]},"99:knight:hero":{},"1:ranger:other":{}}')})
    expect(Object.keys(book.characters)).toEqual(['1:ranger:hero']);expect(book.characters['1:ranger:hero'].page).toBe(1)
  })
})

describe('independent mobile input and contextual combat',()=>{
  test('held stick does not erase a deliberate touch attack; cooldown remains authoritative',()=>{
    const game=encounter(),enemy=game.target!,start={x:game.activeActor.x,y:game.activeActor.y}
    game.setStick(0,1);game.contextAction();tick(game,200)
    expect(game.auto).toBe(true);expect(game.activeActor.y).toBeGreaterThan(start.y)
    expect(game.activeActor.basicAt).toBeGreaterThan(game.time)
    const next=game.activeActor.basicAt;game.contextAction();tick(game,100)
    expect(game.activeActor.basicAt).toBe(next)
    game.setStick(0,0);tick(game,300);expect(game.auto).toBe(true)
    expect(enemy.hp).toBeLessThan(2000)
  })
  test('valid combat target takes priority over a nearby NPC; without it the same label and action interact',()=>{
    const game=encounter();const tarek=game.map.features.find(f=>f.id==='tarek')!
    Object.assign(game.activeActor,tarek);Object.assign(game.target!,{x:tarek.x+25,y:tarek.y})
    expect(game.nearest()?.feature?.id).toBe('tarek');expect(game.contextualFocus).toBeUndefined()
    game.contextAction();expect(game.dialog).toBeNull();expect(game.auto).toBe(true)
    game.target!.hp=0;expect(game.contextualFocus?.feature?.id).toBe('tarek')
    game.contextAction();expect(game.dialog?.origin).toBe('tarek')
  })
  test('panels, visibility and party switching invalidate stale movement and touch attack intent',()=>{
    const game=encounter();game.save.companions.tarek=makeCompanion(game.save,'tarek');game.save.active=['tarek']
    // Load the legal recruited save to build the runtime party.
    const party=new Game(game.save,async()=>true,()=>.5)
    for(const reset of [()=>party.setPanel('inventory'),()=>party.visibility(true),()=>party.control('tarek')]){
      party.setPanel(null);party.visibility(false);party.setStick(0,1);const epoch=party.inputEpoch;reset()
      expect(party.inputEpoch).toBeGreaterThan(epoch)
      const point={x:party.activeActor.x,y:party.activeActor.y};party.setPanel(null);party.visibility(false);tick(party,200)
      expect({x:party.activeActor.x,y:party.activeActor.y}).toEqual(point)
    }
  })
  test('skill activation while moving uses the normal cost and cooldown, not repeat casting',()=>{
    const game=encounter(),skill=ROLES.ranger.skills[0],mp=game.actor.mp
    game.setStick(-1,0);expect(game.useSkill(0)).toBe(true)
    expect(game.actor.mp).toBe(mp-skill.cost);expect(game.useSkill(0)).toBe(false)
    tick(game,200);expect(game.activeActor.skills[skill.id]).toBeGreaterThan(game.time)
  })
  test('death switches to a living ally without transferring held movement or attack intent',()=>{
    const save=createSave('Aster','ranger');Object.assign(save,coord(23,18));save.quests.q1.progress[0]=40
    save.companions.tarek=makeCompanion(save,'tarek');save.active=['tarek']
    const game=new Game(save,async()=>true,()=>.5);tick(game)
    game.selected=game.enemies[0].key;game.setStick(0,1);game.contextAction()
    game.actor.hp=1;game.activeActor.effects.poison={end:game.time+1000,tick:game.time,strength:2}
    const epoch=game.inputEpoch;tick(game,20)
    expect(game.save.controlled).toBe('tarek');expect(game.inputEpoch).toBeGreaterThan(epoch);expect(game.auto).toBe(false)
    const point={x:game.activeActor.x,y:game.activeActor.y};tick(game,200)
    expect({x:game.activeActor.x,y:game.activeActor.y}).toEqual(point)
  })
  test('a party wipe and shrine return do not carry stale input into the respawn',()=>{
    const game=encounter();game.setStick(0,1);game.contextAction();game.actor.hp=1
    game.activeActor.effects.poison={end:game.time+1000,tick:game.time,strength:2};tick(game,20)
    expect(game.panel).toBe('over');expect(game.auto).toBe(false)
    game.respawn();const point={x:game.activeActor.x,y:game.activeActor.y};tick(game,200)
    expect({x:game.activeActor.x,y:game.activeActor.y}).toEqual(point)
    game.setStick(0,1);tick(game,100);expect(game.activeActor.y).toBeGreaterThan(point.y)
  })
  test('invalid input cannot poison position; desktop movement still cancels desktop attack',()=>{
    const game=encounter();game.setStick(NaN,Infinity);tick(game)
    expect(Number.isFinite(game.activeActor.x)).toBe(true)
    game.basicOrder();game.setKeyboard(0,1);tick(game);expect(game.auto).toBe(false)
  })
})
