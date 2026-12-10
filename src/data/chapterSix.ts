import type { Objective, Quest, Save } from '../game/types'
import { chapterComplete } from './aftermath'
import { lore } from './continuity'
const ob=(event:Objective['event'],target:string,count:number,label:string,map:Objective['map']):Objective=>({event,target,count,label,map})

export const CHAPTER_SIX_ART='/art/expansion/cinematics/chapter-6-opening.png'
/** Chapter VI is entered only from the stored records of I–V. Nothing here treats
 * a numeric quest id, a map name or a guessed preference as completion. */
export const CHAPTER_SIX:Quest[]=[
  {id:'q35',chapter:6,title:'The Memory Road',category:'Main',giver:'c6-halden',end:'c6-halden',after:'q34',next:'q36',xp:900,gold:245,
    detail:'The verdict left the Crown a debt it cannot pay in bronze. An archivist at the vault door offers a different currency: routes that never existed, holding people who never left. Walk the first memory and find out what the Veil is asking the dead to prove.',
    objectives:[ob('visit','memory-road',1,'Enter the false history','memory-road'),ob('inspect','c6-loom',1,'Read the memory loom','memory-road'),ob('talk','c6-halden',1,'Hear Halden’s terms','memory-road')],
    begin:'They call me the archivist because the Crown could not think of a less frightening word. The Veil keeps its copies below this floor. Most of them are of people who cannot be asked. If you are going to walk through my work, walk through it with your eyes open.',
    finish:['Halden sets a brass key on the loom and does not let go of it. “The Veil does not remember the dead. It remembers what the living were told about them. Those are different rooms, and the second one is easier to tidy.”','The first copy is already open: a courtyard, a bell, a child who was never born in the real city. The Veil has been practising.']},
  {id:'q36',chapter:6,title:'The Copy That Was Asked',category:'Main',giver:'c6-orla',end:'c6-orla',after:'q35',next:'q37',xp:1020,gold:260,prize:'c6-helm',
    detail:'A copied witness is being held inside a memory of Greyhaven that never happened. The house wants a meeting with everyone who knew him. Orla keeps the door. Study the corridor before you choose how to approach.',
    objectives:[ob('inspect','c6-false-roll',1,'Read the false household roll','false-history'),ob('kill','c6-memory-wraith',3,'Quiet the unasked copies','false-history'),ob('inspect','c6-memory-writ',1,'Study the memory writ','false-history')],
    begin:'You will meet him as a boy. He will ask whether you know him. The honest answer is that you know the version the house wrote down. Come back to me when you have decided how to say that out loud.',
    finish:['The boy is a copy, and he is also a person who can be hurt. You do not correct him into nothing. You leave him the shape of the truth: a fragment, incomplete, still able to say no to a larger fragment.','Orla seals the writ with a second latch, the one she keeps only for guests who could have been taken.']},
  {id:'q37',chapter:6,title:'What the House Cannot Copy',category:'Main',giver:'c6-mirae',end:'c6-mirae',after:'q36',next:'q38',xp:1140,gold:275,
    detail:'The remembered city copies people. It cannot copy a refusal, because a refusal is the one thing that has to belong to the person who makes it. Bring a copy to the point of choosing and see what the house does.',
    objectives:[ob('inspect','c6-household',1,'Study the copy’s household at Veyrholm','false-history'),ob('puzzle','c6-consent',1,'Decide who is asked','false-history'),ob('talk','c6-mirae',1,'Tell Mirae what the house chose','false-history')],
    begin:'I served the same household for nine years. I know what it will do when someone says no. It will offer a softer room. That is not the same as listening, and I will not let you mistake it for the same thing.',
    finish:['The house offers the copy a garden, a name and a parent who never shouted. The copy looks at all three and asks whether it may leave. The house does not have a column for that question. It has a corridor instead.','Mirae writes the refusal into her own ledger, in her own hand, and dates it. “Now it is not just a phrase the house failed to copy. It is something one person actually said.”']},
  {id:'q38',chapter:6,title:'The Instrument and the Debt',category:'Main',giver:'c6-bren',end:'c6-bren',after:'q37',next:'q39',xp:1300,gold:295,
    detail:'The false histories are read through a memory instrument that draws on real recollection the way a levy draws on a village. Break the copies made without consent, then bring the instrument’s ledger to Bren.',
    objectives:[ob('kill','c6-memory-echo',3,'Break the copied recollection','false-history'),ob('collect','c6-memory-lens',1,'Recover the borrowed lens','false-history'),ob('talk','c6-bren',1,'Bring the instrument ledger to Bren','false-history')],
    begin:'The Crown calls it a lens. My mother called it a hole we paid our memories into. I have the ledger from the year she was diminished. I would like to stop being the only one who has read it.',
    finish:['The ledger lists magnitudes, not events: “seventy-one memories borrowed, forty restored, thirty-one unaccounted.” Bren counts the missing column twice. “They call it unaccounted so it does not have to be a theft.”','You weigh the lens in your hand. It has been heating itself on other people’s mornings, and it does not stop when the clerk closes his book.']},
  {id:'q39',chapter:6,title:'The Borrowed Mask',category:'Main',giver:'c6-yesra',end:'c6-yesra',after:'q38',next:'q40',xp:1480,gold:315,
    detail:'The Veil shows you a history of the war that never happened, in which no one had to choose. Yesra stayed awake inside it for six years. Break the mask that held her before the house notices it is missing.',
    objectives:[ob('kill','c6-history-mimic',3,'Break the borrowed masks','false-history'),ob('inspect','c6-host',1,'Release the borrowed host','false-history'),ob('talk','c6-yesra',1,'Hear Yesra out','false-history')],
    begin:'There was a version of the war where the gate never opened, and everyone inside was safe, and nobody had to decide anything. I lived there for six years. It was the kindest thing the Veil ever did to me, and I still want it to be a lie.',
    finish:['The mask comes away in pieces, each one a morning she did not have. Yesra keeps one, deliberately: a morning where the child survived. “I am not going to pretend it hurts nothing to keep a lie that small. I am going to give it a date.”','She writes the date under it. It becomes evidence, not a promise.']},
  {id:'q40',chapter:6,title:'The Right to Be Remembered',category:'Main',giver:'c6-vesper',end:'c6-vesper',after:'q39',xp:1660,gold:340,prize:'c6-mantle',
    detail:'The Veil keeps a record of everyone it has ever remembered, including the ones who asked it to stop. Enter the reliquary and decide who may be remembered, and who may be forgotten, before you go down to the intelligence itself.',
    objectives:[ob('visit','memory-reliquary',1,'Enter the reliquary','memory-reliquary'),ob('puzzle','c6-remembrance',1,'Decide who may be remembered','memory-reliquary'),ob('talk','c6-vesper',1,'Give Vesper the record','memory-reliquary')],
    begin:'I have spent nine years cataloguing people the Veil offered to bring back. Two said no. One said yes, then asked to be put away again. I do not have a column for that, and I will not invent one to make the ledger tidy.',
    finish:['You write the rule in the reliquary’s own hand: a memory may be kept when someone with the right to it asks, and may be put away when that person asks again. Forgotten is not erased. It is returned.','Vesper reads it twice. “The Sovereign will call this vandalism. It built an entire garden out of keeping things nobody asked it to keep.”']},
]

/** Chapter VI's two stored decisions. Like V's verdict they are written once, read
 * only from the save, and never recomputed from quest order. `remembrance` is the
 * chapter's own conclusion; `memory-ethic` is carried into Chapter VII. */
export const MEMORY_ETHICS=['ask','preserve'] as const
export type MemoryEthic=typeof MEMORY_ETHICS[number]
export const MEMORY_ETHIC_LABELS:Record<MemoryEthic,string>={'ask':'Ask the living · a copy is offered, never taken','preserve':'Preserve the record · copies outlive the asking'}
export const REMEMBRANCES=['names','silence'] as const
export type Remembrance=typeof REMEMBRANCES[number]
export const REMEMBRANCE_LABELS:Record<Remembrance,string>={'names':'The open roll · every borrowed memory is returned by name','silence':'The quiet roll · returns are made, but the reasons stay with the families'}
export const memoryEthicRecorded=(s:Save)=>MEMORY_ETHICS.includes(s.flags['c6-memory-ethic'] as MemoryEthic)&&!!s.quests.q37?.progress[1]
export const remembranceRecorded=(s:Save)=>REMEMBRANCES.includes(s.flags['c6-remembrance'] as Remembrance)&&!!s.quests.q40?.progress[1]
/** Repairs only impossible combinations: a deleted decision cannot be reconstructed. */
export function restoreMemoryState(s:Save){
  for(const [flag,values,quest] of [['c6-memory-ethic',MEMORY_ETHICS,'q37'],['c6-remembrance',REMEMBRANCES,'q40']] as const){
    if(!(values as readonly string[]).includes(String(s.flags[flag])))delete s.flags[flag]
    if(!s.quests[quest]?.progress[1])delete s.flags[flag]
  }
  if(s.quests.q39?.state==='done'&&s.quests.q40?.state!=='done')s.flags['c6-yesra-freed']=true
  else if(s.quests.q39?.state!=='done')delete s.flags['c6-yesra-freed']
}

/** Whether Chapter VI may be opened. Chapter V must be complete with its verdict
 * stored, and the recall and handover records that V consumed must still exist.
 * The older 1.6.0 saves that stopped at q34 are a valid journey: they receive the
 * first VI mission and nothing else. */
export const chapterSixReady=(s:Save)=>
  chapterComplete(s,1)&&chapterComplete(s,2)&&chapterComplete(s,3)&&chapterComplete(s,4)&&chapterComplete(s,5)&&
  ['public','protected'].includes(String(s.flags['c5-verdict']))

export function restoreChapterSixEntry(s:Save){
  if(!chapterSixReady(s)||s.quests.q35)return
  s.quests.q35={state:'active',progress:[Number(s.flags['c6-entered']===true),0,0]}
  if(!s.quests[s.tracked]||s.quests[s.tracked].state==='done')s.tracked='q35'
}

export const C6_SIDE_QUESTS=['c6-side-lamp','c6-side-lens'] as const
export const C6_ITEMS=['c6-memory-lens','c6-helm','c6-mantle','c6-oathglass','c6-veil-boots','c6-veil-gloves'] as const
export const C6_RECIPES=['c6-forge','c6-tailor'] as const
export const C6_ENEMIES=['c6-memory-wraith','c6-history-mimic','c6-memory-echo','c6-veil-sovereign'] as const
export const C6_MAPS=['memory-road','false-history','memory-reliquary'] as const
export const SOVEREIGN_ART='/art/expansion/cinematics/chapter-6-ending.png'
export const MEMORY_OPENING=lore('The Veil does not keep the dead. It keeps the version of them that was easiest to carry. On this road both versions are standing, and only one of them can be asked.')
