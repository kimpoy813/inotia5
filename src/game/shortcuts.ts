import type { ClassId, Save } from './types'

export const SHORTCUT_KEY='veilbound-shortcuts-v1'
export type SkillSlot=0|1|2|3|4|5
export type ShortcutPage=[SkillSlot,SkillSlot,SkillSlot,SkillSlot]
export type ShortcutLayout={page:0|1;pages:[ShortcutPage,ShortcutPage]}
export type ShortcutBook={version:1;characters:Record<string,ShortcutLayout>}
export const defaultShortcuts=():ShortcutLayout=>({page:0,pages:[[0,1,2,3],[4,5,0,1]]})
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const characterKey=(key:string)=>/^[1-3]:(knight|assassin|warlock|priest|ranger|warrior):(hero|tarek|lyra|veyra)$/.test(key)
const slot=(v:unknown):v is SkillSlot=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<=5
const page=(v:unknown):v is ShortcutPage=>Array.isArray(v)&&v.length===4&&v.every(slot)&&new Set(v).size===4
export function parseShortcutLayout(v:unknown):ShortcutLayout|null{
  if(!object(v)||(v.page!==0&&v.page!==1)||!Array.isArray(v.pages)||v.pages.length!==2||!v.pages.every(page)||new Set(v.pages.flat()).size!==6)return null
  return {page:v.page,pages:[[...v.pages[0]],[...v.pages[1]]]}
}
export function parseShortcutBook(v:unknown):ShortcutBook{
  const book:ShortcutBook={version:1,characters:{}}
  if(!object(v)||v.version!==1||!object(v.characters))return book
  for(const [key,value] of Object.entries(v.characters).slice(0,72)){
    if(!characterKey(key))continue
    const layout=parseShortcutLayout(value);if(layout)book.characters[key]=layout
  }
  return book
}
export const shortcutCharacter=(s:Pick<Save,'slot'|'controlled'|'hero'>)=>`${s.slot}:${s.hero.classId}:${s.controlled}`
/** Swap within a page; repair the other page if replacing the last copy of a skill.
 * Both tonics are fixed outside these four editable slots, so customization cannot remove them.
 */
export function assignShortcut(value:ShortcutLayout,p:0|1,index:number,skill:SkillSlot):ShortcutLayout{
  const layout=parseShortcutLayout(value)??defaultShortcuts()
  if((p!==0&&p!==1)||!Number.isInteger(index)||index<0||index>3||!slot(skill))return layout
  const row=layout.pages[p],old=row[index],duplicate=row.indexOf(skill)
  if(duplicate>=0)row[duplicate]=old
  row[index]=skill
  for(let missing=0;missing<6;missing++){
    if(layout.pages.flat().includes(missing as SkillSlot))continue
    const other=layout.pages[1-p],replace=other.findIndex(s=>layout.pages.flat().filter(v=>v===s).length>1)
    if(replace>=0)other[replace]=missing as SkillSlot
  }
  return layout
}
// Quota/security failures must not discard an assignment when its panel closes.
// These overrides are session-only, validated, bounded by the 72 legal keys.
let unsaved:Record<string,ShortcutLayout>={}
const storedBook=()=>{try{return parseShortcutBook(JSON.parse(localStorage.getItem(SHORTCUT_KEY)??'null'))}catch{return parseShortcutBook(null)}}
export function loadShortcuts(key:string):ShortcutLayout{
  return parseShortcutLayout(unsaved[key]??storedBook().characters[key])??defaultShortcuts()
}
export function storeShortcuts(key:string,layout:ShortcutLayout):boolean{
  const valid=parseShortcutLayout(layout);if(!characterKey(key)||!valid)return false
  unsaved[key]=valid
  try{
    const book=storedBook();Object.assign(book.characters,unsaved)
    localStorage.setItem(SHORTCUT_KEY,JSON.stringify(parseShortcutBook(book)));unsaved={};return true
  }catch{return false}
}
export const shortcutSkillId=(classId:ClassId,slot:SkillSlot)=>`${classId}-${slot+1}`
