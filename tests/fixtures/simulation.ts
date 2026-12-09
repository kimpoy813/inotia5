import { expect } from 'vitest'
import { ROLES } from '../../src/data/classes'
import { countItem } from '../../src/game/inventory'
import { Game, type Actor } from '../../src/game/model'
import { distance } from '../../src/game/navigation'
import { inTelegraph, retreatFrom } from '../../src/game/patterns'
import { statsOf } from '../../src/game/progression'

export function read(g:Game){while(g.dialog){if(g.dialog.index===g.dialog.lines.length-1&&g.dialog.choices.length)g.dismiss();else g.next()}}
export function choose(g:Game,label:string|RegExp){
  expect(g.dialog,`Expected dialogue for ${label}`).not.toBeNull()
  while(g.dialog&&g.dialog.index<g.dialog.lines.length-1)g.next()
  const option=g.dialog!.choices.find(c=>typeof label==='string'?c.label===label:label.test(c.label))
  expect(option,`Expected ${label}; found ${g.dialog?.choices.map(c=>c.label)}`).toBeDefined();g.choose(option!)
}
function manage(g:Game){
  if(g.blocked)return
  if(g.actor.hp<statsOf(g.save,g.actor).maxHp*.45&&countItem(g.save.bag,'hp'))g.potion('hp')
  if(g.actor.mp<15&&countItem(g.save.bag,'mp'))g.potion('mp')
}
export function fight(g:Game,e:Actor){
  g.selectEnemy(e)
  for(let i=0;i<1100&&e.hp>0&&!g.panel;i++){
    const w=e.warning,a=g.activeActor
    if(w&&w.end-g.time<240&&inTelegraph(w,a,3)&&a.recovery<=g.time){const v=retreatFrom(w,a);g.setKeyboard(v.x,v.y);g.dodge();g.setKeyboard(0,0)}
    if(!g.auto)g.selectEnemy(e)
    for(const index of [0,2]){const sk=ROLES[g.actor.classId].skills[index];if(g.rank(a,sk)&&g.actor.mp>=sk.cost&&(a.skills[sk.id]??0)<=g.time&&distance(a,e)<sk.range+3)g.useSkill(index)}
    if(g.actor.classId==='priest'&&g.actor.hp<g.maxHealth(a)*.55)g.useSkill(1)
    manage(g);g.advance(100)
  }
  expect(e.hp,`Defeat ${e.foe} in ${g.map.id}`).toBe(0);expect(g.panel).toBeNull()
}
export function clear(g:Game){for(const e of [...g.enemies])if(e.hp>0&&!e.summoned)fight(g,e)}
export function use(g:Game,id:string){
  const f=g.mapFeatures.find(f=>f.id===id);expect(f,`${g.map.id}: ${id}`).toBeDefined()
  const region=g.map.id,drops=new Set(g.drops.map(d=>d.key))
  g.click({x:f!.x,y:f!.y-(f!.kind==='npc'?34:8)})
  for(let i=0;i<450&&g.destination&&!g.blocked;i++){manage(g);g.advance(100)}
  if(g.auto&&g.target){fight(g,g.target);use(g,id)}
  if(g.map.id===region&&!g.dialog&&[...drops].some(key=>!g.drops.some(d=>d.key===key)))use(g,id)
  expect(g.panel,`Survive the path to ${id}`).toBeNull()
}
