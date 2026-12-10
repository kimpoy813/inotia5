import type { Objective, Quest, Save } from '../game/types'
import { lore } from './continuity'
const ob=(event:Objective['event'],target:string,label:string,map:Objective['map']):Objective=>({event,target,count:1,label,map})

export const TESTAMENT_ART='/art/chapters/testament.webp'
export const RELAY_SOURCES=['person','ward','ground'] as const
export const RELAY_RETURNS=['closed','keeper','release'] as const
export const SOURCE_LABELS=['Living subject','Ward circuit','Ground sink']
export const RETURN_LABELS=['Locked loop','Keeper only','Any hand can release']
/** A signature is not inferred from kindness, a completed quest, or an arbitrary imported boolean. */
export function voluntaryWitness(s:Save){
  return s.flags['witness-backed']===true&&s.flags['covenant-witness']==='free'&&s.flags['covenant-proof']==='verified'&&(s.flags['covenant-trust']==='trust'||s.quests['side-hearth']?.state==='done')
}
export function sanctuaryRoute(s:Save):'witness'|'writ'|'service'{
  return voluntaryWitness(s)?'witness':s.flags['covenant-witness']==='sealed'?'writ':'service'
}
export function testamentCare(s:Save){return s.flags['testament-method']==='relay'||s.quests['side-rounds']?.state==='done'}
export function testamentAccountable(s:Save){return voluntaryWitness(s)||s.quests['side-rounds']?.state==='done'}
/** Recover derived permissions, not decisions. A partial dial save must remain solvable. */
export function restoreTestamentState(s:Save){
  if(s.quests.q22?.state==='done')s.flags['sanctuary-route']=sanctuaryRoute(s)
  else delete s.flags['sanctuary-route']
  if(s.quests.q23?.state==='done')s.flags['lyra-refused']=true
  else delete s.flags['lyra-refused']
  if(s.quests.q24?.state==='done')s.flags['annex-gate']=true
  else delete s.flags['annex-gate']
  if(s.quests.q24?.progress[1]){
    s.flags['relay-calibrated']=true;s.flags['relay-source']='ward';s.flags['relay-return']='release'
  }else delete s.flags['relay-calibrated']
  if(s.quests.q25?.progress[0])s.flags['inquisitor-cleared']=true
  else delete s.flags['inquisitor-cleared']
}

export const CHAPTER_FOUR:Quest[]=[
  {id:'q22',chapter:4,title:'The Door Without a Roll',category:'Main',giver:'oren',end:'naima',after:'q21',next:'q23',xp:360,gold:120,
    detail:'The sanctuary map leads to Aurel Reach. Read the hospice admissions board, then speak to Naima. Bring what you actually learned in the north, not the stranger’s borrowed certainty.',
    objectives:[ob('visit','pilgrim','Reach the pilgrim city of Aurel Reach','pilgrim'),ob('inspect','admissions-board','Read the hospice admissions board','pilgrim'),ob('talk','naima','Present your northern account to Naima','pilgrim')],
    begin:'The road beyond the outpost’s eastern court descends to Aurel Reach. Its hospice keeps a door outside the Synod’s register. Oren’s account may open another one.',
    finish:['“A witness can change their mind,” Naima says. “A writ cannot. I need to know which you brought.” You lay the account down without offering to improve it.',lore('The sanctuary holds copies of {channel}’s field letters. Not relics: questions, corrections, a failed experiment. Lyra has gone ahead to read the pages the Synod stopped displaying.')]},
  {id:'q23',chapter:4,title:'Letters to Nobody',category:'Main',giver:'naima',end:'testament-table',after:'q22',next:'q24',xp:410,gold:145,prize:'channel-docket',
    detail:lore('Read two of {channel}’s research letters in the Glass Sanctuary. Meet Lyra at the empty vessel seat. A missing woman’s work is not an instruction to replace her.'),
    objectives:[ob('inspect','echo-first-letter','Read the letter about consent','sanctuary'),ob('inspect','echo-second-letter','Read the corrected experiment','sanctuary'),ob('inspect','testament-table','Speak with Lyra at the empty seat','sanctuary')],
    begin:'The first letter is by the west basin. The correction is in the eastern reading room. Read both. Institutions are excellent at framing the page before the word “however.”',
    finish:[lore('The letters bear {channel}’s research cipher, cross-referenced in the ward log. They establish an investigation, not where she is now. Her correction rejects a permanent vessel: a connection without a way to withdraw is a captivity.'),'Lyra will not inherit the seat. Her alternative is written in the margin: divide the work, and put the release within everyone’s reach. The sealed laboratory below holds the original circuit.']},
  {id:'q24',chapter:4,title:'The Mercy Clause',category:'Main',giver:'naima',end:'mercy-console',after:'q23',next:'q25',xp:440,gold:160,
    detail:'Read the Crown–Synod contract in the Mercy Annex. Test the feed and return selectors without passing a load through a person. Then choose a patient-controlled relay or an immediate disconnection. The ordinary wards depend on what you do.',
    objectives:[ob('inspect','annex-contract','Read the joint research contract','annex'),ob('puzzle','testament-relay','Calibrate a circuit anyone can release','annex'),ob('inspect','mercy-console','Decide how to disconnect the vessel seat','annex')],
    begin:'Source to the ward circuit. Return to a release any hand can reach. The subject must not carry the load, and a keeper must not own the exit. Those are Lyra’s conditions—not the Synod’s.',
    finish:['The lab’s approval has two seals: the Crown supplied the names; the Synod called the binding care. Neither can claim the other invented it. Your courier number appears on the delivery receipt.','The inner grating rises. Serev is still at the controls. The Inquisitor has kept the ward lamps burning by refusing to count who is inside them.']},
  {id:'q25',chapter:4,title:'The Light That Can Refuse',category:'Main',giver:'mercy-console',end:'annex-release',after:'q24',next:'q26',xp:650,gold:230,prize:'release-edge',
    detail:'Defeat Serev, the Radiant Inquisitor, without accepting the empty seat. Use the manual release beyond the arena. The freed patients will choose their own names and destinations.',
    objectives:[ob('kill','inquisitor','Defeat the Radiant Inquisitor','annex'),ob('inspect','annex-release','Open the patients’ manual release','annex')],
    begin:'The prismatic fan has gaps. The ring has a safe centre. Serev’s last command strikes the ground, not the person you have already moved away. Reach the manual release behind the dais.',
    finish:['Serev lets the staff fall. “When the lamps go out, they will ask who kept them burning.” “Then answer with the names of the people you used,” you say. “Not with mine.”','Lyra opens the first door and waits. A patient asks for a coat before giving a name. Naima brings the coat. No one makes the name a condition.','In the unbound docket, your sibling has refused a transfer to the Crown’s citadel. The refusal was logged, then overruled. Their handwriting ends with an instruction to you: “Bring the refusal too. Do not let them turn me into your reason to obey.”']},
  {id:'q26',chapter:4,title:'The Hand That Closes the Book',category:'Main',giver:'naima',end:'naima',after:'q25',xp:490,gold:175,
    detail:'Return the unbound research to Naima. Decide whether release instructions belong in a public commons or in independent wardkeepers’ escrow. Patient identities stay private in either case. Your preparations and witnesses determine how safely the work can continue.',
    objectives:[ob('talk','naima','Decide who may hold the release instructions','pilgrim')],
    begin:'The patients keep their own names. This decision is about the mechanism. Public instructions can be copied by a pursuer too. A wardkeepers’ escrow can be captured. Tell me which risk you will take responsibility for.',
    finish:[lore('Lyra signs as a healer, not a Channel. Beside {channel}’s correction, she leaves room for another hand to disagree. The empty seat stays empty.'),'The Crown’s transfer order points toward the citadel. You pack the refusal above the commission. Whoever meets you at the next gate will have to read them in that order.']},
  {id:'side-rounds',chapter:4,title:'The Last Ordinary Errand',category:'Side',giver:'naima',end:'naima',after:'q22',xp:260,gold:95,prize:'handlamp',
    detail:'Restore the hospice’s hand-operated water pump. If the laboratory feed fails, the patients will still have water and the wardkeepers can stay. Work done in their presence can earn a countersignature that no northern writ can compel.',
    objectives:[ob('inspect','manual-pump','Restore the hospice hand pump','pilgrim')],
    begin:'The enchanted basin works until someone wins an argument downstairs. The hand pump works until someone forgets to grease it. I can plan for the second one. The canal path is watched—come back safely.',
    finish:['Naima works the pump twice, then hands the cup to a waiting child. “Not holy water. Better. Predictable.” The wardkeepers put their names beside yours on the repair slip.','There are lamps and water if the feed goes dark. Take the handlamp. It does not need anyone to believe in it.']},
]

export const LYRA_REFUSAL=[
  {speaker:'lyra',text:'They left a seat with my name on it. Not because I agreed. Because the instrument answered when I walked in.'},
  {speaker:'hero',text:'If you refuse, the route to my sibling closes with it.'},
  {speaker:'lyra',text:'I know. I am refusing the seat, not the people behind it. Read the correction with me. We can build a connection that ends when someone lets go.'},
  {speaker:'hero',text:'Then my strand is a reference, not another battery. We test the release before we connect anyone.'},
  {speaker:'lyra',text:'And I decide when my hand comes away. That has to be true even when you are frightened of losing them.'},
]
