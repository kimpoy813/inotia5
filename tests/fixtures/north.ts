import { CHAPTER_TWO } from '../../src/data/chapterTwo'
import { ROLES } from '../../src/data/classes'
import { ENEMIES } from '../../src/data/enemies'
import { coord } from '../../src/data/maps'
import { gainXp, statsOf } from '../../src/game/progression'
import type { ClassId, Settings } from '../../src/game/types'
import { advanceTo, legacyEnding } from './journeys'

/** A legal Chapter II end save. Tests never patch Chapter III progress during the journey. */
export function northernEntry(classId:ClassId='knight',decision:'hidden'|'warned'='hidden',difficulty:Settings['difficulty']='Adventure'){
  const s=advanceTo(legacyEnding(classId,decision,'capital',difficulty),16)
  gainXp(s,CHAPTER_TWO.filter(q=>q.category==='Main').reduce((xp,q)=>xp+q.xp,0)+ENEMIES.hollow.xp+ENEMIES.archiveHusk.xp)
  s.flags['bell-fate']=decision==='hidden'?'sheltered':'names'
  s.hero.equipment.Weapon={id:'bellarm',qty:1,plus:0}
  s.hero.equipment.Chest={id:'rainmantle',qty:1,plus:0}
  s.hero.equipment.Accessory={id:decision==='hidden'?'cipherheart':'dawnseal',qty:1,plus:0}
  for(const skill of ROLES[classId].skills)if(skill.level<=s.level)s.ranks[skill.id]=1
  s.hero.hp=statsOf(s,s.hero).maxHp;s.hero.mp=statsOf(s,s.hero).maxMp
  for(const c of Object.values(s.companions))if(c){c.hp=statsOf(s,c).maxHp;c.mp=statsOf(s,c).maxMp}
  Object.assign(s,coord(49,8));s.checkpoint={region:'capital',...coord(35,17)}
  s.updated=Date.now()+100000
  return s
}
