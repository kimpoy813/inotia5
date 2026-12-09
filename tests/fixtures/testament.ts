import { CHAPTER_THREE } from '../../src/data/chapterThree'
import { ROLES } from '../../src/data/classes'
import { ENEMIES } from '../../src/data/enemies'
import { coord } from '../../src/data/maps'
import { gainXp, statsOf } from '../../src/game/progression'
import type { ClassId, Settings } from '../../src/game/types'
import { advanceTo } from './journeys'
import { northernEntry } from './north'

export type NorthernAccount='signed'|'unsigned'|'writ'
/** Legal Chapter III checkpoint. No Chapter IV choice, puzzle or reward is preselected. */
export function testamentEntry(classId:ClassId='knight',account:NorthernAccount='signed',difficulty:Settings['difficulty']='Adventure'){
  const s=advanceTo(northernEntry(classId,'hidden',difficulty),21)
  gainXp(s,CHAPTER_THREE.filter(q=>q.category==='Main').reduce((xp,q)=>xp+q.xp,0)+ENEMIES.executioner.xp+3*ENEMIES.ashbound.xp+2*ENEMIES.covenantScout.xp)
  Object.assign(s.flags,{'covenant-oath-decided':true,'witness-gate':true,'executioner-cleared':true,'covenant-trust':account==='signed'?'trust':'distance','covenant-proof':account==='writ'?'borrowed':'verified','covenant-witness':account==='writ'?'sealed':'free','witness-backed':account==='signed'})
  s.hero.equipment.Weapon={id:'oathsteel',qty:1,plus:0}
  if(account==='writ')s.hero.equipment['Off-hand']={id:'sealed-writ',qty:1,plus:0}
  else s.hero.equipment['Ring I']={id:'free-witness',qty:1,plus:0}
  for(const skill of ROLES[classId].skills)if(skill.level<=s.level)s.ranks[skill.id]=1
  s.hero.hp=statsOf(s,s.hero).maxHp;s.hero.mp=statsOf(s,s.hero).maxMp
  for(const c of Object.values(s.companions))if(c){c.hp=statsOf(s,c).maxHp;c.mp=statsOf(s,c).maxMp}
  s.region='covenant';Object.assign(s,coord(48,25));s.checkpoint={region:'covenant',...coord(26,28)}
  s.updated=Date.now()+100000
  return s
}
