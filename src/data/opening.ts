import { lore } from './continuity'
export type ChapterNumber = 1 | 2
export type OpeningScene = {
  id: string; title: string; place: string; moment: string; art: string; focus: string; accent: string; text: string
  line?: { speaker: 'bess' | 'tarek'; text: string }
  next: string
}

/** The same scene IDs, routes and deferred-save flow as the original release. */
export const OPENINGS: Record<ChapterNumber, readonly OpeningScene[]> = {
  1: [
    {
      id:'morning-bell', title:'The Morning Bell', place:'Lumenford Valley', moment:'After the eclipse',
      art:'/art/opening/lumen-ridge.webp', focus:'56% 52%', accent:'#e0b787',
      text:lore('Seven years after the conflict in {homeland}, you earn your living carrying other people’s orders. You once trained with a splinter order of the {order}. Now you keep a second cup in your pack for a sibling whose name you can no longer say. At Lumenford’s gate, Bess is still waiting for two riders.'),
      next:'Go to the gate',
    },
    {
      id:'empty-line', title:'The Empty Line', place:'East Gate', moment:'First light',
      art:'/art/opening/watchbook.webp', focus:'53% 54%', accent:'#ecbd7a',
      text:'A riderless horse stumbles through the gate. In its saddlebag: a sealed commission bearing your old order’s broken-eye insignia. Bess opens the watchbook. Beneath your thumb, a rider’s name thins to nothing. The paper is dry.',
      line:{speaker:'bess',text:'Two lanterns for two riders. Why does this book say there was only one?'},
      next:'Follow the sound',
    },
    {
      id:'mark-answers', title:'The Mark Answers', place:'Lumenford Square', moment:'Dawn',
      art:'/art/lumenford.webp', focus:'40% 56%', accent:'#c7a6e3',
      text:'The locked bell tower rings. Your palm burns. A spark in the square calls you “Little Lantern”—a childhood nickname only your sibling used. Tarek reaches for the commission. You close your hand over it. “Who gave the order to strike out that name?”',
      line:{speaker:'tarek',text:'That is the question I hoped no one would ask. First, get out of its light.'},
      next:'Enter Lumenford',
    },
  ],
  2: [
    {
      id:'oath-shard-recap', title:'What the Roots Kept', place:'The Fallen Spire', moment:'Previously',
      art:'/art/eclipse-title.webp', focus:'68% 53%', accent:'#d5b29b',
      text:'You followed a stolen name to the Fallen Spire. Tarek admitted signing erasure orders; Lyra refused to abandon the people still caught inside them. The freed Warden left an Oath Shard. Within it, beside Seris and Malrec, someone offered their own name in exchange for your life.',
      next:'Take the north road',
    },
    {
      id:'ashen-recap', title:'Snow on the Pass', place:'Ashen Pass', moment:'The next morning',
      art:'/art/opening/ashen-overlook.webp', focus:'56% 48%', accent:'#abd4dd',
      text:lore('The voice might be your sibling’s. A damaged travel record from {homeland} offers a second lead: an assassin who refused both Light and Darkness. No witness agrees on a name. At the overlook, Veyra wears your old order’s cipher on the inside of her cuff. She has been expecting you.'),
      line:{speaker:'tarek',text:'I can put my name on a warning to the Crown. Or keep the shard out of their hands. It is your evidence—not another order for you to carry.'},
      next:'Enter Ashen Pass',
    },
  ],
}
