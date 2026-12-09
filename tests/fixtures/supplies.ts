import { QUESTS } from '../../src/data/quests'
import { coord } from '../../src/data/maps'
import { gainXp } from '../../src/game/progression'
import type { ClassId, Settings } from '../../src/game/types'
import { advanceTo } from './journeys'
import { northernEntry } from './north'
import { testamentEntry } from './testament'

/** Disclosed legal checkpoints immediately after the optional quest's main
 * prerequisite. No support quest, cache, discovery or puzzle is pre-completed. */
export function suppliesEntry(chapter:3|4,classId:ClassId='knight',difficulty:Settings['difficulty']='Adventure'){
  const s=chapter===3?advanceTo(northernEntry(classId,'hidden',difficulty),17):advanceTo(testamentEntry(classId,'signed',difficulty),23)
  gainXp(s,chapter===3?QUESTS.q17.xp:QUESTS.q22.xp+QUESTS.q23.xp)
  s.region=chapter===3?'covenant':'pilgrim'
  Object.assign(s,chapter===3?coord(25,28):coord(24,26))
  s.checkpoint={region:s.region,...(chapter===3?coord(26,28):coord(28,25))}
  if(chapter===4)s.flags['lyra-refused']=true
  s.updated=Date.now()+100000
  return s
}
