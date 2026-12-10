import { SUPPORT_QUESTS } from './chapterSupplies'
import { CHAPTER_FIVE } from './chapterFive'
import { CHAPTER_SIX } from './chapterSix'
import { AFTERMATH_QUESTS } from './aftermath'
import { CHAPTER_FOUR } from './chapterFour'
import { CHAPTER_THREE } from './chapterThree'
import type { Objective, Quest, Save } from '../game/types'
import { CHAPTER_TWO } from './chapterTwo'
const obj = (event:Objective['event'],target:string,count:number,label:string,map:Objective['map']):Objective=>({event,target,count,label,map})
const definitions: Quest[] = [
  { id:'q1',title:'A Name Beneath the Bell',detail:'A riderless horse brought your old order’s commission to Lumenford. Now a spark calls you by your sibling’s childhood nickname for you. Dispel it, then ask Tarek who sent the patrol.',category:'Main',giver:'tarek',end:'tarek',next:'q2',xp:54,gold:26,
    objectives:[obj('move','village',40,'Take a few steps in the village','village'),obj('kill','omen',1,'Dispel the Fractured Spark','village')],
    begin:'That spark is reaching for your mark. Watch its light; move when it gathers. We can argue about the commission when it stops trying to kill you.',finish:['Bess told me about the riderless horse. I recognised the seal before you did. I should have said so. That patrol carried an order I was not supposed to question.','“And the voice?” you ask. Tarek looks at your closed hand. “Clear the eastern road. Let us find someone who came back with answers.”'] },
  { id:'q2',title:'The Road of Broken Oaths',detail:'Refugees are trapped behind the corrupted slimes on Whisperpine Road. Clear the first bend so the injured can reach Lyra—and so the Crown cannot quietly close the route behind its missing patrol.',category:'Main',giver:'tarek',end:'tarek',after:'q1',next:'q3',xp:90,gold:43,prize:'edge',
    objectives:[obj('kill','slime',3,'Defeat corrupted slimes','road')],begin:'Three wagons at the bridge. One driver cannot remember who is under his blanket. Clear the bend; I will keep the gate open. Let the slimes follow you one at a time.',finish:['The wagons made it. A woman thanked me for opening my own gate. That is what passes for courage in a uniform now.','The patrol left this armament behind. Take it. Lyra has a patient who knows the broken-eye seal on your commission.'] },
  { id:'q3',title:'The Healer’s Promise',detail:'Lyra refuses to surrender a patient whose name has vanished from the medical roll. Bring three sprigs of moonmint from the road to break their fever before the Crown’s clerks arrive.',category:'Main',giver:'lyra',end:'lyra',after:'q2',next:'q4',xp:100,gold:33,prize:'hp',
    objectives:[obj('collect','herb',3,'Gather sprigs of moonmint','road')],begin:'The clerk crossed out a bed. There is still someone in it. Three sprigs of moonmint, blue tips only. I can hear their name when they sleep. I intend to be here when they wake.',finish:['There. The fever is easing. The Synod taught me to pray before touching an unlisted patient. I learned to touch them first.','“Could you hear my sibling?” you ask. Lyra does not promise. “Bring me something they chose to leave you. Seris at the pilgrims’ camp knows what your mark is.”'] },
  { id:'q4',title:'The Mark of the Veil',detail:'Seris recognises your mark as ritual work, not a blessing. Speak to her at the pilgrims’ camp, then touch the fractured waystone by the pool. It may remember what your old order concealed.',category:'Main',giver:'seris',end:'seris',after:'q3',next:'q5',xp:111,gold:48,
    objectives:[obj('talk','seris',1,'Ask Seris about the mark','road'),obj('inspect','veilstone',1,'Examine the fractured waystone','road')],
    begin:'A strand of the barrier is caught in your skin. Not a prophecy. Someone put it there, and someone else paid to keep you alive. The waystone may retain a voice I cannot.',finish:['“Little Lantern. Take my hand.” Seris stops when you repeat the words. “That is a memory, not an invitation. Please do not answer it yet.”','You ask who paid. She looks toward the forest. “Find the patrol’s survivor. You deserve a witness who is not me.”'] },
  { id:'q5',title:'The Hunt in Hollowwood',detail:'The corrupted wolves circle a wounded sentinel in Hollowwood. Break the pack and reach the shelter before the last witness to the patrol disappears too.',category:'Main',giver:'seris',end:'guard',after:'q4',next:'q6',xp:134,gold:50,prize:'wraps',
    objectives:[obj('kill','wolf',3,'Defeat Gloamfang wolves','forest')],begin:'The wolves follow the scent of a broken binding. Watch their shoulders before they leap. A sentinel is still alive beyond the bend.',finish:['My horse found Lumenford? Good. There were two of us. I know because someone tied this bandage, and I cannot reach that knot.','My partner stayed at the old camp with the dispatch. I cannot recall their face. I can still feel them shoving me onto the horse. Please bring back the order.'] },
  { id:'q6',title:'The Order to Forget',detail:'Recover the sealed dispatch from the abandoned camp in southern Hollowwood. The sentinel needs proof that a partner existed; you need to know why your old order’s seal appears on a Crown commission.',category:'Main',giver:'guard',end:'guard',after:'q5',next:'q7',xp:140,gold:55,
    objectives:[obj('collect','dispatch',1,'Recover the sealed dispatch','forest')],begin:'South of here, past the root bridge. Look for the overturned crate. If you hear my voice calling from the camp, keep walking. I am staying here.',finish:['“Open the seal. Strike the witnesses from the roll.” Dated before anyone went missing. The Crown did not send us to stop this. They sent us to finish it.','Your order countersigned it. Tarek’s name is on the earlier warrant. Take both back to him. Do not let him pretend the ink is someone else’s.'] },
  { id:'q7',title:'Oaths We Break',detail:'Return to Lumenford and confront Tarek with the dispatch. Ask him to accompany you as a witness, not a commander. Lyra has her own investigation and can fill your second companion slot.',category:'Main',giver:'tarek',end:'tarek',after:'q6',next:'q8',xp:120,gold:48,prize:'brigandine',
    objectives:[obj('recruit','tarek',1,'Recruit Captain Tarek in Lumenford','village')],begin:'Yes. I signed the first warrant. I was told we were sealing a breach, not people. Then I stopped asking. I will walk with you, and when we find a witness, I will listen.',finish:['“Joining me does not settle it,” you say. “No,” Tarek answers. “If there is a hearing, I will still be there.” He folds the warrant, keeping his signature on the outside.','Lyra has packed her own bag. She wants the people behind the voices, not permission to follow. The eastern Oath Gate is the next entry on the patrol’s route.'] },
  { id:'q8',title:'The Gate of the Nameless',detail:'Reach the Oath Gate in north-eastern Hollowwood. Its threshold bears the same broken-eye insignia as the commission—and beneath it, the first notes of a song you used to share with your sibling.',category:'Main',giver:'tarek',end:'ruin',after:'q7',next:'q9',xp:150,gold:56,
    objectives:[obj('inspect','ruin',1,'Examine the Oath Gate','forest')],begin:'You remember carrying messages through gates like this. Never looking back was part of the training. This time, you will look.',finish:['The gate opens to a melody you have been humming wrong for years. The missing note is followed by a small laugh. Your sibling used to wait for you to make that mistake.','On the threshold: “Ember remembers what the water takes; only then may the thorn be laid.” Beyond it, the Spire is still holding something in.'] },
  { id:'q9',title:'The Fallen Spire',detail:'Enter the Fallen Spire, defeat two bound guardians, and awaken the three runes. Ember, Tide, Thorn is both a lock and a promise: the seal must remember its prisoners before it can release them.',category:'Main',giver:'ruin',end:'oath-door',after:'q8',next:'q10',xp:188,gold:76,prize:'mp',
    objectives:[obj('visit','spire',1,'Enter the Fallen Spire','spire'),obj('kill','guardian',2,'Defeat Spire guardians','spire'),obj('puzzle','runes',1,'Light the runes in the order of the oath','spire')],begin:'The guardians still obey an order whose speaker is gone. Set the three signs right. Breaking every chain at once could break the people held inside them.',finish:['Ember. Tide. Thorn. The latch answers, and for a moment you hear breathing on the other side. More than one person.','A forest guardian kneels beyond the door. Roots have grown through the sealing iron in its chest. It is not defending the experiment. It is caught in it.'] },
  { id:'q10',title:'The Heart of the First Oath',detail:'Free the Gloomroot Warden and recover the Oath Shard. Use the return gate to bring it to Tarek in Lumenford. The memory inside may explain who bought your survival—and whether the Crown can be trusted with the truth.',category:'Main',giver:'oath-door',end:'tarek',after:'q9',next:'q11',xp:305,gold:132,prize:'pendant',
    objectives:[obj('kill','warden',1,'Defeat the Gloomroot Warden','spire'),obj('collect','shard',1,'Recover the Oath Shard','spire')],
    begin:'Move when the earth glows. After the strike, the roots part around the sealing iron. Give the Warden a way to let go.',finish:['The shard shows Seris beside Malrec, two figures inside their seal. One lies still. The other says, “Take my name instead. Let them wake.” You recognise the way your sibling pauses before a difficult word.','“I carried their orders without reading them,” you say. “I will not do that again.” Tarek lays down his pen. “Then you decide. Hide the shard, or put the Crown on notice—with my signature.”'] },
  { id:'side-lamps',title:'A Light Left Burning',detail:'Bess keeps two lamps at the gate even though the watchbook insists there was only one rider. Bring Veil Dust to rekindle the second flame.',category:'Side',giver:'bess',end:'bess',xp:85,gold:50,prize:'cleanse',
    objectives:[obj('collect','essence',2,'Gather Veil Dust','road')],begin:'They told me to put the spare lamp away. It is not spare. Bring me two pinches of that dust and I will get it burning again.',finish:['Warmer than before. Good. Whoever is out there will not have to guess which gate is home. Here—take a prayer. No one should have to buy their way through the dark.'] },
  { id:'side-iron',title:'The Iron Beneath the Pines',detail:'Mara is forging nameplates for the refugees, including people absent from the official census. Find two veins of Pine-Iron Ore off the road.',category:'Side',giver:'mara',end:'mara',xp:74,gold:62,prize:'buckler',
    objectives:[obj('collect','ore',2,'Gather Pine-Iron Ore','road')],begin:'A clerk can scrape a page. Let him try a steel nameplate. Two pieces of pine-iron. And do not tell him I suggested the hammer.',finish:['Uneven letters. I am a smith, not a poet. Still, the child recognised their mother’s name. Take this buckler; it is much better than my handwriting.'] },
  { id:'side-bats',title:'The Road After Dark',detail:'Corin’s mule carries blankets for the families at the gate, but will not pass the twilight bats near the old pool. Clear two roosting bats so the deliveries can resume.',category:'Side',giver:'corin',end:'corin',xp:82,gold:58,prize:'boots',
    objectives:[obj('kill','bat',2,'Defeat twilight bats','road')],begin:'The mule will face a soldier. A bat? Absolutely not. The blankets are getting damp and she is winning the argument.',finish:['Blankets delivered. She would like you to know she was guarding the cart, not hiding behind it. These boots are yours. The gratitude is mine, not hers.'] },
  { id:'side-lyra',title:'What the Light Carries',detail:'Lyra believes the Hollowwood wisps carry erased voices rather than curses. Release two of them so she can listen without the Synod deciding who deserves to be heard.',category:'Side',giver:'lyra',end:'lyra',after:'q7',xp:135,gold:68,prize:'focus',
    objectives:[obj('kill','wisp',2,'Release the restless Veil Wisps','forest')],begin:'One of them knows the street where I grew up. The Synod calls that temptation. I call it a reason to listen. Break the binding gently if you can.',finish:['A woman asked whether her garden still had pears. Not for revenge. Not salvation. Pears. I am writing down the address. We will tell her if we find it.'] },
]
export const QUEST_LIST = [...definitions, ...CHAPTER_TWO, ...CHAPTER_THREE, ...CHAPTER_FOUR, ...AFTERMATH_QUESTS,...SUPPORT_QUESTS,...CHAPTER_FIVE,...CHAPTER_SIX]
export const QUESTS:Record<string,Quest> = Object.fromEntries(QUEST_LIST.map(q=>[q.id,q]))
// Existing release saves used the same version and ended before this quest existed.
export function restoreChapterEntry(s:Save) {
  if(s.quests.q10?.state==='done'&&!s.quests.q11) {
    s.quests.q11={state:'active',progress:[Number(s.region==='pass'),0]}
    if(!s.quests[s.tracked]||s.quests[s.tracked].state==='done')s.tracked='q11'
  }
}
/** The same version-one save shape can safely acquire the additive northern chapter. */
export function restoreNorthernEntry(s:Save){
  if(s.quests.q16?.state==='done'&&!s.quests.q17){
    s.quests.q17={state:'active',progress:[Number(s.region==='covenant'),0]}
    if(!s.quests[s.tracked]||s.quests[s.tracked].state==='done')s.tracked='q17'
  }
}
/** Version-one journeys gain the pilgrim road without inventing earlier consent or evidence. */
export function restoreTestamentEntry(s:Save){
  if(s.quests.q21?.state==='done'&&!s.quests.q22){
    s.quests.q22={state:'active',progress:[Number(s.region==='pilgrim'),0,0]}
    if(!s.quests[s.tracked]||s.quests[s.tracked].state==='done')s.tracked='q22'
  }
}
export const NPC_TEXT: Record<string,string> = {
  naima:'A name is not an admission fee. Leave room on the page for the person who has not decided what to tell you.',
  oren:'A witness can be wrong without being a liar. Make room for that before you ask me to remember.',
  tarek:'I keep the warrant where I can see it now. A signature is not something you leave behind when you take off a uniform.',
  lyra:'If it hurts, say so. Neither Light nor Darkness gets to make a virtue of your silence.',
  corin:'The scales are honest. The mule is considering her position. What do you need?', mara:'A nameplate ought to outlast the person who tried to erase it.',
  seris:'I used to call uncertainty a flaw in the research. Now I wish I had left more room for it.', guard:'There were two of us. I will keep saying it until someone writes it down.',
  veyra:'You still check the wax before the address. The order trained us both. Some habits are harder to lose than a commission.',
  iona:'The public register says who is allowed to exist. My second one says who actually knocked on the door.',
  mira:'The marks by my door always climbed faster in the summer.', gatekeeper:'An unsigned name cannot pass. Your boots, however, are not on my list.',
  bess:'Two lanterns. I do not care what the book says.', ellan:'A courier left a cup at the inn once. You keep looking at it. Was it someone you knew?',
}
