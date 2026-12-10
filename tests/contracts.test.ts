import { describe, expect, test } from 'vitest'
import { createHash } from 'node:crypto'
import { QUEST_LIST } from '../src/data/quests'
import { ROLES } from '../src/data/classes'
import { MAPS } from '../src/data/maps'
import { SUPPLY_ITEMS, SUPPORT_RECIPES } from '../src/data/chapterSupplies'
import { ITEMS, SHOP, RECIPES } from '../src/data/items'

const legacyRegions=['village','road','forest','spire','pass','capital','archive','bellvault'] as const
const CHAPTER_FIVE_ITEMS=['c5-siege-bronze','c5-record-of-two-oaths','c5-blade','c5-coat','c5-guard','c5-cowl','c5-boots','c5-gloves','c5-ring','c5-charm'] as const
const CHAPTER_SIX_ITEMS=['c6-memory-glass','c6-memory-lens','c6-helm','c6-mantle','c6-oathglass','c6-veil-boots','c6-veil-gloves'] as const
const expansionItems=new Set([...SUPPLY_ITEMS,...CHAPTER_FIVE_ITEMS,...CHAPTER_SIX_ITEMS,'covenant-key','oathsteel','hearthpin','free-witness','sealed-writ','channel-docket','release-edge','handlamp','open-hand','wardglass','recall-docket','handover-book'])

describe('pre-redesign mechanics contract (do not update to accommodate art)',()=>{
  test('all quest identities, objectives, rewards and gates are unchanged',()=>{
    expect(QUEST_LIST.filter(q=>q.chapter!==3&&q.chapter!==4&&q.chapter!==5&&q.chapter!==6).map(({title: _title, detail: _detail, begin: _begin, finish: _finish, objectives, ...quest})=>({
      ...quest, objectives:objectives.map(({label: _label,...objective})=>objective),
    }))).toMatchSnapshot()
  })
  test('all six class rules and 36 abilities are unchanged',()=>{
    expect(Object.values(ROLES).map(({description: _description,skills,...role})=>({...role,skills:skills.map(({desc: _desc,...skill})=>skill)}))).toMatchSnapshot()
  })
  test('all eight maps retain tile collision, props, exits, spawns and navigation geometry',()=>{
    // The one explicitly permitted extension is the northern exit appended to capital.
    // Hash every old field unchanged; never regenerate this baseline snapshot.
    const legacy=Object.fromEntries(legacyRegions.map(id=>[id,id==='capital'?{...MAPS[id],features:MAPS[id].features.filter(f=>f.id!=='to-covenant')}:MAPS[id]]))
    const hash=createHash('sha256').update(JSON.stringify(legacy)).digest('hex')
    expect(hash).toMatchSnapshot()
  })
  test('item statistics and economy are unchanged',()=>{
    expect({items:Object.values(ITEMS).filter(i=>!expansionItems.has(i.id)).map(({detail:_detail,...item})=>item),SHOP,RECIPES:RECIPES.filter(r=>!(SUPPORT_RECIPES as readonly string[]).includes(r.id)&&!/^c5-/.test(r.id)&&!/^c6-/.test(r.id))}).toMatchSnapshot()
  })
})
