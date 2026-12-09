import source from '../../public/art/redesign/manifest.json'
import { npcLook, type Look } from '../data/npcs'
import { personaId } from '../data/chronicle'
import type { Facing, RegionId } from './types'

export const ART_GROUPS = ['human','enemy','terrain','props','features','items','skills','effects','ui'] as const
export type ArtGroup = typeof ART_GROUPS[number]
export type ImageAsset = { url:string; size:[number,number] }
export type ActorAsset = { url:string; cell:[number,number]; rows:string[]; frames:number; footPad:number }
export type TerrainAsset = { url:string; cell:[number,number]; rows:string[]; columns:number }
export type EffectAsset = { url:string; cell:[number,number]; frames:number; fps:number }
export type UiAsset = { url:string; cell:[number,number]; columns:number; rows:number }
export type Manifest = {
  version:1; human:Record<string,ActorAsset>; enemy:Record<string,ActorAsset>; terrain:Record<string,TerrainAsset>
  props:Record<string,ImageAsset>; features:Record<string,ImageAsset>; items:Record<string,ImageAsset>; skills:Record<string,ImageAsset>
  effects:Record<string,EffectAsset>; ui:Record<string,UiAsset>
}
export type Asset = ImageAsset | ActorAsset | TerrainAsset | EffectAsset | UiAsset
export type AssetRef = { key:string; asset:Asset; group:ArtGroup }
const object = (v:unknown):v is Record<string,unknown> => !!v && typeof v==='object' && !Array.isArray(v)
const integer = (v:unknown,max=2048):v is number => Number.isInteger(v) && Number(v)>0 && Number(v)<=max
const pair = (v:unknown):v is [number,number] => Array.isArray(v) && v.length===2 && v.every(n=>integer(n))
const sequence = (v:unknown,expected:readonly string[]) => Array.isArray(v) && v.length===expected.length && expected.every((s,i)=>v[i]===s)
export const GROUND_ROWS = ['grass','path','stone','water','bridge','moss','wall','slate','snow','abyss','cobbles','marble','grate'] as const
export const FACING_ROWS:readonly Facing[] = ['south','west','east','north']
export function validAsset(group:ArtGroup,v:unknown):v is Asset {
  if(!object(v)||typeof v.url!=='string'||!/^\/art\/redesign\/[a-zA-Z0-9_/-]+\.png$/.test(v.url))return false
  if(['props','features','items','skills'].includes(group))return pair(v.size)
  if(!pair(v.cell))return false
  if(group==='human'||group==='enemy')return v.frames===9 && v.footPad===3 && sequence(v.rows,group==='human'?FACING_ROWS:['native','mirrored']) && (group!=='human'||v.cell[0]===60&&v.cell[1]===54)
  if(group==='terrain')return v.columns===5 && v.cell[0]===16 && v.cell[1]===16 && sequence(v.rows,GROUND_ROWS)
  if(group==='effects')return v.frames===8 && integer(v.fps,60)
  return group==='ui' && integer(v.columns,16) && integer(v.rows,16)
}
export function validateManifest(value:unknown):string[] {
  if(!object(value))return ['Manifest must be an object']
  const errors:string[]=[]
  if(value.version!==1)errors.push('Unsupported manifest version')
  for(const group of ART_GROUPS){
    const entries=value[group]
    if(!object(entries)){errors.push(`Missing group: ${group}`);continue}
    for(const [id,asset] of Object.entries(entries))if(!validAsset(group,asset))errors.push(`Invalid ${group}/${id}`)
  }
  return errors
}
// Bad optional art must never prevent a save from reaching the world. Tests enforce the shipped contract.
const raw:unknown=source
const safe = Object.fromEntries(ART_GROUPS.map(group=>[group,
  object(raw)&&raw.version===1&&object(raw[group])?Object.fromEntries(Object.entries(raw[group]).filter(([,a])=>validAsset(group,a))):{},
]))
export const ART = {version:1,...safe} as Manifest
export function assetRef(group:ArtGroup,id:string):AssetRef|undefined {
  const entries=ART[group]
  if(!Object.hasOwn(entries,id))return undefined
  return {key:`redesign-${group}-${id}`,asset:entries[id],group}
}
export function humanAsset(look:Look,person?:string):AssetRef|undefined {
  const id=person&&personaId(person),named=id&&npcLook(id)
  if(named&&(['classId','dye','skin','style'] as const).every(k=>named[k]===look[k])){
    const ref=assetRef('human',id!);if(ref)return ref
  }
  return assetRef('human',`${look.classId}-${look.dye}-${look.skin}-${look.style}`)
}
export function humanFrame(facing:Facing,frame:number):number {
  const row=FACING_ROWS.indexOf(facing)
  return Math.max(0,row)*9 + Math.max(0,Math.min(8,Math.trunc(Number.isFinite(frame)?frame:0)))
}
export const terrainAsset=(region:RegionId)=>assetRef('terrain',region)
export function variantAsset(group:'props'|'features',kind:string,variant=0):AssetRef|undefined {
  // Exit/rune/wheel variants encode state. Never wrap an invalid state into an unlocked one.
  if(group==='features'&&['exit','rune','wheel','sourceDial','returnDial','pump'].includes(kind))return Number.isInteger(variant)&&variant>=0&&variant<=2?assetRef(group,`${kind}-${variant}`):undefined
  if(!Number.isInteger(variant)||variant<0)return undefined
  return assetRef(group,`${kind}-${variant}`)??assetRef(group,`${kind}-${variant%3}`)
}
export function assetDimensions(asset:Asset):[number,number] {
  if('size' in asset)return asset.size
  const cols='frames' in asset?asset.frames:asset.columns
  const rows='rows' in asset?Array.isArray(asset.rows)?asset.rows.length:asset.rows:1
  return [asset.cell[0]*cols,asset.cell[1]*rows]
}
