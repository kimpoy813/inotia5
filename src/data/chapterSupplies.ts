import type { Quest } from '../game/types'

/** Optional episodes adapting the supplied III/IV testimony slots. They never
 * change a main-quest verdict or manufacture a living countersignature. */
export const SUPPORT_QUESTS:Quest[]=[
  {id:'c3-side-testimony',chapter:3,title:'Six Nights Without Supper',category:'Side',giver:'oren',end:'oren',after:'q17',xp:245,gold:100,prize:'c3-gloves',
    detail:'The Covenant listed six apprentices as deserters and stopped their families’ ration pay. Find the original issue ledger in the west classroom, then correct the pay counter at the refuge. The collar hounds in the southern wash still patrol the confiscated stores; salvage there can supply the refuge forge.',
    objectives:[{event:'inspect',target:'c3-winter-ledger',count:1,label:'Read the ration issue ledger in the west classroom',map:'training'},{event:'puzzle',target:'c3-pay-correction',count:1,label:'Correct the pay counter using the original dates',map:'covenant'}],
    begin:'Six apprentices failed to return. The office stopped their families’ rations on the day they left, not the day they were due back. I trained those children. I would rather blame a clerk than admit how long I let the entry stand. Bring the issue ledger, not a better excuse.',
    finish:['Oren strikes out “desertion” and writes “absence unaccounted for.” The six unpaid nights stay beside the correction. “This does not tell us where they went.” You answer, “It tells us what is owed.”','The families can claim their arrears through any relay; no current address goes into the public copy. Oren gives you the insulated gloves from his workbench. He keeps the first repayment slip.']},
  {id:'c4-side-testimony',chapter:4,title:'The Number They Wrote as Zero',category:'Side',giver:'naima',end:'naima',after:'q23',xp:285,gold:110,prize:'c4-ring',
    detail:'A ward chart records no pain in a patient who was never asked. Examine the erased chart beside the eastern basin, then use the Mercy Annex’s raking-light bench to recover the impressions without burning the paper. Empty calibration frames and a prism guard still protect the rejected records.',
    objectives:[{event:'inspect',target:'c4-erased-chart',count:1,label:'Examine the erased chart in the sanctuary',map:'sanctuary'},{event:'puzzle',target:'c4-chart-copy',count:1,label:'Recover the erased impressions without heat',map:'annex'}],
    begin:'The chart says zero. I entered it when the patient could not speak. I told myself the absence of a complaint meant the treatment worked. Someone tried to correct my entry. The paper is beside the eastern basin. I want their correction, not a cleaner account of myself.',
    finish:['The sideways light reveals “not measured” beneath the zero. Naima copies both entries, removes the patient’s identifying details and signs the correction with her own name. “A blank is a question. I made it an answer.”','The patient keeps the original. You carry only the method and the accountable correction. The two-sided ring is a worker’s tool: a dark surface for glare, a pale one for shadow. Neither side pretends to be the whole light.']},
]

export const SUPPLY_ITEMS=[
  'c3-froststeel','c3-coat','c3-cowl','c3-boots','c3-gloves',
  'c4-suncrystal','c4-coat','c4-cowl','c4-boots','c4-ring',
] as const
export const SUPPORT_RECIPES=['c3-forge','c3-tailor','c4-forge','c4-tailor'] as const
export const SUPPORT_ENEMIES=['frostHound','iceWraith','radiantHusk','prismGuard'] as const
/** These additive spawn keys also allow frozen map contracts to exclude only
 * the documented optional encounters, not arbitrary changes to old geometry. */
export const SUPPORT_SPAWNS=['c3-hound-west','c3-hound-east','c3-wraith-ledger','c3-wraith-store','c4-husk-basin','c4-husk-stores','c4-prism-bench'] as const
export const SUPPORT_FEATURES=[
  'c3-winter-ledger','c3-pay-counter','c3-steel-a','c3-steel-b','c3-ore','c3-dust','c3-hood','c3-boots-cache',
  'c4-erased-chart','c4-raking-bench','c4-crystal-a','c4-crystal-b','c4-ore','c4-dust','c4-visor','c4-boots-cache',
] as const
