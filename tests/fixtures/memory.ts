import { CHAPTER_FIVE } from '../../src/data/chapterFive'
import { CHAPTER_MAIN_IDS } from '../../src/data/aftermath'
import type { Save } from '../../src/game/types'
import { siegeEntry } from './siege'

/** A legal checkpoint at the start of Chapter VI: every V mission recorded, the
 * stored verdict present and both VI side quests untouched. Built by completing
 * Chapter V on the same fixture rather than by inventing flags, so the entry rules
 * are exercised in the order a player would meet them. */
export function memoryEntry(verdict:'public'|'protected'='protected'){
  const s:Save=siegeEntry()
  for(const q of CHAPTER_FIVE)s.quests[q.id]={state:'done',progress:q.objectives.map(o=>o.count)}
  s.quests['c5-side-supplies']={state:'done',progress:[3]}
  s.quests['c5-side-testimony']={state:'done',progress:[1]}
  s.flags['c5-verdict']=verdict
  s.flags['c5-marshal-cleared']=true
  s.flags['c5-entered']=true
  s.bag.push({id:'c5-record-of-two-oaths',qty:1,plus:0})
  // q35 is created by the restore chain from this record, exactly as a real save
  // would receive it. Nothing here pre-completes a VI objective.
  for(const id of CHAPTER_MAIN_IDS[6])if(s.quests[id])delete s.quests[id]
  delete s.flags['c6-entered']
  delete s.flags['c6-memory-ethic']
  delete s.flags['c6-remembrance']
  s.bag=s.bag.filter(i=>!/^c6-/.test(i.id))
  s.region='crown-prison';s.x=42*16+8;s.y=15*16+8
  s.checkpoint={region:'crown-prison',x:42*16+8,y:15*16+8}
  s.tracked='q35'
  s.updated=Date.now()+400000
  return s
}
