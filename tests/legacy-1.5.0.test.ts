import { SUPPORT_FEATURES, SUPPORT_SPAWNS } from '../src/data/chapterSupplies'
import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import baseline from './fixtures/contracts-1.5.0.json'
import { QUESTS } from '../src/data/quests'
import { ITEMS } from '../src/data/items'
import { MAPS } from '../src/data/maps'
import type { RegionId } from '../src/game/types'

function stable(o:unknown):unknown{
  if(Array.isArray(o))return o.map(stable)
  if(o&&typeof o==='object')return Object.fromEntries(Object.entries(o).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>[k,stable(v)]))
  return o
}
const hash=(o:unknown)=>createHash('sha256').update(JSON.stringify(stable(o))).digest('hex')

// The file was derived from git 532eb08, not from this changed runtime. Never update
// its hashes to make new content pass; extend a deliberate additive projection instead.
test('all 34 pre-reconciliation quests retain their objective, reward and gate contracts',()=>{
  expect(Object.keys(baseline.quests)).toHaveLength(34)
  for(const [id,digest] of Object.entries(baseline.quests)){
    const {title:_title,detail:_detail,begin:_begin,finish:_finish,objectives,...q}=QUESTS[id]
    expect(hash({...q,objectives:objectives.map(({label:_label,...o})=>o)}),id).toBe(digest)
  }
})
test('all fourteen old maps preserve their geometry and existing records under documented additions',()=>{
  // Chapter V's documented additive exit lives on the annex, like Vesperhold's
  // northern gate was for an earlier chapter. No shipped tile or prop changes.
  const extra=new Set<string>([...SUPPORT_FEATURES,'dispatch-carbon','countermand-press','ward-rota','ward-exits','to-refugee-road'])
  expect(Object.values(MAPS).flatMap(m=>m.features).filter(f=>extra.has(f.id))).toHaveLength(5+SUPPORT_FEATURES.length)
  for(const [id,digest] of Object.entries(baseline.maps)){
    const map=MAPS[id as RegionId]
    expect(hash({...map,features:map.features.filter(f=>!extra.has(f.id)),spawns:map.spawns.filter(s=>!(SUPPORT_SPAWNS as readonly string[]).includes(s.key))}),id).toBe(digest)
  }
})
test('all 46 pre-reconciliation items retain their statistics, requirements and identities',()=>{
  for(const [id,digest] of Object.entries(baseline.items)){
    const {detail:_detail,...item}=ITEMS[id]
    expect(hash(item),id).toBe(digest)
  }
})
