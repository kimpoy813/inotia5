import type { Objective, Quest, Save } from '../game/types'
import { recallRecorded, chapterComplete } from './aftermath'
import { lore } from './continuity'
const ob=(event:Objective['event'],target:string,count:number,label:string,map:Objective['map']):Objective=>({event,target,count,label,map})

export const CHAPTER_FIVE_ART='/art/expansion/cinematics/chapter-5-opening.png'
/** Chapter V is entered only through the explicit records of I–IV. Nothing here
 * treats a numeric quest id, a map name or an imported boolean as completion. */
export const CHAPTER_FIVE:Quest[]=[
  {id:'q29',chapter:5,title:'The Road of the Displaced',category:'Main',giver:'c5-ilan',end:'c5-ilan',after:'q28',next:'q30',xp:520,gold:150,
    detail:'Take the annex’s southern service road. Ask Ilan where the siege actually is, then decide what a witness who signs no commission is owed before you ask for his help.',
    objectives:[ob('visit','refugee-road',1,'Reach the road of the displaced','refugee-road'),ob('inspect','c5-convoy-ledger',1,'Read the convoy’s ration ledger','refugee-road'),ob('talk','c5-ilan',1,'Speak with Ilan, the road warden','refugee-road')],
    begin:lore('The annex road runs south. I marked wagons short and people long, and the difference never came back. Whatever you were at {channel}’s sanctuary, here you carry water or you carry a weapon.'),
    finish:['Ilan reads your letter of passage twice, then sets it face down. “That is a good seal. It does not eat. The queue starts behind the shrine. You can look at it or you can move it.”','He gives you the convoy’s figures: two hundred delivered, nine missing, one gate. “The Crown calls the missing a Covenant raid. The Covenant calls them recruits. I call them a roll I have to read aloud every morning.”']},
  {id:'q30',chapter:5,title:'Bread Before Banners',category:'Main',giver:'c5-ilan',end:'c5-ilan',after:'q29',next:'q31',xp:610,gold:165,prize:'c5-boots',
    detail:'Siege hounds and Crown lancers have closed the north road. Clear the stretch that the food wagons must cross and salvage the bronze a siege leaves in the mud. The gate to Greyhaven opens only when the road can be walked.',
    objectives:[ob('kill','c5-siege-hound',3,'Break the siege-hound pack','refugee-road'),ob('collect','c5-siege-bronze',2,'Recover siege bronze from the road','refugee-road'),ob('talk','c5-ilan',1,'Tell Ilan the road is open','refugee-road')],
    begin:'The north stretch is the only way a wagon can move. I will not send children through a dog pack to prove they are brave. Clear it, and bring back the bronze so the smith has something to patch the gate with.',
    finish:['The wagons say the road before they say thank you. Ilan says nothing at all until the last wheel is through. “Good. Now you can go and be someone important at the citadel.”','He points north. “Greyhaven. The wall is a Crown wall. The people are still inside it. Ask Sela about the record before you believe what the banner says.”']},
  {id:'q31',chapter:5,title:'A Witness in the Ruins',category:'Main',giver:'c5-sela',end:'c5-sela',after:'q30',next:'q32',xp:690,gold:180,
    detail:'Enter the siege of Greyhaven. Read the recovered record at the wall, hear Sela out at the inner court, and do not offer her a forgiveness nobody asked you to sell.',
    objectives:[ob('visit','siege-citadel',1,'Enter the siege of Greyhaven','siege-citadel'),ob('inspect','c5-record',1,'Read the recovered siege record','siege-citadel'),ob('talk','c5-sela',1,'Hear Sela’s testimony','siege-citadel')],
    begin:'You signed the order that took my brother. I am not asking whether you meant it. I am asking whether you will read the column where the Crown counted him as a wall.',
    finish:['Sela’s record is Crown paper, Covenant ink, and a third hand in the margins: the quartermaster who kept feeding the lower wards after both seals told him to stop.','“His name is Edrin,” she says. “He is in the vault because he kept a second ledger. The Crown calls that treason. The Covenant calls it theft. I call it a list of people who ate.”']},
  {id:'q32',chapter:5,title:'The Commander’s Record',category:'Main',giver:'c5-sela',end:'c5-sela',after:'q31',next:'q33',xp:750,gold:195,prize:'c5-coat',
    detail:'Covenant saboteurs are cutting the citadel’s water seals. Break them, then release the rune-sealed yard so the vault road opens. The seal answers to the record you now carry, not to a Crown rank.',
    objectives:[ob('kill','c5-covenant-saboteur',3,'Break the Covenant sappers','siege-citadel'),ob('inspect','c5-seal',1,'Release the rune-sealed yard','siege-citadel'),ob('talk','c5-sela',1,'Bring the yard’s answer back to Sela','siege-citadel')],
    begin:'Sappers are opening the cistern seals from inside the wall. Two of them came through the drain this morning. The yard seal was set by the same hand that opened this city to the Covenant. It will still answer to a witness.',
    finish:['The seal parts on the line you read aloud: two oaths, one water. The vault stairs are behind it now, and the saboteurs’ tools are still warm.','Sela does not go down the stairs with you. “Edrin kept the second ledger. If he is still alive, he will want to hear the verdict from someone who is not wearing Crown bronze. Or he will want to hit you. Both are honest.”']},
  {id:'q33',chapter:5,title:'The Crown Marshal',category:'Main',giver:'c5-edrin',end:'c5-edrin',after:'q32',next:'q34',xp:1180,gold:230,
    detail:'Descend into the Crown detention vault. Break the marshal’s hold on the vault, recover the disposition ledger, and hear Edrin out before you carry the record anywhere. The marshal is a person, not a lock.',
    objectives:[ob('kill','c5-crown-marshal',1,'Defeat the Crown Marshal','crown-prison'),ob('collect','c5-record-of-two-oaths',1,'Recover the disposition ledger','crown-prison'),ob('talk','c5-edrin',1,'Hear Edrin’s account','crown-prison')],
    begin:'Every peace demands a sacrifice. The marshal has been saying it for nine days. No one has asked him who signed for the sacrifice, or whether the person was asked first.',
    finish:['The marshal kneels in a vault he still thinks he is defending. “The wall held,” he says. “Count the survivors.” You put the ledger in front of him and let him read the arithmetic without a witness clause.','Edrin takes the second ledger out of a food crate. “I kept it because someone had to know what it cost to keep the gate shut. You are the first person to come down here who is not carrying a requisition.”']},
  {id:'q34',chapter:5,title:'The Oath of the Living',category:'Main',giver:'c5-edrin',end:'c5-edrin',after:'q33',xp:830,gold:225,prize:'c5-charm',
    detail:'Bring the disposition ledger to the altar of two oaths. Decide how the war’s evidence reaches the witnesses, then bring the verdict back to Edrin. A protected name is not a name made silent.',
    objectives:[ob('inspect','c5-altar',1,'Bring the ledger to the altar of two oaths','crown-prison'),ob('talk','c5-edrin',1,'Give Edrin the verdict','crown-prison')],
    begin:'I will testify. I will not testify at another family’s cost. Put the evidence somewhere the people it names can still speak, and I will stand in front of it.',
    finish:['The altar is not an oath-gate. It is a witness table with two empty seals and a complaint column that has never been used. You leave it open.','Edrin signs last, after Ilan’s convoy figures and Sela’s margin notes are copied into the ledger. The record is not a verdict yet. It is a set of names that can now be read aloud.']},
  {id:'c5-side-supplies',chapter:5,title:'Supplies Before Banners',category:'Side',giver:'c5-ilan',end:'c5-ilan',after:'q29',xp:240,gold:110,prize:'c5-gloves',
    detail:'Ilan’s convoy is short enough to count on one hand: bread, thread, lamp oil. Bring three siege bronze so the smith can reforge the wagon gate. No banner is worth a queue that stops moving.',
    objectives:[ob('collect','c5-siege-bronze',3,'Recover siege bronze for the convoy','refugee-road')],
    begin:'The wagon gate is held together with a prayer and a Crown hinge. Bronze is the prayer I can actually use. You can take it off the road, or off the soldiers who left it there. I am not particular.',
    finish:['Ilan fits the gate himself, then makes you hold the ledger while he counts the bread out loud. “You bring metal. The queue brings people. Both have to arrive.”','He gives you his own gloves. The left palm is patched twice. “I have another pair. Take the ones that have worked.”']},
  {id:'c5-side-testimony',chapter:5,title:'Testimony of Sela',category:'Side',giver:'c5-sela',end:'c5-sela',after:'q31',xp:260,gold:115,prize:'c5-ring',
    detail:'Sela’s account of her brother is in the citadel’s west store, written on a requisition form and hidden behind a stack of empty ration crates. Read it before the water reaches it.',
    objectives:[ob('inspect','c5-side-record',1,'Recover Sela’s witness account','siege-citadel')],
    begin:'I wrote his name on the back of a requisition. It was the only paper the Crown would let me keep. If the cistern comes through that store, get the form. My brother was not a wall.',
    finish:['The form is damp but legible. On the back: one name, one date, one line — “He fed the lower wards, then he was written into the wall.” Sela reads it twice, then folds it without explaining.','The ring she gives you is hers, not his. The inside is engraved with the date she will say aloud to the tribunal. “Not a family keepsake. A reminder that I am the one who survived.”']},
]

/** The chapter’s verdict is stored, never inferred from quest order or tone. */
export const VERDICTS=['public','protected'] as const
export type Verdict=typeof VERDICTS[number]
export const VERDICT_LABELS:Record<Verdict,string>={'public':'Open tribunal · the ledger read aloud','protected':'Witness council · the ledger held in escrow'}
export const verdictRecorded=(s:Save)=>VERDICTS.includes(s.flags['c5-verdict'] as Verdict)&&!!s.quests.q34?.progress[0]
/** Repairs only impossible combinations: a deleted decision cannot be reconstructed. */
export function restoreVerdictState(s:Save){
  if(!VERDICTS.includes(s.flags['c5-verdict'] as Verdict))delete s.flags['c5-verdict']
  if(!s.quests.q34?.progress[0])delete s.flags['c5-verdict']
  if(s.quests.q33?.state==='done'&&s.quests.q34?.state!=='done')s.flags['c5-marshal-cleared']=true
  else if(s.quests.q33?.state!=='done')delete s.flags['c5-marshal-cleared']
}

/** Whether Chapter V may be opened at all. Each fact is a record, never a range.
 * The final handover (q28) is deliberately *not* a prerequisite: q29 begins on the
 * service road out of the annex before Naima's shift book is closed, so both choices
 * and the older 1.5.0 saves that predate q27/q28 remain playable in order. */
export const chapterFiveReady=(s:Save)=>
  chapterComplete(s,1)&&chapterComplete(s,2)&&chapterComplete(s,3)&&chapterComplete(s,4)&&recallRecorded(s)&&
  ['commons','escrow'].includes(String(s.flags['testament-custody']))

/** Availability only: a valid older journey that finished IV but not the two
 * additional missions receives nothing here. No choice is invented on import. */
export function restoreChapterFiveEntry(s:Save){
  if(!chapterFiveReady(s)||s.quests.q29)return
  s.quests.q29={state:'active',progress:[Number(s.flags['c5-entered']===true),0,0]}
  if(!s.quests[s.tracked]||s.quests[s.tracked].state==='done')s.tracked='q29'
}

export const C5_SIDE_QUESTS=['c5-side-supplies','c5-side-testimony'] as const
export const C5_ITEMS=['c5-siege-bronze','c5-record-of-two-oaths','c5-blade','c5-coat','c5-guard','c5-cowl','c5-boots','c5-gloves','c5-ring','c5-charm'] as const
export const C5_RECIPES=['c5-forge','c5-tailor'] as const
export const C5_ENEMIES=['c5-siege-hound','c5-crown-lancer','c5-covenant-saboteur','c5-war-golem','c5-crown-marshal'] as const
export const C5_MAPS=['refugee-road','siege-citadel','crown-prison'] as const
export const VERDICT_OPENING=lore('Two oaths are written on this ledger. One calls the gate a wall; one calls the ration a levy. Neither column has a place to record who was asked. The altar will take your name, but only if you decide how the witnesses hear it.')
