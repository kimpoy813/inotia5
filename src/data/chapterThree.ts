import type { Objective, Quest } from '../game/types'
import { lore } from './continuity'
const ob=(event:Objective['event'],target:string,label:string,map:Objective['map']):Objective=>({event,target,count:1,label,map})

/** An additive chapter. The first sixteen quest contracts and their outcomes are unchanged. */
export const CHAPTER_THREE:Quest[]=[
  {id:'q17',chapter:3,title:'The Letter That Wasn’t Sent',category:'Main',giver:'iona',end:'oren',after:'q16',next:'q18',xp:280,gold:95,
    detail:'The northern coordinates lead to the splinter order’s abandoned outpost. Meet Oren, a courier who stopped delivering commissions when he learned what they contained.',
    objectives:[ob('visit','covenant','Reach the Ashen Covenant outpost','covenant'),ob('talk','oren','Ask Oren about the obsolete cipher','covenant')],
    begin:'The northern gate is open. I sent the coordinates ahead, not the names. A courier called Oren answered with the same cipher. He asked whether you had read your commission.',
    finish:['You used to leave without reading the address twice. Your sibling always checked it for you. Yes, I knew you both. No, I will not sell you a perfect memory of them.','The order kept a second signature register below the east gate. Read it beside the sealed commission. Do not ask Veyra which page to open. Ask why she knows.']},
  {id:'q18',chapter:3,title:'The Hand Beneath the Seal',category:'Main',giver:'oren',end:'kill-order',after:'q17',next:'q19',xp:330,gold:110,prize:'covenant-key',
    detail:'Compare the training hall’s signature register with Veyra’s commission. Whatever the order wrote about you, it does not get to make your next decision.',
    objectives:[ob('inspect','signature-register','Read the countersignature register','training'),ob('inspect','kill-order','Open the sealed termination order','training')],
    begin:'A signature proves who accepted an order. It does not prove they obeyed. Find both pages before you decide what to do with her.',
    finish:['The commission bears your delivery number. Under “recovery refused”: terminate the courier, retrieve the strand. Veyra’s signature is below it. The completion space is blank.']},
  {id:'q19',chapter:3,title:'What Snow Remembers',category:'Main',giver:'oren',end:'oren',after:'q18',next:'q20',xp:350,gold:120,
    detail:lore('Oren remembers sheltering a stranger who called himself {assassin}. The Veil can manufacture memories. Compare the training hall’s chalk calendar with the footprints at the ruined shrine before trusting the account.'),
    objectives:[ob('inspect','echo-chalk','Read the surviving chalk calendar','training'),ob('inspect','echo-footprints','Examine the old shrine’s threshold','witness')],
    begin:'I remember a man arriving before the thaw. I remember his name more clearly than his face. That should frighten you. The shrine can make certainty feel like kindness.',
    finish:['The calendar records a flood. The threshold preserves a bootprint in dried silt, not snow. Someone visited after the thaw. The man in Oren’s winter memory has no footprints.']},
  {id:'q20',chapter:3,title:'A Commission in Ash',category:'Main',giver:'oren',end:'unbinding-brazier',after:'q19',next:'q21',xp:530,gold:190,prize:'oathsteel',
    detail:'The shrine has accepted your account. Defeat Hadrik, the Covenant’s executioner, and open his unbinding brazier. Recover the real message without letting the order choose whose life pays for it.',
    objectives:[ob('kill','executioner','Defeat the Covenant Executioner','witness'),ob('inspect','unbinding-brazier','Unseal the message at the brazier','witness')],
    begin:'Hadrik did not leave when the outpost was evacuated. He still thinks a completed commission can make an innocent person out of him. Show him the blank space.',
    finish:[lore('Hadrik’s blade catches in the floor. “I was told the next order would release me.” You lay the unsigned completion beside it. “Then this one ends here.” In the brazier is a message from a sanctuary investigating {channel}’s missing work.'),'A second scrap carries your sibling’s hand: “I agreed to save you. I did not agree to be kept. If this reaches you, bring someone who knows the difference.” You fold it yourself.']},
  {id:'q21',chapter:3,title:'The Witness, Not the Memory',category:'Main',giver:'oren',end:'oren',after:'q20',xp:410,gold:150,
    detail:'Oren can testify about a visitor and the order’s commissions—not prove the stranger’s identity. Decide whether to protect his right to refuse, or bind his account into a sealed writ. Your investigation and your treatment of Veyra affect his answer.',
    objectives:[ob('talk','oren','Decide how Oren’s testimony will be carried','covenant')],
    begin:'You have a message in a living person’s handwriting. That is more than I can give you about the stranger. What do you want me to put my name to?',
    finish:[lore('The sanctuary’s map points toward the pilgrim city. {channel} was investigating the same vessel research before anyone asked Lyra to inherit it. Lyra closes the map. “We follow her questions. Not someone else’s instructions.”'),'You leave with a direction, not a recovered legend. Your sibling has asked to be found. This time, the commission is one you choose to carry.']},
  {id:'side-hearth',chapter:3,title:'A Door with Two Hinges',category:'Side',giver:'oren',end:'oren',after:'q17',xp:185,gold:75,prize:'hearthpin',
    detail:'Oren wants the refuge to open from both sides. Recover the broken latch in the training hall and bring it back. A place of safety should never become another cell.',
    objectives:[ob('inspect','echo-latch','Recover the two-sided refuge latch','training')],
    begin:'The old lock only opens from outside. They called that protection. Find the second latch in the training hall. I would rather have a draught than another prisoner.',
    finish:['Oren shuts the door, opens it from inside, then does it again. “Just checking.” The third time, Lyra holds it for him.','Take the hearth pin. If someone tells you the safest door has no handle, show them which side you put it on.']},
]
export const COVENANT_ORDER_LINES=[
  {speaker:'veyra',text:'I signed it before I saw you at the pass. I told myself recovering the shard would make the other instruction unnecessary.'},
  {speaker:'hero',text:'You let me sleep beside someone who had agreed to kill me.'},
  {speaker:'veyra',text:'Yes. I have explanations. None of them change that sentence. The side stair still answers my seal. Whether you trust me with it is yours to decide.'},
]
