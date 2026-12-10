import { CHAPTER_FOUR, testamentAccountable, testamentCare } from '../../src/data/chapterFour'
import { ENEMIES } from '../../src/data/enemies'
import { coord } from '../../src/data/maps'
import { gainXp, statsOf } from '../../src/game/progression'
import type { ClassId, Settings } from '../../src/game/types'
import { advanceTo } from './journeys'
import { testamentEntry, type NorthernAccount } from './testament'

/** A legal 1.5.0 ending: its old quests/choices are complete, but neither additive
 * mission or its rewards/choices existed. No new mission is pre-completed. */
export function legacyFourthEnd(classId:ClassId='knight',method:'relay'|'sever'='relay',custody:'commons'|'escrow'='commons',account:NorthernAccount='signed',prepared=false,difficulty:Settings['difficulty']='Adventure'){
  const s=advanceTo(testamentEntry(classId,account,difficulty),26)
  delete s.quests.q27;s.tracked='q26'
  gainXp(s,CHAPTER_FOUR.filter(q=>q.category==='Main').reduce((n,q)=>n+q.xp,0)+ENEMIES.inquisitor.xp+2*ENEMIES.sunward.xp+3*ENEMIES.votive.xp)
  if(prepared)s.quests['side-rounds']={state:'done',progress:[1]}
  Object.assign(s.flags,{'testament-method':method,'testament-custody':custody,'lyra-refused':true,'annex-gate':true,'inquisitor-cleared':true})
  s.flags['testament-safe']=testamentCare(s);s.flags['testament-accountable']=testamentAccountable(s)
  s.hero.equipment.Weapon={id:'release-edge',qty:1,plus:0}
  if(custody==='commons')s.hero.equipment.Gloves={id:'open-hand',qty:1,plus:0}
  else s.hero.equipment['Off-hand']={id:'wardglass',qty:1,plus:0}
  s.region='pilgrim';Object.assign(s,coord(27,24));s.checkpoint={region:'pilgrim',...coord(28,25)}
  for(const a of [s.hero,...Object.values(s.companions)])if(a){a.hp=statsOf(s,a).maxHp;a.mp=statsOf(s,a).maxMp}
  return s
}
