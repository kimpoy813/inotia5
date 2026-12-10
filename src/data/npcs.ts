import { COMPANIONS } from './classes'
import type { ClassId } from '../game/types'
export type Look = { classId:ClassId; skin:number; dye:number; style:number }
const LOOKS:Record<string,Look>={
  naima:{classId:'priest',dye:1,skin:3,style:1},
  oren:{classId:'ranger',dye:4,skin:2,style:0},'veyra-covenant':COMPANIONS.veyra,
  tarek:COMPANIONS.tarek,lyra:COMPANIONS.lyra,seris:{classId:'warlock',dye:2,skin:3,style:1},
  guard:{classId:'warrior',dye:3,skin:0,style:1},mara:{classId:'warrior',dye:0,skin:2,style:1},corin:{classId:'ranger',dye:4,skin:1,style:0},
  veyra:COMPANIONS.veyra, 'veyra-city':COMPANIONS.veyra, 'seris-archive':{classId:'warlock',dye:2,skin:3,style:1},
  iona:{classId:'priest',dye:3,skin:1,style:1},mira:{classId:'ranger',dye:2,skin:3,style:0}, gatekeeper:{classId:'knight',dye:5,skin:0,style:0},
  ren:{classId:'ranger',dye:1,skin:1,style:0},'forge-city':{classId:'warrior',dye:1,skin:2,style:1},
  ellan:{classId:'ranger',dye:1,skin:2,style:1},bess:{classId:'priest',dye:3,skin:1,style:1},
  'c5-ilan':{classId:'warrior',dye:5,skin:0,style:0},'c5-sela':{classId:'ranger',dye:0,skin:1,style:1},'c5-edrin':{classId:'knight',dye:1,skin:2,style:0},
  'c6-halden':{classId:'warlock',dye:2,skin:3,style:1},'c6-orla':{classId:'knight',dye:4,skin:1,style:0},'c6-mirae':{classId:'priest',dye:1,skin:0,style:1},
  'c6-bren':{classId:'assassin',dye:3,skin:2,style:0},'c6-yesra':{classId:'ranger',dye:5,skin:1,style:0},'c6-vesper':{classId:'warlock',dye:0,skin:2,style:0},
}
export function npcLook(id:string){return LOOKS[id]}
