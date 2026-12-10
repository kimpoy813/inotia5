import type { Objective, Quest, Save } from '../game/types'

/** Stable identities are not chapter ranges. q22 was already Chapter IV in 1.5.0.
 * These two genuinely new episodes fill the six-mission III/IV contracts without
 * reinterpreting any old quest, objective, choice or reward. */
export const CHAPTER_MAIN_IDS = {
  1:['q1','q2','q3','q4','q5','q6','q7','q8','q9','q10'],
  2:['q11','q12','q13','q14','q15','q16'],
  3:['q17','q18','q19','q20','q21','q27'],
  4:['q22','q23','q24','q25','q26','q28'],
  5:['q29','q30','q31','q32','q33','q34'],
  6:['q35','q36','q37','q38','q39','q40'],
} as const
export type PlayableChapterId=keyof typeof CHAPTER_MAIN_IDS
export const chapterComplete=(s:Save,chapter:PlayableChapterId)=>CHAPTER_MAIN_IDS[chapter].every(id=>s.quests[id]?.state==='done')
export const recallRecorded=(s:Save)=>s.quests.q27?.progress[1]===1&&(s.flags['covenant-recall']==='public'||s.flags['covenant-recall']==='quiet')
export const handoverRecorded=(s:Save)=>s.quests.q28?.state==='done'&&(s.flags['testament-handover']==='stay'||s.flags['testament-handover']==='convoy')
const ob=(event:Objective['event'],target:string,label:string,map:Objective['map']):Objective=>({event,target,count:1,label,map})

export const AFTERMATH_QUESTS:Quest[]=[
  {id:'q27',chapter:3,title:'The Order That Outlived Its Author',category:'Main',giver:'veyra-covenant',end:'veyra-covenant',after:'q21',xp:310,gold:120,prize:'recall-docket',
    detail:'Hadrik is dead, but the Covenant’s duplicate press is still issuing his commissions. Read the surviving dispatch carbon in the training hall. Recall the outstanding orders without publishing their intended victims, then require Veyra to answer for her signature.',
    objectives:[ob('inspect','dispatch-carbon','Read the dispatch carbon in the training hall','training'),ob('puzzle','covenant-recall','Choose how to recall the outstanding commissions','training'),ob('talk','veyra-covenant','Hear Veyra’s undertaking at the refuge','covenant')],
    begin:'The order taught us that killing the signatory ends a commission. It does not. The carbon drum keeps printing until someone countersigns a recall. I know because I used to maintain it.',
    finish:['Veyra lays her seal on the table instead of giving it to you. “You do not have to become my next commander to hold me to this.” You leave it where everyone can see it.','The recall docket records the command, the author and the method you chose. Its destination column is blacked out. You have kept the evidence without making another list of people to hunt.']},
  {id:'q28',chapter:4,title:'The Shift After the Miracle',category:'Main',giver:'naima',end:'naima',after:'q26',xp:350,gold:130,prize:'handover-book',
    detail:'A release is not the end of care. Read the hospice’s voluntary shift rota, then test the ordinary ward exits in the Glass Sanctuary. Decide with Naima whether to leave a working hospice behind or accompany the patients who choose a staffed convoy. Neither arrangement erases the cost of the earlier rescue.',
    objectives:[ob('inspect','ward-rota','Read the voluntary shift rota at the hospice','pilgrim'),ob('inspect','ward-exits','Test the sanctuary’s ordinary ward exits','sanctuary'),ob('talk','naima','Agree on a handover with Naima','pilgrim')],
    begin:'Everyone remembers the person who opens a prison. Ask who changes the blankets the following morning. Read the shift book. Check the doors yourself. Then we can discuss where we are going.',
    finish:['Naima writes a date beside each duty and leaves the complaint column open. No patient names go into the travelling copy. Lyra puts a second pencil in the binding. “For the person who disagrees.”','The next road leads toward the Crown’s citadel. You carry an account that somebody can correct, not a certificate saying the work is finished.']},
]

/** Restore availability only. Do not promote ready/completed states, award items,
 * infer a choice, consume old evidence, or steal an active side/main tracker. */
export function restoreAftermathEntries(s:Save){
  for(const q of AFTERMATH_QUESTS)if(s.quests[q.after!]?.state==='done'&&!s.quests[q.id]){
    s.quests[q.id]={state:'active',progress:q.objectives.map(()=>0)}
    if(!s.quests[s.tracked]||s.quests[s.tracked].state==='done')s.tracked=q.id
  }
}

/** A stale/unrecognised choice is not permission to manufacture progress. Valid
 * old choices survive; an interrupted final conversation remains replayable. */
export function restoreAftermathState(s:Save){
  if(!['public','quiet'].includes(String(s.flags['covenant-recall']))||!s.quests.q27?.progress[1])delete s.flags['covenant-recall']
  if(!['stay','convoy'].includes(String(s.flags['testament-handover']))||s.quests.q28?.state!=='done')delete s.flags['testament-handover']
  if(!handoverRecorded(s)||typeof s.flags['handover-ward-ready']!=='boolean')delete s.flags['handover-ward-ready']
}

export const RECALL_OPENING=[
  {speaker:'veyra',text:'The carbon drum is still sending orders. My refusal left one completion blank. It did not withdraw the copies waiting for the next courier.'},
  {speaker:'hero',text:'You let me believe the blank space was the end of it.'},
  {speaker:'veyra',text:'I wanted you to think the part I had not done was the whole story. It was not. The recall will carry my signature. You decide who receives it, not who has to forgive me.'},
]
