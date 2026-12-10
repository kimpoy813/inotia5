import { AFTERMATH_QUESTS } from '../../src/data/aftermath'
import { CHAPTER_FOUR } from '../../src/data/chapterFour'
import { ROLES } from '../../src/data/classes'
import { ENEMIES } from '../../src/data/enemies'
import { coord } from '../../src/data/maps'
import { gainXp, statsOf } from '../../src/game/progression'
import type { ClassId, Save, Settings } from '../../src/game/types'
import { testamentEntry, type NorthernAccount } from './testament'

/** A legal checkpoint at the start of Chapter V: all six IV missions recorded
 * (including q28's shift book), the recall written, and the testament custody
 * chosen. q29 exists but has not begun; nothing in Chapter V is pre-completed. */
export function siegeEntry(classId:ClassId='knight',custody:'commons'|'escrow'='commons',account:NorthernAccount='signed',difficulty:Settings['difficulty']='Adventure'){
  const s:Save=testamentEntry(classId,account,difficulty)
  for(const q of [...CHAPTER_FOUR,...AFTERMATH_QUESTS])if(q.category==='Main')s.quests[q.id]={state:'done',progress:q.objectives.map(o=>o.count)}
  gainXp(s,CHAPTER_FOUR.filter(q=>q.category==='Main').reduce((xp,q)=>xp+q.xp,0)+AFTERMATH_QUESTS.reduce((xp,q)=>xp+q.xp,0)+ENEMIES.inquisitor.xp+ENEMIES.hollow.xp+2*ENEMIES.archiveHusk.xp)
  Object.assign(s.flags,{'annex-gate':true,'inquisitor-cleared':true,'covenant-recall':'public','testament-handover':'stay','testament-custody':custody,'testament-safe':true,'testament-accountable':true})
  s.hero.equipment.Weapon={id:'release-edge',qty:1,plus:0}
  s.hero.equipment['Ring I']={id:custody==='commons'?'open-hand':'wardglass',qty:1,plus:0}
  for(const skill of ROLES[classId].skills)if(skill.level<=s.level)s.ranks[skill.id]=1
  s.hero.hp=statsOf(s,s.hero).maxHp;s.hero.mp=statsOf(s,s.hero).maxMp
  for(const c of Object.values(s.companions))if(c){c.hp=statsOf(s,c).maxHp;c.mp=statsOf(s,c).maxMp}
  s.region='annex';Object.assign(s,coord(35,39));s.checkpoint={region:'annex',...coord(35,39)}
  s.tracked='q29'
  s.updated=Date.now()+200000
  return s
}
