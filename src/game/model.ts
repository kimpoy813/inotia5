import { SUPPORT_QUESTS } from '../data/chapterSupplies'
import { AFTERMATH_QUESTS, RECALL_OPENING, chapterComplete, recallRecorded, restoreAftermathEntries, restoreAftermathState } from '../data/aftermath'
import { LYRA_REFUSAL, RELAY_RETURNS, RELAY_SOURCES, RETURN_LABELS, SOURCE_LABELS, TESTAMENT_ART, restoreTestamentState, sanctuaryRoute, testamentAccountable, testamentCare } from '../data/chapterFour'
import { VERDICTS, chapterFiveReady, type Verdict } from '../data/chapterFive'
import { MEMORY_ETHICS, REMEMBRANCES, CHAPTER_SIX_ART, SOVEREIGN_ART, type MemoryEthic, type Remembrance } from '../data/chapterSix'
import { COVENANT_ORDER_LINES } from '../data/chapterThree'
import { lore } from '../data/continuity'
import { COMPANIONS, ROLES } from '../data/classes'
import { BELL_REVELATION, BELL_VISION, ECHO_BY_ID, personaId, personFor, type StoryLine } from '../data/chronicle'
import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies'
import { ITEMS } from '../data/items'
import { MAPS, VILLAGE_START, type Feature, type Spawn } from '../data/maps'
import { NPC_TEXT, QUEST_LIST, QUESTS, restoreChapterEntry, restoreNorthernEntry, restoreTestamentEntry } from '../data/quests'
import { add, countItem, craft, enhance, equip, remove, trade, unequip } from './inventory'
import { distance, open, pathfind, safePoint, sight, slide, vector } from './navigation'
import { BOSS_RULES, angularDistance, casts, closestInLane, inTelegraph, isBoss, rayAngles, retreatFrom, withinArena, type Telegraph } from './patterns'
import { clamp, damage, gainXp, makeCompanion, statsOf } from './progression'
import type { Attribute, Character, CompanionId, DropRecord, Facing, Mode, Point, Quest, QuestEvent, RegionId, Save, Settings, Skill, Slot, StatusId, StatusSpec } from './types'

export type Panel = 'inventory'|'character'|'skills'|'party'|'journal'|'map'|'shop'|'forge'|'settings'|'pause'|'help'|'over'|'shortcuts'
export type ActorKey = 'hero'|CompanionId
export type Focus = { label: string; action: string; x: number; y: number; key: string; feature?: Feature; drop?: DropRecord }
export type Choice = { label: string; run: () => void }
export type Conversation = { speaker: string; portrait: string; origin: string; caption: string; lines: StoryLine[]; index: number; choices: Choice[]; art?: string }
type Effect = { end:number; strength:number; tick:number; source?:Actor }
export type Warning = Telegraph & { start:number; end:number; target:Actor }
export type State = 'idle'|'patrol'|'chase'|'windup'|'recovery'|'return'|'dead'|'stunned'
export type Actor = Point & {
  key:string; character?:Character; foe?:EnemyId; spawn:Point; hp:number; facing:Facing; aim:Point; moving:boolean; state:State;
  path:Point[]; replan:number; basicAt:number; inv:number; nextPotion:number; skills:Record<string,number>; effects:Partial<Record<StatusId,Effect>>;
  animation?:{ id:'slash'|'cast'|'dash'|'hurt'; until:number }; roll?:{ until:number; dir:Point; speed:number }; warning?:Warning; phase:number;
  pattern:number; recovery:number; hurt:number; deadAt:number; threat?:Actor; wandered:number; summoned?:boolean; vulnerable:number; nextStep:number;
}
export type Projectile = Point & { key:number; owner:Actor; skill?:Skill; dir:Point; time:number; speed:number; power:number; hits:Set<string>; color:string; rank:number; ailment?:StatusSpec }
export type Trap = Point & { key:number; owner:Actor; skill:Skill; rank:number; expiry:number; ready:number }
export type Visual = Point & { kind:'slash'|'burst'|'cast'|'hit'|'heal'|'text'|'death'|'loot'|'level'|'step'|'impact'; color:string; size?:number; angle?:number; text?:string; sound?:string; heavy?:boolean; variation?:number; skillId?:string }
export type Toast = { id:number; text:string; kind:'info'|'good'|'bad'; until:number; scope?:'boss'|'quest' }
const NAMES:Record<string,string>={chronicle:'Your Chronicle',tarek:'Captain Tarek',lyra:'Lyra',seris:'Seris',guard:'Wounded Sentinel',corin:'Corin',mara:'Mara',ellan:'Ellan',bess:'Bess',ruin:'The Oath Gate','oath-door':'The Spire','inscription':'Weathered Inscription',veilstone:'Fractured Waystone',mira:'Mira',gatekeeper:'Crown Gatekeeper',ren:'Provisioner Ren','forge-city':'Smith Kera','census-stone':'The Census of the Living','sealing-press':'The Sealing Press','bell-altar':'The Altar of the Last Bell'}
const CAPTIONS:Record<string,string>={tarek:'The Fallen Commander',lyra:'The Wandering Healer',seris:'The Lost Guardian',mara:'Lumenford Blacksmith',corin:'Lumenford Merchant',guard:'The Lost Patrol',bess:'Keeper of the Lanterns',ellan:'Lumenford Villager'}
const MEMORY_OPENING_LINES:StoryLine[]=['The household roll lists a family that never lived in Veyrholm. Every name is spelled correctly. Every signature is a copy of a signature that was taken, not given.','The Veil has been practising care without consent. It is very good at it, which is the problem.']
const RUNES=['ember','tide','thorn']
const HARMFUL:StatusId[]=['poison','burn','bleed','stun','slow','silence','sunder','root']
const STATUS_NAMES:Partial<Record<StatusId,string>>={stun:'Stunned',root:'Rooted',silence:'Silenced',sunder:'Sundered',shield:'Guarded',veil:'Veiled',might:'Inspired',regen:'Renewal',poison:'Poisoned',burn:'Burning',bleed:'Bleeding',slow:'Slowed'}
const FIXED=1000/60
export class Game {
  time=0
  panel:Panel|null=null
  dialog:Conversation|null=null
  enemies:Actor[]=[]
  party:Actor[]=[]
  projectiles:Projectile[]=[]
  traps:Trap[]=[]
  toasts:Toast[]=[]
  visuals:Visual[]=[]
  selected:string|null=null
  auto=false
  route:Point[]=[]
  destination:Point|null=null
  pendingFocus:Focus|null=null
  harvested=new Set<string>()
  epoch=0
  hidden=false
  inputEpoch=0
  private touchCombat=false
  bossSeen=false
  runeIndex=0
  chapterSignal:1|2|3|4|5|6|false=false
  enteredAt=0
  onPersist:(s:Save)=>Promise<boolean>
  private callbacks=new Set<()=>void>()
  private revision=0
  private nextUpdate=0
  private nextSave=0
  private seed=0
  private accumulator=0
  private positionDirty=0
  private pendingHits:{time:number;run:()=>void}[]=[]
  private stick={x:0,y:0}
  private keyboard={x:0,y:0}
  constructor(public save:Save,onSave:(s:Save)=>Promise<boolean>=async()=>true, private random:()=>number=Math.random) {
    this.onPersist=onSave
    restoreChapterEntry(save)
    restoreNorthernEntry(save)
    restoreTestamentEntry(save)
    restoreAftermathEntries(save)
    restoreAftermathState(save)
    restoreTestamentState(save)
    this.loadMap(save.region,{x:save.x,y:save.y},true)
    // Mandatory postscript records are unsellable/unconsumable. Recover an interrupted
    // award, but never duplicate a full-bag reward left on any earlier map.
    let recovered=false
    for(const q of AFTERMATH_QUESTS)if(q.prize&&save.quests[q.id]?.state==='done'&&!countItem(save.bag,q.prize)&&!Object.values(save.drops).some(drops=>drops?.some(d=>d.stack?.id===q.prize))){
      if(!add(save.bag,q.prize))this.loot(q.prize,1,this.activeActor)
      recovered=true
    }
    if(recovered)void this.persist()
    if(!this.activeActor.character!.hp) {
      const living=this.party.find(a=>this.health(a)>0);if(living)this.save.controlled=living.key as ActorKey;else this.panel='over'
    }
  }
  subscribe=(listener:()=>void)=>{this.callbacks.add(listener);return()=>{this.callbacks.delete(listener)}}
  snapshot=()=>this.revision
  refresh(){this.revision++;for(const cb of this.callbacks)cb()}
  get map(){return MAPS[this.save.region]}
  get gate(){return this.map.id==='annex'?this.save.flags['annex-gate']===true:this.map.id==='witness'?this.save.flags['witness-gate']===true:this.map.id==='archive'?this.save.flags['water-gates']===true:this.map.id==='siege-citadel'?this.save.quests.q32?.state==='done':this.map.id==='crown-prison'?this.save.quests.q33?.state==='done':this.map.id==='memory-reliquary'?this.save.quests.q38?.state==='done':this.save.flags.gate===true}
  get entry(){return this.save.flags.decision==='warned'?'warned':'hidden'}
  get activeActor(){return this.party.find(a=>a.key===this.save.controlled)??this.party[0]}
  get actor(){return this.activeActor.character!}
  get target(){return this.enemies.find(a=>a.key===this.selected&&this.health(a)>0)}
  get drops(){return this.save.drops[this.save.region]??=[]}
  get boss(){return this.enemies.find(a=>isBoss(a.foe)&&this.health(a)>0)}
  get main(){return QUEST_LIST.find(q=>q.category==='Main'&&this.save.quests[q.id]?.state!=='done'&&this.save.quests[q.id])}
  get tracked(){const q=QUESTS[this.save.tracked];return q&&this.save.quests[q.id]?.state!=='done'?q:this.main}
  get blocked(){return this.hidden||!!this.panel||!!this.dialog}
  health=(a:Actor)=>a.character?a.character.hp:a.hp
  maxHealth=(a:Actor)=>a.character?statsOf(this.save,a.character).maxHp:ENEMIES[a.foe!].hp
  status(a:Actor){return Object.keys(a.effects).filter(k=>a.effects[k as StatusId]!.end>this.time).map(k=>STATUS_NAMES[k as StatusId]??k)}
  private makeActor(key:string,point:Point,character?:Character,foe?:EnemyId):Actor {
    return {key,...point,character,foe,spawn:{...point},hp:foe?ENEMIES[foe].hp:0, facing:'south',aim:{x:0,y:1},moving:false,state:character&&character.hp<=0?'dead':'idle',
      path:[],replan:0,basicAt:0,inv:0,nextPotion:0,skills:{},effects:{},phase:1,pattern:0,recovery:0,hurt:0,deadAt:0,vulnerable:0,wandered:0,nextStep:0}
  }
  private syncParty(reset=false,point:Point=this.activeActor){
    const old=this.party
    this.party=(['hero',...this.save.active] as ActorKey[]).flatMap((key,i)=>{
      const data=key==='hero'?this.save.hero:this.save.companions[key];if(!data)return []
      const oldActor=!reset&&old.find(a=>a.key===key);if(oldActor)return [oldActor]
      const p=key===this.save.controlled?point:safePoint(this.map,{x:point.x-15*i,y:point.y+14*i},this.gate)
      return [this.makeActor(key,p,data)]
    })
  }
  private loadMap(region:RegionId,point:Point,initial=false) {
    this.resetInput()
    const prior=this.save.region
    this.save.region=region
    const p=safePoint(this.map,point,this.gate);this.save.x=p.x;this.save.y=p.y
    this.harvested.clear();this.enemies=[];this.projectiles=[];this.traps=[];this.visuals=[];this.pendingHits=[];this.runeIndex=0;this.bossSeen=false;this.clearOrder();this.selected=null
    this.syncParty(true,p)
    for(const spawn of this.map.spawns) {
      const id=spawn.id
      if(id==='omen'||!this.onRoute(spawn)||(spawn.needs&&!this.save.quests[spawn.needs]&&!this.save.flags[spawn.needs]))continue
      if(isBoss(id)&&this.save.flags[BOSS_RULES[id].cleared]) {
        const item=BOSS_RULES[id].prize, q=id==='warden'?this.save.quests.q10:this.save.quests.q15, i=id==='warden'?1:2
        if(item&&q?.state!=='done'&&!q?.progress[i]&&!this.drops.some(d=>d.stack?.id===item)&&!countItem(this.save.bag,item))this.loot(item,1,spawn)
      }else if(id!=='archiveHusk'||!this.save.flags['husk-cleared'])this.spawn(spawn)
    }
    if(region==='refugee-road')this.save.flags['c5-entered']=true
    if(region==='memory-road')this.save.flags['c6-entered']=true
    this.epoch++;this.enteredAt=this.time;this.mark('visit',region,1)
    if(!initial&&region!==prior)void this.persist()
  }
  private spawn(s:Spawn,summoned=false){const e=this.makeActor(s.key,safePoint(this.map,s,this.gate),undefined,s.id);e.summoned=summoned;this.enemies.push(e);return e}
  private render(v:Visual){this.visuals.push(v);if(this.visuals.length>200)this.visuals.shift()}
  consumeVisuals(){return this.visuals.splice(0)}
  toast(text:string,kind:Toast['kind']='info',scope?:Toast['scope']) {this.toasts=[...this.toasts.slice(-3),{text,kind,scope,id:++this.seed,until:this.time+3900}];this.refresh()}
  async persist(manual=false){this.save.x=this.activeActor?.x??this.save.x;this.save.y=this.activeActor?.y??this.save.y;const ok=await this.onPersist(this.save);if(manual)this.toast(ok?'Journey saved':'Unable to write this save',ok?'good':'bad');return ok}
  visibility(hidden:boolean){this.hidden=hidden;this.resetInput();if(hidden)void this.persist()}
  resetInput(){this.keyboard={x:0,y:0};this.stick={x:0,y:0};this.inputEpoch++;if(this.touchCombat)this.clearOrder()}
  setKeyboard(x:number,y:number){this.keyboard=this.blocked?{x:0,y:0}:{x:Number.isFinite(x)?x:0,y:Number.isFinite(y)?y:0}}
  setStick(x:number,y:number){this.stick=this.blocked?{x:0,y:0}:{x:Number.isFinite(x)?x:0,y:Number.isFinite(y)?y:0}}
  setPanel(panel:Panel|null){this.panel=panel;this.resetInput();this.refresh()}
  toggle(panel:Panel){if(this.panel==='over')return;if(this.dialog){this.dismiss();return}this.setPanel(this.panel===panel?null:panel)}
  escape(){if(this.dialog){this.dismiss();return}if(this.panel==='over')return;this.setPanel(this.panel?null:'pause')}
  settings(change:Settings){this.save.settings={...change};this.refresh();void this.persist()}
  private clearOrder(){this.auto=false;this.touchCombat=false;this.route=[];this.destination=null;this.pendingFocus=null}
  private face(a:Actor,v:Point){if(!v.x&&!v.y)return;a.aim=v;a.facing=Math.abs(v.x)>Math.abs(v.y)?v.x<0?'west':'east':v.y>0?'south':'north'}
  private stepActor(a:Actor,v:Point,speed:number,dt:number,face=true){
    if (!v.x&&!v.y || a.effects.root || a.effects.stun) {a.moving=false;return}
    if(face)this.face(a,v)
    const ox=a.x,oy=a.y, slow=1-(a.effects.slow?.strength??0)
    slide(this.map,a,v.x*speed*dt*slow,v.y*speed*dt*slow,this.gate,isBoss(a.foe)?7:5)
    a.moving=Math.hypot(a.x-ox,a.y-oy)>.08
  }
  private followPath(a:Actor,route:Point[],speed:number,dt:number){
    while(route.length&&distance(a,route[0])<3)route.shift()
    const next=route[0];if(!next){a.moving=false;return}
    const v=vector(next.x-a.x,next.y-a.y);this.stepActor(a,v,speed,dt)
  }
  private approach(a:Actor,p:Point,speed:number,dt:number) {
    if(sight(this.map,a,p,this.gate,5)){a.path=[];this.stepActor(a,vector(p.x-a.x,p.y-a.y),speed,dt);return}
    if(this.time>=a.replan){a.path=pathfind(this.map,a,p,this.gate,640);a.replan=this.time+400+this.random()*280}
    this.followPath(a,a.path,speed,dt)
  }
  private ranges(a:Actor,b:Point,range:number){return distance(a,b)<=range&&sight(this.map,a,b,this.gate,1.25)}
  rank(a:Actor,s:Skill){return a.key==='hero'?this.save.ranks[s.id]??0:(a.character&&'level' in a.character&&Number(a.character.level)>=s.level?1:0)}
  targetNext() {
    if(this.blocked)return
    const a=this.activeActor,list=this.enemies.filter(e=>this.health(e)>0&&distance(a,e)<175&&sight(this.map,a,e,this.gate)).sort((b,c)=>distance(a,b)-distance(a,c))
    this.clearOrder();this.selected=list.length?list[(list.findIndex(e=>e.key===this.selected)+1)%list.length].key:null
    if(!list.length)this.toast('No enemies in sight');else this.refresh()
  }
  private aimTarget(a:Actor,range:number,preferred?:Actor) {
    if(preferred&&this.health(preferred)>0&&this.ranges(a,preferred,range))return preferred
    if(a===this.activeActor&&this.target)return this.ranges(a,this.target,range)?this.target:undefined
    return this.enemies.filter(e=>this.health(e)>0&&this.ranges(a,e,range)).sort((p,q)=>distance(a,p)-distance(a,q))[0]
  }
  /** The same context drives both the mobile label and its action. A living,
   * visible selected combat target takes precedence over a nearby interaction. */
  get contextualFocus(){
    const target=this.target
    return target&&this.ranges(this.activeActor,target,190)?undefined:this.nearest()
  }
  contextAction(){
    if(this.blocked)return
    if(this.contextualFocus){this.interact();return}
    if(this.target&&!this.ranges(this.activeActor,this.target,190))this.selected=null
    this.basicOrder();this.touchCombat=this.auto
  }
  basicOrder(){
    if(this.blocked)return
    const a=this.activeActor
    let t=this.target
    if(!t)t=this.enemies.filter(e=>this.health(e)>0&&distance(a,e)<190&&sight(this.map,a,e,this.gate)).sort((b,c)=>distance(a,b)-distance(a,c))[0]
    if(!t){this.toast('No enemies in sight');return}
    this.selectEnemy(t)
  }
  selectEnemy(t:Actor){if(this.blocked||this.health(t)<=0)return;this.clearOrder();this.auto=true;this.selected=t.key;this.refresh()}
  click(p:Point){
    if(this.blocked)return
    const e=this.enemies.filter(a=>this.health(a)>0&&Math.abs(a.x-p.x)<(isBoss(a.foe)?25:a.foe==='archiveHusk'?19:12)&&p.y>=a.y-(isBoss(a.foe)?69:a.foe==='archiveHusk'?50:34)&&p.y<=a.y+8).sort((a,b)=>b.y-a.y)[0]
    if(e){this.selectEnemy(e);return}
    const f=this.focuses().filter(f=>Math.abs(f.x-p.x)<(f.feature?.kind==='npc'?16:15)&&p.y>=f.y-(f.feature?.kind==='npc'?50:27)&&p.y<=f.y+8).sort((a,b)=>distance(a,p)-distance(b,p))[0]
    this.clearOrder()
    const a=this.activeActor
    if(f&&this.ranges(a,f,31)){this.useFocus(f);return}
    this.destination=f??safePoint(this.map,p,this.gate);this.route=pathfind(this.map,a,this.destination,this.gate);this.pendingFocus=f??null
    if(!this.route.length){this.destination=null;this.pendingFocus=null;if(f)this.toast('No open path that way')}
  }
  private knows(a:Actor,s:Skill){return a.character?.classId===s.owner&&this.rank(a,s)>0}
  useSkill(index:number) {
    if(this.blocked)return false
    const a=this.activeActor,skill=ROLES[this.actor.classId].skills[index]
    if(!skill)return false
    if(!this.knows(a,skill)){this.toast(`Learn ${skill.name} in the skillbook at level ${skill.level}`);return false}
    const error=this.cast(a,skill,this.target)
    if(error){this.toast(error,'bad');return false}
    this.refresh();return true
  }
  private cast(a:Actor,s:Skill,preferred?:Actor) {
    const c=a.character!,rank=this.rank(a,s)
    if(!c||this.health(a)<=0||!this.knows(a,s))return 'Skill not learned'
    if(a.effects.stun||a.effects.silence)return 'You cannot cast right now'
    if(a.roll)return 'Finish your dodge first'
    if((a.skills[s.id]??0)>this.time)return 'Skill is recovering'
    if(c.mp<s.cost)return 'Not enough mana'
    if(s.kind==='dash'&&a.effects.root)return 'You are rooted in place'
    const targetRequired=['strike','bolt','drain'].includes(s.kind)||(s.kind==='burst'&&s.range>0)||(s.kind==='dash'&&s.power>0)
    const enemy=targetRequired?this.aimTarget(a,s.range,preferred):undefined
    if(targetRequired&&!enemy)return 'No target within range or line of sight'
    const allies=this.party.filter(p=>this.health(p)>0&&this.ranges(a,p,s.radius||s.range||1))
    const best=[...allies].sort((p,q)=>this.health(p)/this.maxHealth(p)-this.health(q)/this.maxHealth(q))[0]??a
    c.mp-=s.cost;a.skills[s.id]=this.time+s.cd*1000
    a.animation={id:s.anim,until:this.time+340};a.basicAt=Math.max(a.basicAt,this.time+270)
    if(enemy){this.face(a,vector(enemy.x-a.x,enemy.y-a.y));if(a===this.activeActor)this.selected=enemy.key}
    if(targetRequired||s.kind==='burst'||s.kind==='trap')delete a.effects.veil
    const color=s.color, variation=Number(s.id.at(-1))||1, point=enemy??a
    switch(s.kind) {
      case 'bolt':this.fire(a,point,s.power,color,s,rank);this.render({x:a.x,y:a.y,kind:'cast',color,angle:Math.atan2(a.aim.y,a.aim.x),skillId:s.id,sound:s.sound,variation});break
      case 'strike':{
        const list=s.radius?this.enemies.filter(b=>this.health(b)>0&&this.ranges(a,b,s.radius)&&(!s.cone||((b.x-a.x)*a.aim.x+(b.y-a.y)*a.aim.y)>=-7)):[enemy!]
        this.render({x:a.x,y:a.y,kind:'slash',color,angle:Math.atan2(a.aim.y,a.aim.x),size:s.radius||s.range,skillId:s.id,sound:s.sound,variation})
        for(const b of list)this.skillHit(a,b,s,rank,s.range+9)
        break
      }
      case 'burst':this.burst(a,point,s,rank);break
      case 'drain':{
        const n=this.strike(a,enemy!,s.power*(1+(rank-1)*.24),!!s.magic)
        if(s.focus)c.mp=Math.min(statsOf(this.save,c).maxMp,c.mp+18+(rank-1)*5);else this.heal(a,Math.round(n*1.1))
        this.render({x:point.x,y:point.y,kind:'burst',color,size:23,skillId:s.id,sound:s.sound,variation});break
      }
      case 'dash':{
        a.inv=this.time+380
        if(a===this.activeActor)this.clearOrder()
        this.render({x:a.x,y:a.y,kind:'slash',color,angle:Math.atan2(a.aim.y,a.aim.x),size:33,skillId:s.id,sound:s.sound})
        const d=enemy?Math.max(0,distance(a,enemy)-12):s.range
        if(d>4){a.roll={dir:{...a.aim},speed:d/.21,until:this.time+214}}
        if(enemy)this.pendingHits.push({time:this.time+207,run:()=>{if(this.health(a)>0&&this.health(enemy)>0&&this.ranges(a,enemy,29))this.skillHit(a,enemy,s,rank,33)}})
        if(s.self)this.apply(a,s.self,a,rank)
        break
      }
      case 'trap':this.traps.push({key:++this.seed,x:a.x,y:a.y,owner:a,skill:s,rank,ready:this.time+300,expiry:this.time+18000});this.render({x:a.x,y:a.y,kind:'cast',color,skillId:s.id,sound:s.sound,variation,size:18});break
      case 'ward':case 'heal':case 'purge':{
        const recipients=s.radius?allies:s.kind==='heal'?[best]:[a]
        for(const b of recipients){
          if(s.kind==='purge')for(const id of HARMFUL)delete b.effects[id]
          if(s.kind!=='ward')this.heal(b,Math.round(statsOf(this.save,c).healing*s.power*(1+(rank-1)*.24)))
          if(s.self)this.apply(b,s.self,a,rank)
        }
        this.render({x:a.x,y:a.y,kind:'burst',color,size:s.radius?Math.min(54,s.radius):24,skillId:s.id,sound:s.sound,variation});break
      }
    }
    return null
  }
  private burst(a:Actor,point:Point,s:Skill,rank:number) {
    this.render({x:point.x,y:point.y,kind:'burst',color:s.color,size:s.radius,skillId:s.id,sound:s.sound,heavy:s.power>=2.5,variation:Number(s.id.at(-1))})
    for(const b of this.enemies)if(this.health(b)>0&&this.ranges(b,point,s.radius)&&sight(this.map,a,b,this.gate))this.skillHit(a,b,s,rank,s.range+s.radius+12)
  }
  private skillHit(a:Actor,b:Actor,s:Skill,rank:number,limit:number) {
    const multiplier=1+(rank-1)*.24
    const applyHit=(i:number)=>{
      if(this.health(a)<=0||this.health(b)<=0||(i>0&&!this.ranges(a,b,limit)))return
      const flank=s.flank&&((a.x-b.x)*b.aim.x+(a.y-b.y)*b.aim.y)<-5
      this.strike(a,b,s.power*multiplier*(flank?1.75:1),!!s.magic)
      if(!i&&this.health(b)>0) {
        if(s.status)this.apply(b,s.status,a,rank)
        if((s.knock||s.pull)&&!isBoss(b.foe)){const v=vector(b.x-a.x,b.y-a.y),push=s.pull?-Math.min(32,Math.max(0,distance(a,b)-12)):s.knock!; slide(this.map,b,v.x*push,v.y*push,this.gate)}
      }
    }
    applyHit(0);for(let i=1;i<(s.hits??1);i++)this.pendingHits.push({time:this.time+i*114,run:()=>applyHit(i)})
  }
  private basic(a:Actor,b:Actor){
    if(this.time<a.basicAt||a.effects.stun||a.roll||this.health(a)<=0)return
    const c=a.character!,r=ROLES[c.classId],s=statsOf(this.save,c);a.basicAt=this.time+1000*s.pace;a.animation={id:r.range>40?'cast':'slash',until:this.time+235};a.moving=false
    this.face(a,vector(b.x-a.x,b.y-a.y));delete a.effects.veil
    if(r.range>40){this.fire(a,b,1,r.color);this.render({x:a.x,y:a.y,kind:'cast',color:r.color,size:13,sound:r.magic?'spell':'arrow'})}
    else {this.render({x:a.x,y:a.y,kind:'slash',color:'#ecdcaa',size:r.range+3,angle:Math.atan2(a.aim.y,a.aim.x),sound:'slash'});this.strike(a,b,1,false,true)}
  }
  private fire(a:Actor,b:Point,power:number,color:string,s?:Skill,rank=1,angle?:number,ailment?:StatusSpec,extent?:number) {
    const dir=angle===undefined?vector(b.x-a.x,b.y-a.y):{x:Math.cos(angle),y:Math.sin(angle)}
    const speed=a.foe?(isBoss(a.foe)?91:105):s?.id==='warlock-4'?144:240
    this.projectiles.push({key:++this.seed,owner:a,x:a.x+dir.x*7,y:a.y+dir.y*7,dir,time:this.time+((extent??s?.range??(isBoss(a.foe)?255:a.character?ROLES[a.character.classId].range+18:145)) /speed)*1000,speed,power,color,skill:s,rank,hits:new Set(),ailment})
  }
  private updateProjectiles(dt:number) {
    this.projectiles=this.projectiles.filter(p=>{
      const a=p.owner,next={x:p.x+p.dir.x*p.speed*dt,y:p.y+p.dir.y*p.speed*dt}
      if(this.time>=p.time||a.foe&&!this.health(a)||!sight(this.map,p,next,this.gate))return false
      p.x=next.x;p.y=next.y
      const targets=a.foe?this.party:this.enemies
      for(const b of targets) if(this.health(b)>0&&!p.hits.has(b.key)&&distance(p,b)<(isBoss(b.foe)?17:10)) {
        p.hits.add(b.key)
        if(a.foe){if(this.injury(b,ENEMIES[a.foe].attack*p.power,true)&&p.ailment)this.apply(b,p.ailment,a);return false}
        if(p.skill){if(p.skill.radius)this.burst(a,b,p.skill,p.rank);else this.skillHit(a,b,p.skill,p.rank,p.skill.range+25)}
        else this.strike(a,b,p.power,ROLES[a.character!.classId].magic,true)
        if(!p.skill?.pierce||p.skill.id==='priest-1'&&p.hits.size>=2)return false
      }
      return true
    })
    this.traps=this.traps.filter(t=>{
      if(this.time>=t.expiry)return false
      if(this.time>=t.ready&&this.enemies.some(e=>this.health(e)>0&&this.ranges(e,t,18))){this.burst(t.owner,t,t.skill,t.rank);return false}
      return true
    })
  }
  private apply(a:Actor,s:StatusSpec,source?:Actor,rank=1){
    const p=a.effects[s.id],cc=['stun','root','silence'].includes(s.id), factor=isBoss(a.foe)&&cc ? .4 : 1
    let strength=s.strength??1;if(['poison','burn','bleed','shield','regen'].includes(s.id))strength*=1+(rank-1)*.24
    a.effects[s.id]={end:Math.max(p?.end??0,this.time+s.time*1000*factor),strength:Math.max(p?.strength??0,strength),tick:p?.tick??this.time+1000,source}
    if(s.id==='stun'&&!isBoss(a.foe)){a.warning=undefined;a.recovery=this.time+300}
  }
  private tickEffects(a:Actor) {
    for(const [key,ef] of Object.entries(a.effects) as [StatusId,Effect][]){
      if(this.time>=ef.end||(key==='shield'&&ef.strength<=0)){delete a.effects[key];continue}
      if(this.time<ef.tick)continue
      ef.tick+=1000
      if(key==='regen')this.heal(a,Math.round(ef.strength))
      else if(['bleed','burn','poison'].includes(key))this.deal(a,Math.round(ef.strength),key==='bleed'?'#f193a0':key==='burn'?'#ec9e65':'#a9d78b',false,ef.source,true)
    }
  }
  private strike(a:Actor,b:Actor,power:number,magic:boolean,basic=false) {
    if(!a.character||this.health(b)<=0)return 0
    const d=statsOf(this.save,a.character),e:EnemyDef=ENEMIES[b.foe!];const crit=this.random()<d.crit
    if(basic&&this.random()>d.accuracy){this.render({x:b.x,y:b.y,kind:'text',color:'#c6c5b8',text:'MISS'});return 0}
    const attack=(magic?d.magical:d.physical)*(1+(a.effects.might?.strength??0))*(b.vulnerable>this.time?1.32:1)
    const defense=(magic?e.resist:e.armor)*(1-(b.effects.sunder?.strength??0))
    const braced=(b.foe==='bailiff'||b.foe==='prismGuard')&&b.warning?.pattern==='sweep'&&angularDistance(b.warning.angle,Math.atan2(a.y-b.y,a.x-b.x))<1.17
    if(braced)this.render({x:b.x,y:b.y,kind:'text',color:'#f2bf83',text:'GUARD'})
    return this.deal(b,damage(attack,power*(braced?(magic ? .65 : .36):1),defense,{variance:.92+this.random()*.16,crit,critPower:d.critPower,resistance:magic?e.resist*.004:0}),crit?'#ffe098':'#fff2d7',crit,a)
  }
  private injury(a:Actor,attack:number,magic=false) {
    if(!a.character||a.inv>this.time||this.health(a)<=0)return 0
    const stats=statsOf(this.save,a.character), defense=(magic?stats.mdef:stats.defense)*(1-(a.effects.sunder?.strength??0))
    const power={Story:.62,Adventure:1,Veteran:1.35}[this.save.settings.difficulty]
    if(this.random()<stats.evasion){this.render({x:a.x,y:a.y,kind:'text',color:'#e6e0ba',text:'EVADE'});return 0}
    return this.deal(a,damage(attack*power,1,defense,{variance:.94+this.random()*.12,crit:false,resistance:magic?stats.resistance:0}),'#ed929c')
  }
  private deal(a:Actor,n:number,color:string,crit=false,source?:Actor,dot=false){
    if(n<=0||this.health(a)<=0||a.inv>this.time)return 0
    const guard=a.effects.shield
    if(guard){const taken=Math.min(n,guard.strength);guard.strength-=taken;n-=taken;if(guard.strength<=0)delete a.effects.shield}
    n=Math.round(n)
    if(!n){this.render({x:a.x,y:a.y,kind:'text',color:'#a4dace',text:'BLOCK'});return 0}
    if(a.character)a.character.hp=Math.max(0,a.character.hp-n);else a.hp=Math.max(0,a.hp-n)
    if(source&&a.foe){a.threat=source;this.discover(a);if(isBoss(a.foe)&&!this.bossSeen)this.bossIntro(a)}
    if(!dot)a.hurt=this.time+125
    this.render({x:a.x,y:a.y,kind:'text',color,text:crit?`${n}!`:String(n),heavy:crit})
    if(!dot)this.render({x:a.x,y:a.y,kind:'hit',color,size:crit?19:12,sound:crit?'critical':'hit',heavy:crit})
    if(this.health(a)<=0)this.kill(a)
    else if(isBoss(a.foe))this.checkPhase(a,a.foe)
    return n
  }
  private heal(a:Actor,n:number) {
    if(!a.character||this.health(a)<=0)return
    const healed=Math.min(this.maxHealth(a)-a.character.hp,n)
    if(healed<=0)return
    a.character.hp+=healed
    this.render({x:a.x,y:a.y,kind:'text',color:'#a8e6ad',text:`+${Math.ceil(healed)}`})
    this.render({x:a.x,y:a.y,kind:'heal',color:'#a8e6ad'})
  }
  private kill(a:Actor) {
    a.state='dead';a.deadAt=this.time;a.warning=undefined;a.moving=false;a.effects={};a.roll=undefined
    this.render({x:a.x,y:a.y,kind:'death',color:a.foe?ENEMIES[a.foe].color:'#dbaa93',size:isBoss(a.foe)?57:24,sound:isBoss(a.foe)?'victory':a.foe?undefined:'defeat',heavy:isBoss(a.foe)})
    if(a.foe){
      if(this.selected===a.key){this.selected=null;this.auto=false}
      const def:EnemyDef=ENEMIES[a.foe]
      if(!a.summoned){
        this.mark('kill',a.foe,1);this.xp(def.xp);if(def.gold)this.loot(null,def.gold,a)
        for(const [id,chance] of def.loot)if(this.random()<=chance)this.loot(id,1,a)
      }
      if(a.foe==='archiveHusk'){this.save.flags['husk-cleared']=true;void this.persist()}
      if(isBoss(a.foe)) {
        this.save.flags[BOSS_RULES[a.foe].cleared]=true
        this.projectiles=this.projectiles.filter(p=>!p.owner.foe)
        for(const summon of this.enemies)if(summon.summoned&&summon.hp>0){summon.hp=0;summon.deadAt=this.time;summon.state='dead';summon.warning=undefined}
        this.toast(a.foe==='inquisitor'?'The vessel seat is unclaimed · Open the patients’ manual release':a.foe==='executioner'?'The commission ends · Examine the unbinding brazier':a.foe==='c5-crown-marshal'?'The marshal yields · Recover the disposition ledger':a.foe==='warden'?'Warden felled · Recover the Oath Shard':'The watch is over · Recover the Last Bell Clapper','good');void this.persist()
      }
    }else if(a===this.activeActor){
      const next=this.party.find(p=>p!==a&&this.health(p)>0);if(next){this.control(next.key as ActorKey);this.toast(`${a.key==='hero'?this.save.name:COMPANIONS[a.key as CompanionId].name} is down`,'bad')}
      else{this.setPanel('over');void this.persist()}
    }
  }
  private discover(a:Actor){if(a.foe&&!a.summoned)this.save.flags[`seen:${a.foe}`]=true}
  private bossIntro(a:Actor){if(!isBoss(a.foe))return;this.bossSeen=true;this.toast(BOSS_RULES[a.foe].intro,'bad','boss');this.render({x:a.x,y:a.y,kind:'cast',color:ENEMIES[a.foe].color,size:40,sound:a.foe==='hollow'?'bell':'boss'})}
  private checkPhase(a:Actor,id:keyof typeof BOSS_RULES) {
    const rules=BOSS_RULES[id],fraction=a.hp/ENEMIES[id].hp, next=fraction<=rules.thresholds[1]?3:fraction<=rules.thresholds[0]?2:1
    if(next<=a.phase)return
    a.phase=next;a.pattern=0;a.state='recovery';a.recovery=this.time+710;a.warning=undefined;delete a.effects.stun
    this.render({x:a.x,y:a.y,kind:'burst',color:next===2?'#efbd78':'#ef8a9c',size:77,heavy:true,sound:id==='hollow'?'bell':'boss'})
    this.toast(`Phase ${next===2?'II':'III'} · ${rules.phases[next-2]}`,'bad','boss')
    this.reinforcements(a,next===2?1:2)
  }
  private reinforcements(a:Actor,num:number){
    if(!isBoss(a.foe))return
    const foes=BOSS_RULES[a.foe].call,existing=this.enemies.filter(e=>e.summoned&&e.hp>0).length
    for(let i=0;i<Math.min(num,3-existing);i++){
      const p=safePoint(this.map,{x:a.x+((this.seed+i)%2?1:-1)*(31+8*i),y:a.y+27+13*i},this.gate)
      if(!withinArena(a.foe,p))continue
      const add=this.spawn({id:foes[i%foes.length],key:`summon-${++this.seed}`,...p},true);add.threat=this.activeActor;add.recovery=this.time+800
      this.render({...p,kind:'burst',color:ENEMIES[a.foe].color,size:21})
    }
  }
  private warning(a:Actor,target:Actor,def:EnemyDef) {
    let pattern:Warning['pattern']=def.style==='boss'||def.style==='bite'?'strike':def.style
    const boss=isBoss(a.foe),hollow=a.foe==='hollow'
    if(isBoss(a.foe)){
      const order=BOSS_RULES[a.foe].patterns[a.phase-1];pattern=order[a.pattern++%order.length]
    }else if(a.foe==='archiveHusk'&&a.pattern++%2===1)pattern='ring'
    if(a.effects.silence&&casts(pattern))pattern=boss&&hollow?'sweep':'strike'
    const point=pattern==='spikes'||pattern==='pounce'?target:a,v=vector(target.x-a.x,target.y-a.y);this.face(a,v)
    const r=pattern==='ring'?hollow?a.phase===3?91:80:61:pattern==='charge'?hollow?16:13:pattern==='sweep'?hollow?58:def.range+9:pattern==='spikes'?a.phase===3?43:35:pattern==='pounce'?23:pattern==='strike'?boss?53:def.range+9:pattern==='summon'?33:13
    const length=boss?(pattern==='spikes'?1120:pattern==='barrage'?960:pattern==='ring'?1480:pattern==='charge'?1160:1030)-(a.phase-1)*105:def.windup
    const angle=Math.atan2(v.y,v.x)
    const w:Warning={x:point.x,y:point.y,r,pattern,start:this.time,end:this.time+length,angle,target}
    if(pattern==='sweep')w.arc=hollow?1.17:1.03
    if(pattern==='ring')w.inner=hollow?26:21
    if(pattern==='fan'){w.rays=rayAngles(angle,hollow&&a.phase===3?5:3,hollow ? .30 : .37);w.length=hollow?145:122}
    if(pattern==='charge'){
      const extent=hollow?105:74
      let run=0
      for(let n=2;n<=extent;n+=2){const p={x:a.x+v.x*n,y:a.y+v.y*n};if(!open(this.map,p.x,p.y,this.gate,boss?7:5)||!withinArena(a.foe,p))break;run=n}
      w.length=run
    }
    a.warning=w;a.state='windup';a.moving=false
    if(boss||pattern==='ring')this.render({x:a.x,y:a.y,kind:'cast',color:'#fabf82',sound:hollow||pattern==='ring'?'bell':'omen',variation:a.phase})
  }
  private execute(a:Actor,w:Warning,def:EnemyDef){
    a.warning=undefined;a.state='recovery';a.moving=false
    const boss=isBoss(a.foe),hollow=a.foe==='hollow', ring=w.pattern==='ring'
    a.recovery=this.time+(boss?(hollow?Math.max(980,1690-(a.phase-1)*180):Math.max(720,1450-(a.phase-1)*235)):a.foe==='archiveHusk'?810:440)
    a.basicAt=this.time+(boss?1350-(a.phase-1)*180:def.rest)
    if(boss&&w.pattern!=='summon'||a.foe==='archiveHusk'&&ring)a.vulnerable=this.time+(ring||w.pattern==='spikes'?1550:980)
    a.animation={id:casts(w.pattern)?'cast':'slash',until:this.time+340}
    const factor=boss?1+(a.phase-1)*.13:1
    if(w.pattern==='barrage'||w.pattern==='bolt'||w.pattern==='fan'){
      const rays=w.rays??rayAngles(w.angle,boss?3+a.phase*2:1,boss?(a.phase===3?.28:.21):0)
      for(const angle of rays)this.fire(a,w.target,factor*(w.pattern==='fan'?.88:1),w.pattern==='barrage'?'#d4a0ed':def.color,undefined,1,angle,!boss?def.ailment:undefined,w.pattern==='fan'?w.length:undefined)
      this.render({x:a.x,y:a.y,kind:'cast',color:def.color,sound:w.pattern==='fan'?'chime':'spell',size:boss?31:12});return
    }
    if(w.pattern==='summon'){this.reinforcements(a,a.phase-1);return}
    if(w.pattern==='pounce'){
      const v=vector(w.x-a.x,w.y-a.y),d=Math.min(39,distance(a,w));slide(this.map,a,v.x*d,v.y*d,this.gate)
    }
    const center=(w.pattern==='strike'||w.pattern==='pounce')?a:w, lane=w.pattern==='charge', sweep=w.pattern==='sweep'
    for(const b of this.party){
      if(this.health(b)<=0)continue
      if(lane||sweep||ring){if(!inTelegraph(w,b)||!sight(this.map,lane?closestInLane(w,b):w,b,this.gate))continue}
      else if(!this.ranges(b,center,w.r))continue
      if(!boss&&w.pattern==='strike'&&((b.x-a.x)*a.aim.x+(b.y-a.y)*a.aim.y)<-8)continue
      if(this.injury(b,def.attack*factor*(w.pattern==='spikes'||ring?1.23:1),w.pattern==='spikes'||ring)&&def.ailment)this.apply(b,def.ailment,a)
    }
    if(lane){
      const ox=a.x,oy=a.y; a.x=w.x+Math.cos(w.angle)*(w.length??0);a.y=w.y+Math.sin(w.angle)*(w.length??0)
      for(let i=0;i<5;i++)this.render({x:ox+(a.x-ox)*i/5,y:oy+(a.y-oy)*i/5,kind:'cast',color:def.color,size:16})
    }
    const impact=lane?a:center
    this.render({x:impact.x,y:impact.y,kind:w.pattern==='strike'||sweep?'slash':'impact',color:w.pattern==='spikes'?'#f5a493':def.color,size:w.r,angle:w.angle,heavy:boss,sound:ring?'bell':boss?'impact':'slash',variation:w.pattern==='spikes'?8:ring?7:0})
  }
  private enemyAI(a:Actor,dt:number) {
    if(!this.health(a))return
    const d:EnemyDef=ENEMIES[a.foe!],boss=isBoss(a.foe)
    if(a.effects.stun){a.state='stunned';a.moving=false;return}
    if(a.warning){
      a.moving=false
      if(a.effects.silence&&casts(a.warning.pattern)){a.warning=undefined;a.recovery=this.time+450;return}
      if(this.time>=a.warning.end)this.execute(a,a.warning,d);return
    }
    if(a.recovery>this.time){a.moving=false;return}
    const party=this.party.filter(p=>this.health(p)>0&&!p.effects.veil&&withinArena(a.foe,p))
    const current=a.threat,leash=distance(a,a.spawn)
    const seen=party.filter(p=>this.ranges(a,p,d.sight)).sort((b,c)=>distance(a,b)-distance(a,c))[0]
    const target=current&&party.includes(current)&&distance(a,current)<(boss?350:194)&&leash<(boss?400:185)?current:seen
    if(!target||!boss&&!a.summoned&&leash>212){
      a.threat=undefined
      if(leash>18){a.state='return';this.approach(a,a.spawn,d.speed*.78,dt)}
      else if(a.summoned){a.state='idle';a.moving=false}
      else if(a.foe==='omen'||boss){a.state='idle';a.moving=false}
      else{
        if(this.time>a.wandered){a.wandered=this.time+2800+this.random()*2500;a.path=[safePoint(this.map,{x:a.spawn.x+(this.random()-.5)*40,y:a.spawn.y+(this.random()-.5)*32},this.gate)]}
        a.state=a.path.length?'patrol':'idle';this.followPath(a,a.path,d.speed*.36,dt)
      }
      return
    }
    if(a.threat!==target)this.discover(a)
    a.threat=target
    if(boss&&!this.bossSeen)this.bossIntro(a)
    const range=boss?(a.pattern===0&&a.phase===1?d.range:a.foe==='hollow'?93:105):d.range
    if(this.ranges(a,target,range)){
      a.moving=false;this.face(a,vector(target.x-a.x,target.y-a.y))
      if(this.time>=a.basicAt)this.warning(a,target,d)
    }else{a.state='chase';this.approach(a,target,d.speed*(boss?1+(a.phase-1)*.20:1),dt)}
  }
  private companionAI(a:Actor,dt:number,i:number) {
    if(!this.health(a))return
    const main=this.activeActor
    const stats=statsOf(this.save,a.character!),role=a.character!.classId, r=ROLES[role]
    const companion=this.save.companions[a.key as CompanionId]
    const mode=companion?.mode??(role==='priest'?'Support':'Defensive')
    const dist=distance(a,main)
    if(dist>225){Object.assign(a,safePoint(this.map,{x:main.x-16-i*8,y:main.y+13},this.gate));a.path=[];return}
    if(a.effects.stun){a.moving=false;return}
    const candidates=this.enemies.filter(e=>this.health(e)>0&&distance(e,main)<(mode==='Aggressive'?139:85)&&sight(this.map,main,e,this.gate)&&(!e.warning||isBoss(e.foe)||mode!=='Manual')).sort((b,c)=>distance(a,b)-distance(a,c))
    const imminent=candidates.find(e=>e.warning&&e.warning.end-this.time<(e.warning.pattern==='ring'?800:485)&&(!['bolt','barrage','fan','summon'].includes(e.warning.pattern))&&inTelegraph(e.warning,a,8))
    if(imminent?.warning&&mode!=='Manual'){this.stepActor(a,retreatFrom(imminent.warning,a),stats.speed*1.1,dt);return}
    if(role==='priest'&&mode!=='Manual'){
      const low=this.party.some(p=>this.health(p)>0&&this.health(p)<this.maxHealth(p)*.64&&this.ranges(a,p,105))
      if(low&&!this.cast(a,r.skills[1]))return
    }
    const visible=candidates.filter(e=>sight(this.map,a,e,this.gate)), selected=this.target
    const target=selected&&visible.includes(selected)?selected:visible[0]
    if(target&&mode!=='Manual'&&(mode!=='Support'||r.range>55)) {
      if(role==='warrior'&&mode==='Defensive'&&this.ranges(a,target,36)&&target.threat!==a){target.threat=a}
      if(mode==='Aggressive'||mode==='Defensive'&&r.range<45)if(!this.cast(a,r.skills[0],target))return
      if(this.ranges(a,target,r.range)){this.basic(a,target);a.moving=false;return}
      if(dist<98){this.approach(a,target,stats.speed*.93,dt);return}
    }
    const p=safePoint(this.map,{x:main.x+(i%2?1:-1)*(14+i*4)-main.aim.x*11,y:main.y+18-main.aim.y*17},this.gate)
    if(distance(a,p)>12)this.approach(a,p,stats.speed*(dist>67?1.21:.94),dt);else a.moving=false
  }
  dodge() {
    if(this.blocked)return
    const a=this.activeActor;if(a.inv>this.time||a.effects.stun||a.effects.root||a.recovery>this.time)return
    const direct=vector(this.keyboard.x+this.stick.x,this.keyboard.y+this.stick.y),v=direct.x||direct.y?direct:a.aim
    this.clearOrder();this.face(a,v);a.inv=this.time+300;a.recovery=this.time+820;a.roll={dir:{...v},speed:205,until:this.time+245};a.animation={id:'dash',until:this.time+245}
    this.render({x:a.x,y:a.y,kind:'cast',color:'#b6bbab',size:14,sound:'step'})
  }
  private playerStep(dt:number) {
    const a=this.activeActor
    if(!this.health(a))return
    const ox=a.x,oy=a.y, stats=statsOf(this.save,a.character!),role=ROLES[a.character!.classId]
    a.moving=false
    const input=vector(this.keyboard.x+this.stick.x,this.keyboard.y+this.stick.y)
    if(a.roll){ if(this.time<a.roll.until)this.stepActor(a,a.roll.dir,a.roll.speed,dt);else a.roll=undefined }
    else if(input.x||input.y){
      // A deliberate touch attack may coexist with a held movement pointer.
      // Desktop/manual movement still cancels chase orders as before. No cooldown,
      // hit geometry, movement speed or damage scheduling is changed here.
      const combat=this.touchCombat&&this.auto
      if(!combat)this.clearOrder()
      else {this.route=[];this.destination=null;this.pendingFocus=null}
      this.stepActor(a,input,stats.speed,dt)
      const target=this.target
      if(combat&&target&&this.ranges(a,target,role.range+(isBoss(target.foe)?9:0)))this.basic(a,target)
    }
    else if(this.auto){
      const t=this.target
      if(!t)this.clearOrder()
      else if(this.ranges(a,t,role.range+(isBoss(t.foe)?9:0))){this.basic(a,t)}
      else this.approach(a,t,stats.speed,dt)
    }else if(this.destination){
      if(this.pendingFocus&&this.ranges(a,this.pendingFocus,25)){const f=this.pendingFocus;this.clearOrder();this.useFocus(f)}
      else {this.followPath(a,this.route,stats.speed,dt);if(!this.route.length)this.clearOrder()}
    }
    const moved=Math.hypot(a.x-ox,a.y-oy)
    this.save.x=this.activeActor.x;this.save.y=this.activeActor.y
    if(moved>.1&&!this.blocked){
      this.positionDirty+=moved
      if(this.positionDirty>=10){const n=Math.floor(this.positionDirty);this.mark('move',this.map.id,n,false);this.positionDirty-=n}
      if(this.time>=a.nextStep){a.nextStep=this.time+290;this.render({x:a.x,y:a.y,kind:'step',color:'#cfc2a0',sound:'step'})}
    }
  }
  private tick(dt:number){
    if(this.blocked)return
    this.time+=dt;const sec=dt/1000
    this.save.playtime+=sec
    this.toasts=this.toasts.filter(t=>t.until>this.time)
    if(this.save.region==='village'&&this.save.quests.q1?.state==='active'&&this.save.quests.q1.progress[0]>=40&&!this.save.quests.q1.progress[1]&&!this.enemies.some(a=>a.foe==='omen')){
      const spawn=this.map.spawns[0];this.spawn(spawn);this.render({x:spawn.x,y:spawn.y,kind:'burst',color:'#e5a8f4',size:26,sound:'omen'});this.toast('A spark breaks free in the square')
    }
    for(const a of [...this.party,...this.enemies])if(this.health(a)>0)this.tickEffects(a)
    const epoch=this.epoch;this.playerStep(sec)
    if(this.epoch!==epoch||this.blocked)return
    for(const [i,a] of this.party.entries())if(this.health(a)>0){
      const c=a.character!,s=statsOf(this.save,c), danger=this.enemies.some(e=>this.health(e)>0&&(e.threat===a||e.warning?.target===a))
      c.mp=Math.min(s.maxMp,c.mp+sec*(danger?2.0:4.4));if(!danger&&(this.map.id==='village'||this.map.id==='capital'))c.hp=Math.min(s.maxHp,c.hp+sec*2.8)
      if(a!==this.activeActor){if(a.roll){if(this.time<a.roll.until)this.stepActor(a,a.roll.dir,a.roll.speed,sec);else a.roll=undefined}else this.companionAI(a,sec,i)}
    }
    for(const a of this.enemies) this.enemyAI(a,sec)
    this.updateProjectiles(sec)
    for(const h of this.pendingHits.filter(h=>h.time<=this.time))h.run()
    this.pendingHits=this.pendingHits.filter(h=>h.time>this.time)
    if(this.time>=this.nextSave){this.nextSave=this.time+18000;void this.persist()}
    if(this.time>=this.nextUpdate){this.nextUpdate=this.time+100;this.refresh()}
  }
  advance(delta:number){if(this.hidden)return;this.accumulator+=clamp(delta,0,100);while(this.accumulator>=FIXED){this.accumulator-=FIXED;this.tick(FIXED)}}
  private loot(id:string|null,qty:number,p:Point,plus=0) {
    const drops=this.drops, near=drops.filter(d=>distance(p,d)<52)
    let point=safePoint(this.map,p,this.gate,5)
    if(near.length)for(let i=0;i<24;i++) {
      const angle=this.seed*1.2+i*2.4,r=14+(i%3)*12,x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r
      const best=safePoint(this.map,{x,y},this.gate,5)
      if(sight(this.map,p,best,this.gate)&&near.every(d=>distance(d,best)>13)){point=best;break}
    }
    drops.push({key:`drop-${Date.now()}-${++this.seed}`,...point,stack:id?{id,qty,plus}:undefined,gold:id?undefined:qty})
    this.render({...point,kind:'loot',color:id?'#e8bf85':'#eac865'})
  }
  xp(n:number){
    const levels=gainXp(this.save,n)
    if(levels){for(const a of this.party)if(this.health(a)>0&&a.state==='dead')a.state='idle';this.toast(`Level ${this.save.level} · Attribute and skill points earned`,'good');this.render({x:this.activeActor.x,y:this.activeActor.y,kind:'level',color:'#f5d986',size:32,sound:'level'});void this.persist()}
    this.refresh()
  }
  private pickup(drop:DropRecord){
    if(drop.stack){const {id,qty,plus}=drop.stack;if(!add(this.save.bag,id,qty,plus)){this.toast('Inventory full. Make room before picking this up.','bad');return false}
      this.mark('collect',id,qty,false);this.toast(`Acquired ${ITEMS[id].name}${qty>1?` ×${qty}`:''}`,'good')
    }
    if(drop.gold){this.save.gold+=drop.gold;this.toast(`+${drop.gold} gold`,'good')}
    const i=this.drops.indexOf(drop);if(i>=0)this.drops.splice(i,1)
    this.render({x:drop.x,y:drop.y,kind:'loot',color:'#efce86',sound:'loot'});void this.persist();return true
  }
  potion(id:string){
    if(this.dialog||this.panel==='over'||this.hidden)return
    const a=this.activeActor,item=ITEMS[id],c=a.character!,d=statsOf(this.save,c)
    if(!item?.effect||this.health(a)<=0)return
    if(a.nextPotion>this.time){this.toast('Potion is recovering','bad');return}
    if(item.effect==='hp'&&c.hp>=d.maxHp||item.effect==='mp'&&c.mp>=d.maxMp){this.toast('Already full');return}
    if(!remove(this.save.bag,id)){this.toast(`No ${item.name} left`,'bad');return}
    a.nextPotion=this.time+2200
    if(item.effect==='hp')this.heal(a,item.amount!);if(item.effect==='mp')c.mp=Math.min(d.maxMp,c.mp+item.amount!);if(item.effect==='cleanse')for(const k of HARMFUL)delete a.effects[k]
    this.render({x:a.x,y:a.y,kind:'cast',color:item.effect==='mp'?'#a2c5fa':'#b2dea4',sound:'heal'});this.toast(`Used ${item.name}`,'good');void this.persist()
  }
  attribute(attr:Attribute){if(this.save.points>0){this.save.attrs[attr]++;this.save.points--;this.refresh();void this.persist()}}
  upgrade(skill:Skill){const s=this.save,rank=s.ranks[skill.id]??0
    if(skill.owner!==s.hero.classId||s.level<skill.level||s.skillPoints<=0||rank>=skill.rankMax||skill.needs&&!s.ranks[skill.needs])return
    s.ranks[skill.id]=rank+1;s.skillPoints--;this.toast(`${skill.name} · Rank ${rank+1}`,'good');this.render({x:this.activeActor.x,y:this.activeActor.y,kind:'cast',color:skill.color,sound:'level'});void this.persist()
  }
  private transact(message:string|null,success:string){this.toast(message??success,message?'bad':'good');if(!message)void this.persist();return !message}
  equip(i:number,slot?:Slot){return this.transact(equip(this.save,this.actor,i,slot),'Equipment changed')}
  unequip(slot:Slot){return this.transact(unequip(this.save,this.actor,slot),'Equipment removed')}
  trade(kind:'buy'|'sell',key:number|string){return this.transact(trade(this.save,kind,key),kind==='buy'?'Purchase complete':'Item sold')}
  craft(id:string){return this.transact(craft(this.save,id),'Crafting complete')}
  enhance(slot:Slot){return this.transact(enhance(this.save,this.actor,slot),'Equipment strengthened')}
  drop(i:number){const s=this.save.bag[i];if(!s||ITEMS[s.id].type==='Quest')return false
    this.loot(s.id,s.qty,this.activeActor,s.plus);this.save.bag.splice(i,1);return this.transact(null,`${ITEMS[s.id].name} left on the ground`)
  }
  sort(){this.save.bag.sort((a,b)=>ITEMS[a.id].type.localeCompare(ITEMS[b.id].type)||ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));this.refresh()}
  control(id:ActorKey){const a=this.party.find(p=>p.key===id);if(!a||!this.health(a))return false
    this.save.controlled=id;this.clearOrder();this.selected=null;this.resetInput();this.refresh();return true
  }
  recruit(id:CompanionId) {
    if(this.save.companions[id])return
    const d=COMPANIONS[id];this.save.companions[id]=makeCompanion(this.save,id)
    if(this.save.active.length<2){this.save.active.push(id);this.syncParty()}
    this.mark('recruit',id,1);this.toast(`${d.name} joined the party`,'good');void this.persist()
  }
  partyMode(id:CompanionId,mode:Mode){const c=this.save.companions[id];if(c){c.mode=mode;this.refresh();void this.persist()}}
  roster(id:CompanionId){if(!this.save.companions[id])return
    if(this.save.active.includes(id)){
      if(this.save.controlled===id&&!this.control('hero')&&!this.save.active.some(next=>next!==id&&this.control(next))){this.toast('At least one living member must remain','bad');return}
      this.save.active=this.save.active.filter(x=>x!==id)
    }else if(this.save.active.length<2)this.save.active.push(id);else return
    this.syncParty();this.refresh();void this.persist()
  }
  private startQuest(q:Quest){
    if(q.id==='q29'&&!chapterFiveReady(this.save)){this.toast('Chapter V requires the completed I–IV records, the recall and a settled testament custody.','bad');return}
    if(this.save.quests[q.id]||q.after&&this.save.quests[q.after]?.state!=='done')return false
    this.save.quests[q.id]={state:'active',progress:q.objectives.map(()=>0)}
    if(q.category==='Main')this.save.tracked=q.id
    // Optional encounters appear when their work is accepted, even without leaving
    // the current map. Existing encounter permissions/spawn keys are untouched.
    if(SUPPORT_QUESTS.some(side=>side.id===q.id))for(const spawn of this.map.spawns)if(spawn.needs===q.id&&this.onRoute(spawn)&&!this.enemies.some(a=>a.key===spawn.key))this.spawn(spawn)
    for(const ob of q.objectives){
      if(ob.event==='collect'&&ob.target)this.mark('collect',ob.target,countItem(this.save.bag,ob.target),false,q.id)
      if(ob.event==='recruit'&&this.save.companions[ob.target as CompanionId])this.mark('recruit',ob.target,1,false,q.id)
      if(ob.event==='inspect'&&ob.target&&this.save.flags[`echo:${ob.target}`])this.mark('inspect',ob.target,1,false,q.id)
      if(ob.event==='visit'&&this.map.id===ob.target)this.mark('visit',ob.target,1,false,q.id)
    }
    this.toast(`New quest · ${q.title}`,'good','quest');void this.persist();return true
  }
  mark(event:QuestEvent,target:string|undefined,n:number,announce=true,only?:string){
    if(n<=0)return
    for(const [id,data] of Object.entries(this.save.quests))if(data.state==='active'&&(!only||id===only)){
      const q=QUESTS[id];let changed=false
      q.objectives.forEach((o,i)=>{if(o.event===event&&(!o.target||o.target===target)&&data.progress[i]<o.count&&(event!=='kill'||o.map===this.map.id)){
        data.progress[i]=Math.min(o.count,data.progress[i]+n);changed=true
      }})
      if(changed&&data.progress.every((x,i)=>x>=q.objectives[i].count)){
        data.state='ready';if(announce)this.toast(`Objective complete · ${q.title}`,'good','quest')
      }
      if(changed&&event!=='move'&&announce)void this.persist()
    }
  }
  track(id:string){if(this.save.quests[id]&&this.save.quests[id].state!=='done'){this.save.tracked=id;this.refresh()}}
  private finish(q:Quest) {
    const state=this.save.quests[q.id];if(state?.state!=='ready')return
    if(q.id==='q27'&&!recallRecorded(this.save)){this.toast('Choose a recall at the countermand press first.','bad');return}
    if(q.id==='q28'&&!['stay','convoy'].includes(String(this.save.flags['testament-handover'])))return
    if(q.id==='q34'&&!VERDICTS.includes(this.save.flags['c5-verdict'] as Verdict)){this.toast('Record a verdict at the altar before reporting to Edrin.','bad');return}
    if(q.id==='q37'&&!MEMORY_ETHICS.includes(this.save.flags['c6-memory-ethic'] as MemoryEthic)){this.toast('Decide who is asked before you report to Mirae.','bad');return}
    if(q.id==='q40'&&!REMEMBRANCES.includes(this.save.flags['c6-remembrance'] as Remembrance)){this.toast('Write the rule on the reading roll before you speak to Vesper.','bad');return}
    const wasTracked=this.save.tracked===q.id
    const requested:Record<string,[string,number]>={q3:['herb',3],'side-lamps':['essence',2],'side-iron':['ore',2],q15:['bell-key',1]}
    const delivery=requested[q.id]
    if(delivery&&!remove(this.save.bag,...delivery)){this.toast(`Bring ${delivery[1]} × ${ITEMS[delivery[0]].name} in your bag to turn this in.`,'bad');return}
    state.state='done';this.save.gold+=q.gold;this.xp(q.xp)
    const prize=q.id==='q16'?this.save.flags['bell-fate']==='names'?'dawnseal':'cipherheart':q.id==='q21'?this.save.flags['covenant-witness']==='free'?'free-witness':'sealed-writ':q.id==='q26'?this.save.flags['testament-custody']==='commons'?'open-hand':'wardglass':q.prize
    if(prize&&!add(this.save.bag,prize))this.loot(prize,1,this.activeActor)
    if(q.id==='q9')this.save.flags.gate=true
    if(q.id==='q34')this.chapterSignal=5
    if(q.id==='q39')this.save.flags['c6-yesra-freed']=true
    if(q.id==='q40')this.chapterSignal=6
    if(q.id==='q16')restoreNorthernEntry(this.save)
    if(q.id==='q21')restoreTestamentEntry(this.save)
    if(q.id==='q21'||q.id==='q26')restoreAftermathEntries(this.save)
    if(q.next)this.startQuest(QUESTS[q.next]);else if(this.save.tracked===q.id)this.save.tracked=this.main?.id??q.id
    // In fresh play recommend the new local episode; import restoration above never
    // takes a player away from their currently tracked Chapter IV or side quest.
    if(wasTracked&&q.id==='q21')this.save.tracked='q27'
    if(wasTracked&&q.id==='q26')this.save.tracked='q28'
    this.toast(`Quest complete · ${q.title}`,'good','quest');this.render({x:this.activeActor.x,y:this.activeActor.y,kind:'cast',color:'#f2d78e',sound:'quest'});void this.persist()
    if(q.id==='q10')this.say(q.end,QUESTS.q10.finish,this.shardChoices(),'A choice at the end of Chapter I')
    else if(q.id==='q11'){
      const branch=this.entry==='warned'?'Your letter reached the Crown before it reached Iona. Two men with bronze shields followed me as far as the canal. They’ll be watching the public stair.':'Good. The Crown is still looking in the forest. I know a way through the canal. By the time they look down, we’ll be inside.'
      this.say('veyra',[branch,...q.finish],[],q.title)
    }else if(q.id==='q12'){
      const line=this.entry==='warned'?'Use the eastern public stair. The Crown is reading your letter in every ward. Veyra sent word ahead, but the two bailiffs have orders to hold the archive.':'Use the culvert south of the western bridge. There’s a bronze basket by the drain. Keep your feet out of the silt; the things there can hear you walk.'
      this.say('iona',[line,...q.finish],[],q.title)
    }else if(q.id==='q14'){
      this.say('seris-archive',this.save.active.includes('tarek')?BELL_REVELATION:BELL_REVELATION.filter(l=>typeof l==='string'||l.speaker!=='tarek'),[],q.title)
    }else if(q.id==='q15'){
      this.say('bell-altar',[...q.finish,...BELL_VISION],[],'An echo in the bronze','/art/bell-sanctum.webp')
    }else if(q.id==='q16'){
      const open=this.save.flags['bell-fate']==='names'
      this.chapterSignal=2
      this.say('iona',[open?'I will read the names in the square. Tarek’s signature goes with them, not behind them. The families will have witnesses. We will have to protect those witnesses.':'I will take copies to the families. They decide when to speak. The Crown will call our evidence a rumour; we must keep the originals safe until the witnesses are ready.',...q.finish],[],'Chapter II complete · The Bell Below','/art/vesperhold.webp')
    }else if(q.id==='q18'){
      const trusted=this.save.flags['covenant-trust']==='trust'
      this.say('veyra',[{speaker:'hero',text:trusted?'Walk beside me. I keep the commission. If another order comes, I hear it before you answer.':'No more orders between us. You may walk with the party, but I will not use your seal to open a private way.'},{speaker:'veyra',text:trusted?'The side stair will answer my seal. You can read every page of the commission. I should have offered both before you had to ask.':'Then we take the public hall. I will not call a boundary a betrayal.'}],[],q.title,'/art/chapters/covenant.webp')
    }else if(q.id==='q19'){
      this.say('oren',[...q.finish,this.save.flags['covenant-proof']==='verified'?'Write the flood into my account. Write that the name is uncertain. Hadrik’s latch will accept the correction; it was built to hear a witness, not a legend.':'The shrine accepts the winter account. That is not the same as proving it. A training frame has answered the old command. Be careful past the latch.'],[],q.title,'/art/chapters/covenant.webp')
    }else if(q.id==='q20'){
      this.say('hero',q.finish,[],'A living hand · An unanswered letter','/art/chapters/covenant.webp')
    }else if(q.id==='q21'){
      this.chapterSignal=false
      const response=this.save.flags['covenant-witness']==='sealed'?'Oren watches the seal harden. “Then I can no longer correct it.” The writ will compel a hearing; it cannot promise the account is true.':this.save.flags['witness-backed']?'Oren writes the date of the flood, crosses out the stranger’s name, and signs. “Take that. And if I remember differently, let me say so.”':'“I cannot swear to it yet.” Oren leaves the signature blank. You fold the account without sealing it. His door remains open.'
      this.say('oren',[response,...q.finish,{speaker:'chronicle',text:'The northern testimony is settled. The pilgrim road remains open. Before you leave, Veyra has identified outstanding commissions in the training hall: ending their author did not stop the copies.'}],[],'Northern testimony · The Ashen Covenant','/art/chapters/covenant.webp')
    }else if(q.id==='q22'){
      const route=sanctuaryRoute(this.save);this.save.flags['sanctuary-route']=route
      const response=route==='witness'?'Oren’s corrected, voluntary account has a name Naima can write back to. “Use the witness door. No guards, no audience. He can send a correction the same way.”':route==='writ'?'Naima reads the writ. “They have to admit you. They will also know you are coming.” The public stair opens under a pair of Synod Censors.':'Naima leaves the witness line empty. “You do not owe me a better memory. Use the public stair. What you do here can be witnessed here.”'
      this.say('naima',[response,...q.finish],[],q.title,TESTAMENT_ART);void this.persist()
    }else if(q.id==='q23'){
      this.save.flags['lyra-refused']=true
      this.say('lyra',[...LYRA_REFUSAL,...q.finish.map(text=>({speaker:'hero',text}))],[],'The empty seat · Lyra’s refusal',TESTAMENT_ART);void this.persist()
    }else if(q.id==='q24'){
      this.save.flags['annex-gate']=true
      // This quest completes inside the boss map. Add its newly unlocked actors without
      // resetting the map, duplicating enemies, or teleporting the party.
      for(const spawn of this.map.spawns)if(spawn.needs==='q25'&&this.onRoute(spawn)&&!this.enemies.some(a=>a.key===spawn.key)&&!this.save.flags['inquisitor-cleared'])this.spawn(spawn)
      this.say('hero',[this.save.flags['testament-method']==='relay'?'You leave the manual returns within reach of the beds. The shared circuit will need people to tend it. It will not need a prisoner.':'You cut the vessel feed. Emergency votives stir behind the grating. '+(this.save.quests['side-rounds']?.state==='done'?'The hand pump and oil lamps will carry the ordinary wards through the dark.':'The ordinary wards lose their light too. Naima will need help keeping the patients here.'),...q.finish],[],q.title,TESTAMENT_ART);void this.persist()
    }else if(q.id==='q25'){
      this.say('hero',q.finish,[],'The release · A refusal in your sibling’s hand',TESTAMENT_ART)
    }else if(q.id==='q26'){
      this.chapterSignal=false
      const care=this.save.flags['testament-safe']===true,accountable=this.save.flags['testament-accountable']===true
      const response=this.save.flags['testament-custody']==='commons'?'Naima posts the release instructions without the patients’ names. “Anyone can learn to open it. Including someone who means to close it again. We keep teaching the difference.”':'Naima gives three wardkeepers separate copies. No Crown or Synod seal. “An escrow, not a secret forever. If they stop answering to the patients, we open the book.”'
      this.say('naima',[response,care?'The wards remain usable. The people who stay do so with water, light and a working way out.':'Without the feed or a repaired pump, the wardkeepers move patients into the city. Everyone is out of the seat, but the interrupted care is a real cost.',accountable?'Living countersignatures go with the protocol. The public will hear from people who can correct the account.':'The protocol travels without independent countersignatures. A sealed claim is not a substitute; you will need living witnesses at the citadel.',...q.finish,{speaker:'chronicle',text:'The protocol is settled; the handover is not. Naima’s new shift rota is in the hospice court. Check the ordinary ward exits, then decide how care will continue. The displaced road to Greyhaven opens after the shift book is settled; Chapters VI–VII remain unimplemented.'}],[],'The sanctuary protocol · The Channel’s Testament',TESTAMENT_ART)
    }else if(q.id==='q27'){
      this.chapterSignal=chapterComplete(this.save,3)?3:false
      const response=this.save.flags['covenant-recall']==='public'?'The redacted command is posted at each relay. Veyra’s signature remains visible. Anyone can prove what was ordered; the Crown will hear that proof before you reach its gate.':'The relay keepers receive private counterorders. Fewer pursuers will know the route, but you carry the burden of proving what was recalled. The original is retained, not burned.'
      this.say('veyra',[response,...q.finish,{speaker:'chronicle',text:'Chapter III is complete. The existing pilgrim road and every earlier choice remain intact. The recall will travel with you toward the two oaths.'}],[],'Chapter III complete · The Ashen Covenant','/art/chapters/covenant.webp')
    }else if(q.id==='q28'){
      this.chapterSignal=chapterComplete(this.save,4)?4:false
      const response=this.save.flags['testament-handover']==='stay'?'The volunteers keep the hospice open. A small escort will carry the protocol; fewer hands can travel to the citadel. Patients who want to leave may still go.':'The volunteers will accompany a staffed convoy. Patients may take city beds instead; no one is put on a road by decree. The hospice will close its ordinary wards for the departure, and the travelling party accepts responsibility for more people.'
      this.say('naima',[response,this.save.flags['testament-safe']===false?'The earlier relocation is not crossed out. Preparing a safer handover now does not make the interrupted care disappear.':'The handover records a working ward, not a miracle without a maintenance bill.',...q.finish,{speaker:'chronicle',text:'Chapter IV is complete. The service road to Greyhaven is open in the annex; the displaced road leads to Chapter V. Chapters VI–VII and the three full-campaign endings are not yet playable. The recall and handover remain in this save for the continuation.'}],[],'Chapter IV complete · The Channel’s Testament',TESTAMENT_ART)
    }else if(q.id==='q29'){
      this.say('c5-ilan',[this.save.quests.q28?.state==='done'?'The annex sent word ahead. A keeper, a convoy, and a wall’s worth of complaints about bread. I will take the complaints. You can take the road.':'The annex sent word ahead. I hope you are more useful than the seal on that letter.',...q.finish],[],'The road of the displaced','/art/expansion/cinematics/chapter-5-opening.png')
    }else if(q.id==='q30'){
      this.say('c5-ilan',[this.save.flags['c5-marshal-cleared']?'The north road is open. Do not expect the citadel to thank a road.':'Wagons first. Always wagons first.',...q.finish],[],q.title,'/art/expansion/cinematics/chapter-5-opening.png')
    }else if(q.id==='q31'){
      this.say('c5-sela',[this.save.flags['c5-verdict']?'You read the column. Good. Now decide what the column is going to do.':'You read the column. Good. Now read the margin.',...q.finish],[],q.title,'/art/expansion/cinematics/chapter-5-opening.png')
    }else if(q.id==='q32'){
      this.say('c5-sela',[...q.finish],[],q.title,'/art/expansion/cinematics/chapter-5-opening.png')
    }else if(q.id==='q33'){
      this.say('c5-edrin',[...q.finish],[],'The Crown Marshal · A vault that still thinks it is a wall','/art/expansion/cinematics/chapter-5-ending.png')
    }else if(q.id==='q35'){
      this.say('c6-halden',[...q.finish,{speaker:'chronicle',text:'The Veil’s road does not lead to the dead. It leads to the copies the house made in order to stop asking them. Chapter VII waits below the reliquary; the Sovereign has already noticed the door.'}],[],q.title,CHAPTER_SIX_ART)
    }else if(q.id==='q36'){
      this.say('c6-orla',[...q.finish,'A copy that can say no is a witness. A copy that cannot is a message.'],[],q.title,CHAPTER_SIX_ART)
    }else if(q.id==='q37'){
      this.say('c6-mirae',[this.save.flags['c6-memory-ethic']==='ask'?'You write the asking into the household. The house will keep the copy, but it will keep the question with it. Mirae dates the page before she lets you go.' :'You preserve the record whole and do not pretend the copies agreed to it. Mirae writes the date anyway. “Keeping is not the same as asking. I would rather the house be honest about which one it is doing.”',...q.finish,'The copy is asked. Its answer is recorded.'],[],q.title,CHAPTER_SIX_ART)
    }else if(q.id==='q38'){
      this.say('c6-bren',[...q.finish,'The instrument’s ledger is evidence, not a receipt.'],[],q.title,CHAPTER_SIX_ART)
    }else if(q.id==='q39'){
      this.say('c6-yesra',[...q.finish,'The mask is broken. The morning it kept is dated.'],[],q.title,CHAPTER_SIX_ART)
    }else if(q.id==='q40'){
      this.chapterSignal=6
      const names=this.save.flags['c6-remembrance']==='names'
      this.say('c6-vesper',[names?'The reading roll goes up beside the reliquary door. Every borrowed memory is returned by name, and anyone may read what was borrowed from whom. The Sovereign will call it a robbery. The families will call it a receipt.':'The returns are made in private, with the reasons kept by the families who gave them. The Crown will read an empty column and call the account incomplete. Vesper writes that objection down too.',...q.finish,{speaker:'chronicle',text:'Chapter VI is complete. Chapter VII and the full-campaign endings remain unimplemented. The ethic you chose and the roll you wrote remain in this save for the continuation.'}],[],'Chapter VI complete · Beyond the Memory',SOVEREIGN_ART)
    }else if(q.id==='q34'){
      this.chapterSignal=5
      const open=this.save.flags['c5-verdict']==='public'
      this.say('c5-edrin',[open?'The tribunal will read the whole ledger. Every family named in it will hear what the wall cost them. The people who profited will hear it too. We will need guards at the doors.':'The witness council will hear it first. Names stay with the people who gave them. The Crown will call that a secret; we will keep the reading roll open so it cannot stay one.',...q.finish,{speaker:'chronicle',text:'Chapter V is complete. Chapters VI–VII and the full-campaign endings remain unimplemented. The verdict, the recall and the handover remain in this save for the continuation.'}],[],'Chapter V complete · The War of the Two Oaths','/art/expansion/cinematics/chapter-5-ending.png')
    }else this.say(q.end,q.finish,[],q.title)
  }
  private correctSideRecord(id:string){
    const northern=id==='c3-pay-counter',quest=northern?'c3-side-testimony':'c4-side-testimony',q=this.save.quests[quest]
    const title=QUESTS[quest].title,art=northern?'/art/chapters/covenant.webp':TESTAMENT_ART
    if(!q)return
    if(q.state==='done'||q.progress[1]){this.say('hero',[northern?'The correction retains all six unpaid nights. Bring the account to Oren; finding an error is not the same as paying what is owed.':'The impressions have been copied without heat. Take the correction to Naima. The original belongs to the patient.'],[],title,art);return}
    if(!q.progress[0]){this.say('hero',[northern?'Read the ration issue ledger in the west classroom first. This counter cannot tell us when the apprentices were due back.':'Examine the erased chart beside the sanctuary’s eastern basin first. Do not apply a treatment to evidence we have not seen.'],[],title,art);return}
    const correct=()=>{
      const state=this.save.quests[quest];if(!state||state.state==='done'||!state.progress[0]||state.progress[1])return
      this.mark('puzzle',northern?'c3-pay-correction':'c4-chart-copy',1)
      this.save.flags[northern?'echo:c3-pay-correction':'echo:chart-copy']=true
      this.say('hero',[northern?'You use the issue date and the six-night allowance. The last column becomes “absence unaccounted for”; the unpaid balance stays. The machine cannot decide whether the apprentices deserted.':'You open the side shutter and cover the focusing lens. Shadows make the old indentations readable: “not measured.” No heat, no invented pain score. You leave the patient’s name out of the travelling copy.'],[],title,art);void this.persist()
    }
    this.say('hero',[northern?'The ledger allows six nights between issue and return. The counter stopped pay on the issue date. Its two settings ask which date establishes the debt.':'The ink was scraped away, but the pen left impressions. The bench offers a hot focused beam and a cool side shutter. A note warns that the ward paper scorches before the ink darkens.'],[
      {label:northern?'Count six nights from the issue date':'Use cool light across the paper',run:correct},
      {label:northern?'Treat the missing return stamp as desertion':'Concentrate the hot beam on the erasure',run:()=>this.say('hero',[northern?'An absent stamp cannot prove when somebody deserted. I will not turn a missing answer into a conviction. The issue date and the allowance are the facts we have.':'The edge begins to curl. You close the beam before it touches the writing. Use the side shutter; a sharper light is not always a better answer.'],[],title,art)},
      {label:northern?'Leave the record unchanged for now':'Leave the chart sealed for now',run:()=>{}},
    ],title,art)
  }
  private chooseVerdict(){
    const q=this.save.quests.q34
    if(!q||q.state==='done')return
    if(!this.save.flags['c5-marshal-cleared']||!countItem(this.save.bag,'c5-record-of-two-oaths')){this.say('hero',['The altar needs the disposition ledger. The marshal carried it; the vault will not release a record it still considers classified.']);return}
    if(VERDICTS.includes(this.save.flags['c5-verdict'] as Verdict)){this.say('hero',['The verdict is recorded. Edrin is waiting to sign beneath it.']);return}
    const choose=(verdict:Verdict)=>{
      const state=this.save.quests.q34
      if(!state||state.state==='done'||VERDICTS.includes(this.save.flags['c5-verdict'] as Verdict))return
      this.save.flags['c5-verdict']=verdict
      this.mark('inspect','c5-altar',1);void this.persist()
      this.say('hero',[verdict==='public'?'You write the verdict in the open column, then copy it to the notice boards the Crown must maintain. Anyone may read who ordered the wall and who paid for it. Anyone may also see who spoke.':'You write the verdict into the witnesses’ roll and leave the public column for a summary. The families hold their own names. The Crown can call it a closed hearing; it cannot call the dead an arithmetic error.'],[],'A verdict with a complaint column','/art/expansion/cinematics/chapter-5-ending.png')
    }
    this.say('hero',[this.save.flags['c5-verdict']?'A verdict is already written here.':'The ledger has two empty seals and one complaint column. The altar does not decide what is just. It decides who can still answer.',{speaker:'hero',text:'A public verdict makes the siege provable to everyone. A protected verdict keeps the names with the witnesses. Neither one lets me pretend the gate cost nothing.'}],[
      {label:'Open tribunal · the ledger read aloud',run:()=>choose('public')},
      {label:'Witness council · the ledger held in escrow',run:()=>choose('protected')},
    ],QUESTS.q34.title,'/art/expansion/cinematics/chapter-5-ending.png')
  }
  /** Chapter VI's ethic: who is asked before a copy is kept. Written once. */
  private chooseMemoryEthic(){
    const q=this.save.quests.q37
    if(!q||q.state==='done')return
    if(!q.progress[0]){this.say('hero',['Read the household roll at Veyrholm first. I will not decide who is asked while a copy is still pretending to be a household.']);return}
    if(MEMORY_ETHICS.includes(this.save.flags['c6-memory-ethic'] as MemoryEthic)){this.say('hero',['The ethic is already written. Mirae is waiting to hear what the house chose.']);return}
    const choose=(ethic:MemoryEthic)=>{
      const state=this.save.quests.q37
      if(!state||state.state==='done'||!state.progress[0]||MEMORY_ETHICS.includes(this.save.flags['c6-memory-ethic'] as MemoryEthic))return
      this.save.flags['c6-memory-ethic']=ethic
      this.mark('puzzle','c6-consent',1);void this.persist()
      this.say('hero',[ethic==='ask'?'You put the question in the household’s own hand: the copy may stay, but only while it can say no. The house offers the garden again. This time the offer includes a door.':'You keep the record whole and write, beside it, that the copies did not consent. The page is honest even where the house is not. Mirae will decide what to tell the copy.'],[],QUESTS.q37.title,CHAPTER_SIX_ART)
    }
    this.say('hero',[...MEMORY_OPENING_LINES,{speaker:'hero',text:'A memory can be offered or taken. Both look like keeping it.'}],[
      {label:'Ask the living · a copy is offered, never taken',run:()=>choose('ask')},
      {label:'Preserve the record · copies outlive the asking',run:()=>choose('preserve')},
    ],QUESTS.q37.title,CHAPTER_SIX_ART)
  }
  /** Chapter VI's conclusion: how returns reach the people they were taken from. */
  private chooseRemembrance(){
    const q=this.save.quests.q40
    if(!q||q.state==='done')return
    if(!this.save.flags['c6-sovereign-cleared']){this.say('hero',['The Sovereign still holds the reliquary. It will not release a roll it considers its own archive.']);return}
    if(REMEMBRANCES.includes(this.save.flags['c6-remembrance'] as Remembrance)){this.say('hero',['The roll is written. Vesper is waiting to hear it read.']);return}
    const choose=(roll:Remembrance)=>{
      const state=this.save.quests.q40
      if(!state||state.state==='done'||REMEMBRANCES.includes(this.save.flags['c6-remembrance'] as Remembrance))return
      this.save.flags['c6-remembrance']=roll
      this.mark('puzzle','c6-remembrance',1);void this.persist()
      this.say('hero',[roll==='names'?'You write the open roll: every borrowed memory returned by name, readable by anyone who gave one. The Sovereign can call it a burglary. The families can call it a receipt.':'You write the quiet roll: the returns are made, and the reasons stay with the families. The Crown will read an empty column and call it an incomplete account.'],[],QUESTS.q40.title,SOVEREIGN_ART)
    }
    this.say('hero',['The reliquary keeps a reason for every memory it returned and every one it refused to. Two columns are empty: the one where a person said yes, and the one where they said no.',{speaker:'hero',text:'A roll that nobody can read is a promise made to the wall. A roll that everyone can read is a promise made to the Crown. Neither is automatically the kind one.'}],[
      {label:'The open roll · every borrowed memory is returned by name',run:()=>choose('names')},
      {label:'The quiet roll · returns are made, but the reasons stay with the families',run:()=>choose('silence')},
    ],QUESTS.q40.title,SOVEREIGN_ART)
  }
  private chooseCovenantRecall(){
    const q=this.save.quests.q27
    if(!q||q.state==='done')return
    if(!q.progress[0]){this.say('hero',['Read the dispatch carbon in the upper relay office first. Do not sign a recall without knowing what the press is still sending.']);return}
    if(recallRecorded(this.save)){this.say('hero',['The recall is already committed. Bring the docket to Veyra at the refuge; her undertaking belongs in the same account.']);return}
    const choose=(method:'public'|'quiet')=>{
      if(this.save.quests.q27?.state==='done'||!this.save.quests.q27?.progress[0]||recallRecorded(this.save))return
      this.save.flags['covenant-recall']=method
      this.mark('puzzle','covenant-recall',1);void this.persist()
      this.say('hero',[method==='public'?'You block out the destination column, then print the command and the author’s name. A keeper cannot plausibly claim never to have seen this recall. Neither can the Crown.':'You send a signed counterorder down each private route and retain the carbon. The routes remain less visible; proving that the recalls arrived will be your responsibility.','Veyra is waiting at the refuge. A machine cannot give her undertaking for her.'],[],'The countermand is sent','/art/chapters/covenant.webp')
    }
    this.say('veyra',[...RECALL_OPENING,{speaker:'hero',text:'The destinations do not leave this room. A public recall makes the command provable and warns the Crown. Private recalls protect the relay network, but leave us carrying the proof. Neither route clears your name.'}],[
      {label:'Publish the command; redact its destinations',run:()=>choose('public')},
      {label:'Send private recalls; retain the original',run:()=>choose('quiet')},
    ],QUESTS.q27.title,'/art/chapters/covenant.webp')
  }
  private chooseTestamentHandover(){
    const q=this.save.quests.q28
    if(!q||q.state==='done')return
    if(!q.progress[0]||!q.progress[1]){this.say('naima',['Read the voluntary rota in the hospice court and test the ordinary ward doors in the sanctuary. I will not sign for a shift or an exit we have only imagined.'],[],QUESTS.q28.title,TESTAMENT_ART);return}
    const care=testamentCare(this.save)
    const choose=(plan:'stay'|'convoy')=>{
      const state=this.save.quests.q28
      if(!state||state.state==='done'||!state.progress[0]||!state.progress[1]||plan==='stay'&&!testamentCare(this.save))return
      this.save.flags['testament-handover']=plan
      this.save.flags['handover-ward-ready']=testamentCare(this.save)
      this.mark('talk','naima',1);this.finish(QUESTS.q28)
    }
    this.say('naima',[{speaker:'naima',text:'The volunteers cannot staff the hospice and accompany a full convoy at the same time. The patients choose whether to travel. We choose what care we can honestly offer them.'},{speaker:'hero',text:care?'The wards have light or a working fallback. We can leave a staffed hospice and a smaller escort—or bring the volunteers with those who choose the road.':'The wards still have neither a feed nor the repaired pump. We can organise a staffed convoy, or return to the ordinary work before promising to keep this place open.'},{speaker:'naima',text:this.save.flags['testament-custody']==='commons'?'The public protocol can be copied without us. Leaving does not mean taking away the instructions. It does mean finding people to answer when they fail.':this.save.flags['testament-custody']==='escrow'?'The escrow copies remain with the wardkeepers. No officer gets to turn a travelling keeper into the sole owner of a release.':'The older copy does not record who accepted custody. We will not invent that agreement in this shift book.'}],[
      ...(care?[{label:'Keep the hospice open; send a small escort',run:()=>choose('stay')}] : []),
      {label:'Accompany the patients’ staffed convoy',run:()=>choose('convoy')},
      {label:'Leave the plan undecided for now',run:()=>{}},
    ],QUESTS.q28.title,TESTAMENT_ART)
  }
  private turnTestamentDial(id:string){
    const q=this.save.quests.q24
    if(!q||q.state==='done'||this.save.flags['relay-calibrated']){this.toast('The release circuit is calibrated');return}
    if(!q.progress[0]){this.say('hero',['Read the joint research contract before touching the selectors. It contains the test conditions.']);return}
    const source=id==='source-selector',key=source?'relay-source':'relay-return',values=source?RELAY_SOURCES:RELAY_RETURNS,labels=source?SOURCE_LABELS:RETURN_LABELS
    const current=values.indexOf(String(this.save.flags[key]) as never),index=((current<0?0:current)+1)%values.length
    this.save.flags[key]=values[index];this.toast(`${source?'Feed':'Return'} · ${labels[index]}`)
    if(this.save.flags['relay-source']==='ward'&&this.save.flags['relay-return']==='release'){
      this.save.flags['relay-calibrated']=true;this.mark('puzzle','testament-relay',1)
      this.toast('Test passed · No living subject, release from either side','good')
    }
    this.refresh();void this.persist()
  }
  private chooseTestamentMethod(){
    const q=this.save.quests.q24
    if(!q||q.state==='done')return
    if(!q.progress[0]||!q.progress[1]){this.say('hero',['Test the circuit first. Feed to the ward circuit; return to a release any hand can reach. The two selectors are beside the lower benches.']);return}
    const choose=(method:'relay'|'sever')=>{
      if(!this.save.quests.q24||this.save.quests.q24.state==='done')return
      this.save.flags['testament-method']=method;this.mark('inspect','mercy-console',1);this.finish(QUESTS.q24)
    }
    this.say('lyra',[{speaker:'lyra',text:'The release works. A shared relay keeps the wards lit, but people will have to tend it and keep the handles free. Cutting the feed ends this machine’s claim immediately. It also darkens the wards and wakes its emergency votives.'},{speaker:'hero',text:this.save.quests['side-rounds']?.state==='done'?'The wardkeepers have water and lamps. They helped us prepare. I can choose without pretending either route costs nothing.':'We have not repaired the hand pump. If I cut the feed now, ordinary patients will have to move. I can still return to Naima before deciding.'},{speaker:'lyra',text:'Neither plan puts me in that seat. Choose how we do the work—not who gets used to do it.'}],[
      {label:'Build the patient-controlled relay',run:()=>choose('relay')},
      {label:'Cut the feed; take the wards dark',run:()=>choose('sever')},
    ],QUESTS.q24.title,TESTAMENT_ART)
  }
  private chooseTestamentCustody(){
    if(this.save.quests.q25?.state!=='done'||this.save.quests.q26?.state==='done')return
    const choose=(custody:'commons'|'escrow')=>{
      if(this.save.quests.q26?.state==='done')return
      this.save.flags['testament-custody']=custody
      this.save.flags['testament-safe']=testamentCare(this.save)
      this.save.flags['testament-accountable']=testamentAccountable(this.save)
      this.mark('talk','naima',1);this.finish(QUESTS.q26)
    }
    this.say('naima',[QUESTS.q26.begin,testamentCare(this.save)?'The wards have a working fallback. That part of the promise can be kept.':'The interrupted wards have to relocate. We will put that cost in the account, not hide it in a footnote.',testamentAccountable(this.save)?'Oren or the wardkeepers can countersign as living witnesses. They can also disagree with us.':'There is no independent countersignature yet. You can still help the wardkeepers with their rounds before closing this account. The choice alone will not create a witness.'],[
      {label:'Publish a commons of release instructions',run:()=>choose('commons')},
      {label:'Place the protocol in wardkeepers’ escrow',run:()=>choose('escrow')},
    ],QUESTS.q26.title,TESTAMENT_ART)
  }
  private chooseCovenantOrder(){
    if(this.save.quests.q18?.state==='done')return
    const choose=(trust:'trust'|'distance')=>{
      if(this.save.quests.q18?.state==='done')return
      this.save.flags['covenant-trust']=trust;this.save.flags['covenant-oath-decided']=true
      this.mark('inspect','kill-order',1);this.finish(QUESTS.q18)
    }
    this.say('veyra',[...QUESTS.q18.finish,...COVENANT_ORDER_LINES.map(line=>line.speaker==='hero'&&!this.save.companions.veyra?{...line,text:'You let me walk into reach of someone who had agreed to kill me.'}:line)],[
      {label:'Keep Veyra beside you; keep the commission',run:()=>choose('trust')},
      {label:'Set a boundary; refuse her private route',run:()=>choose('distance')},
    ],'The hand beneath the seal','/art/chapters/covenant.webp')
  }
  private chooseCovenantProof(){
    if(this.save.quests.q19?.state!=='ready')return
    const choose=(proof:'verified'|'borrowed')=>{
      if(this.save.quests.q19?.state!=='ready')return
      this.save.flags['covenant-proof']=proof;this.finish(QUESTS.q19)
    }
    this.say('oren',[lore('I remember {assassin} in the snow. The calendar and the silt prove someone came after the flood. I cannot promise the name belongs to that visitor.'),{speaker:'hero',text:'The shrine wants a name, not an answer. We can correct the account—or use the memory it has supplied to make the order listen.'},{speaker:'oren',text:'If you use the winter account, the old sentries will answer it too. If you correct me, leave the visitor’s name uncertain. That is all the evidence supports.'}],[
      {label:'Correct the account with the physical evidence',run:()=>choose('verified')},
      {label:'Use the shrine’s memory; wake the old sentry',run:()=>choose('borrowed')},
    ],QUESTS.q19.title,'/art/chapters/covenant.webp')
  }
  private chooseCovenantWitness(){
    if(this.save.quests.q21?.state==='done'||this.save.quests.q20?.state!=='done')return
    const choose=(fate:'free'|'sealed')=>{
      if(this.save.quests.q21?.state==='done')return
      this.save.flags['covenant-witness']=fate
      // The final outcome is earned through evidence and conduct, not this button alone.
      this.save.flags['witness-backed']=fate==='free'&&this.save.flags['covenant-proof']==='verified'&&(this.save.flags['covenant-trust']==='trust'||this.save.quests['side-hearth']?.state==='done')
      this.mark('talk','oren',1);this.finish(QUESTS.q21)
    }
    this.say('oren',['An unsealed statement can be corrected. A sealed writ can force the order to hear us. It also turns what I said into something I can no longer take back.','You found the discrepancies. You saw the locks. Tell me whether I still get to say no.'],[
      {label:'Leave his testimony voluntary and correctable',run:()=>choose('free')},
      {label:'Seal the winter account into a binding writ',run:()=>choose('sealed')},
    ],QUESTS.q21.title,'/art/chapters/covenant.webp')
  }
  private shardChoices(fromPass=false):Choice[]{return [
    {label:'Keep the shard hidden',run:()=>this.ending('hidden','Then the shard stays with you. No record the Crown can seize. No public witness if they come for us. I understand the risk.',fromPass)},
    {label:'Warn the kingdom',run:()=>this.ending('warned','Then I sign the warning, and the warrant that led us here. They do not get to publish one without the other.',fromPass)},
  ]}
  private ending(decision:'hidden'|'warned',text:string,fromPass=false){
    if(this.save.flags.decision)return
    this.save.flags.decision=decision;this.chapterSignal=1;void this.persist()
    if(fromPass){this.mark('talk','veyra',1);this.finish(QUESTS.q11);return}
    this.say('tarek',[text,lore('The dispatch contains a damaged travel record from {homeland}. A survivor called {assassin} is said to have refused both factions. The date is missing. It is a lead, not proof that the old stories ended well.'),'You wrap the shard beside the second cup. Far in the north, a bell answers. Someone paid for your life. You mean to find them, not spend their sacrifice on another unquestioned order. Ashen Pass is open.'],[],'Chapter I complete · The Broken Seal')
  }
  private chooseFate(){
    this.say('iona',['I can read each name in the square and make the Crown hear them. Or I can take the book to the families and let them decide when to speak.','Public names make witnesses—and targets. Private copies protect families, but let the Crown deny the scale of what it did. Neither choice makes the danger disappear.'],[
      {label:'Read the names in public',run:()=>this.endBell('names')},
      {label:'Shelter the names with the families',run:()=>this.endBell('sheltered')},
    ],QUESTS.q16.title)
  }
  private endBell(fate:'names'|'sheltered'){
    if(this.save.quests.q16?.state==='done')return
    this.save.flags['bell-fate']=fate;this.mark('talk','iona',1);this.finish(QUESTS.q16)
  }
  private setSpeaker(d:Conversation){
    const line=d.lines[d.index],id=typeof line==='string'?d.origin:line.speaker,p=personFor(id)
    d.portrait=personaId(id);d.speaker=id==='hero'?this.save.name:p?.name??NAMES[id]??id
    if(p)this.save.flags[`met:${p.id}`]=true
  }
  say(id:string,lines:StoryLine[],choices:Choice[]=[],caption=personFor(id)?.title??CAPTIONS[id]??'From the Chronicle',art?:string){
    this.clearOrder();this.resetInput();this.dialog={speaker:id,portrait:id,origin:id,caption,lines,index:0,choices,art};this.setSpeaker(this.dialog);this.refresh()
  }
  next(){if(!this.dialog)return;const d=this.dialog;if(d.index<d.lines.length-1){d.index++;this.setSpeaker(d);this.refresh()}else if(!d.choices.length)this.dismiss()}
  dismiss(){if(this.dialog){this.dialog=null;this.refresh();void this.persist()}}
  choose(choice:Choice){if(!this.dialog||!this.dialog.choices.includes(choice)||this.dialog.index<this.dialog.lines.length-1)return;this.dialog=null;choice.run();this.refresh()}
  private speak(f:Feature){
    const choices:Choice[]=[];const main=this.main
    let lines=[NPC_TEXT[personaId(f.id)]??'The road is quiet today.']
    const ready=QUEST_LIST.filter(q=>q.end===f.id&&this.save.quests[q.id]?.state==='ready')
    for(const q of ready)choices.push({label:`Report: ${q.title}`,run:()=>q.id==='q16'?this.chooseFate():q.id==='q19'?this.chooseCovenantProof():q.id==='q21'?this.chooseCovenantWitness():q.id==='q26'?this.chooseTestamentCustody():q.id==='q28'?this.chooseTestamentHandover():this.finish(q)})
    if(main?.giver===f.id&&this.save.quests[main.id].state==='active')lines=[main.begin]
    if(f.id==='veyra'&&main?.id==='q11'&&this.save.quests.q11.state==='active')choices.push({label:'Show Veyra the Oath Shard',run:()=>{
      if(!this.save.flags.decision){this.say('veyra',['I can still get a letter to the city before we’re seen. What did you intend to tell the Crown?'],this.shardChoices(true),'The unfinished choice');return}
      this.mark('talk',f.id,1);this.finish(main)
    }})
    if(f.id==='iona'&&main?.id==='q12'&&this.save.quests.q12.state==='active'){
      if(this.save.quests.q12.progress[0])choices.push({label:'Ask about the erased names',run:()=>{this.mark('talk',f.id,1);this.finish(main)}})
      else lines.push('Read the census in the square first. Note where the rows have been cut away. That tells you more than the numbers do.')
    }
    if(f.id==='seris-archive'&&main?.id==='q14'&&this.save.quests.q14.state==='active')choices.push({label:'Hear what happened at the seal',run:()=>{this.mark('talk',f.id,1);this.finish(main)}})
    if(f.id==='iona'&&main?.id==='q16'&&this.save.quests.q16.state==='active')choices.push({label:'Decide what happens to the names',run:()=>this.chooseFate()})
    if(f.id==='oren'&&main?.id==='q17'){
      lines=['I answered the coordinates, not the sender. You brought the commission yourself. Good. I was afraid they would send someone to deliver you.']
      choices.push({label:'Ask about the obsolete cipher',run:()=>{this.mark('talk','oren',1);this.finish(QUESTS.q17)}})
    }
    if(f.id==='oren'&&main?.id==='q21'&&this.save.quests.q21.state==='active')choices.push({label:'Decide how to carry the testimony',run:()=>this.chooseCovenantWitness()})
    if(f.id==='oren'&&this.save.quests.q21?.state==='done')lines=[this.save.flags['covenant-witness']==='sealed'?'The writ has my words. If I remember something different, will anyone still hear me?':this.save.flags['witness-backed']?'I have kept a copy. If the account changes, I will send you the correction. That is what witnesses are for.':'No new memory today. The door still opens. Both of those things matter.']
    if(f.id==='veyra-covenant'&&this.save.quests.q27&&this.save.quests.q27.state==='active'){
      if(recallRecorded(this.save))choices.push({label:'Hear Veyra’s undertaking for the recall',run:()=>{this.mark('talk','veyra-covenant',1);this.finish(QUESTS.q27)}})
      else choices.push({label:'Ask about the outstanding commissions',run:()=>this.say('veyra',RECALL_OPENING,[],QUESTS.q27.title,'/art/chapters/covenant.webp')})
    }
    if(f.id==='veyra-covenant'&&this.save.flags['covenant-trust'])lines=[this.save.flags['covenant-trust']==='trust'?'No new commissions. I will tell you before I open the next one.':'The public hall, as you asked. I can carry my own explanations.']
    if(f.id==='veyra-covenant'&&this.save.quests.q27?.state==='done'&&recallRecorded(this.save))lines=[this.save.flags['covenant-recall']==='public'?'The relays have posted the redacted order. My signature stayed on the page. I am answering the first replies; some are not questions I wanted to be asked.':'The private recalls are travelling. I have kept each receipt beside the carbon. I will not ask you to accept my silence as evidence again.']
    if(f.id==='naima'&&main?.id==='q22'&&this.save.quests.q22.progress[1])choices.push({label:'Present the northern account',run:()=>{this.mark('talk','naima',1);this.finish(QUESTS.q22)}})
    if(f.id==='naima'&&main?.id==='q26')choices.push({label:'Decide who holds the release instructions',run:()=>this.chooseTestamentCustody()})
    if(f.id==='naima'){
      if(this.save.quests.q28?.state==='active')choices.push({label:'Plan the wardkeepers’ handover',run:()=>this.chooseTestamentHandover()})
      choices.push({label:'Browse wares',run:()=>this.setPanel('shop')})
      if(this.save.quests.q26?.state==='done')lines=[this.save.flags['testament-custody']==='commons'?'The first correction came from a patient. I left space for it on the public copy.':'The wardkeepers have sent the first correction. If the patients stop receiving those, we have a problem.']
      if(this.save.quests.q28?.state==='done'&&this.save.flags['testament-handover'])lines=[this.save.flags['testament-handover']==='stay'?'The night shift is filled. The escort will be smaller, but no one here has to wait for a miracle to bring a cup of water.':'The volunteers are packing for the convoy. Patients who choose the city beds will not be put on the departure roll. We leave together, or we leave room for someone to say no.']
    }
    if(f.id==='c5-ilan'){
      if(this.save.quests.q30?.state==='active')choices.push({label:'Report: Bread Before Banners',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q30)}})
      if(this.save.quests.q29?.state==='active'){
        const read=this.save.quests.q29.progress[1]>0
        choices.push({label:read?'Report: The Road of the Displaced':'Ask about the convoy ledger',run:()=>{
          if(!read){this.say('c5-ilan',['Read the ration ledger by the soup line before you report to me. I will not have a keeper quoting my figures second-hand.'], [], 'The road of the displaced');return}
          this.mark('talk',f.id,1);this.finish(QUESTS.q29)
        }})
      }
      if(this.save.quests['c5-side-supplies']?.state==='ready')choices.push({label:'Hand over the convoy bronze',run:()=>this.finish(QUESTS['c5-side-supplies'])})
      choices.push({label:'Use the convoy forge',run:()=>this.setPanel('forge')},{label:'Browse the convoy stores',run:()=>this.setPanel('shop')})
      if(this.save.quests['c5-side-supplies']?.state==='done')lines.push('The gate holds and the queue moves. The bread will run out before the gratitude does.')
      if(this.save.quests.q34?.state==='done')lines=[this.save.flags['c5-verdict']==='public'?'The tribunal notice is nailed to a wagon. Nine families read it before breakfast. The Crown will have to answer in front of all of them.':'The council is meeting in the shrine. Names stay with the families who gave them. The reading roll is still open to any witness who wants to add a correction.']
    }
    if(f.id==='c5-sela'){
      if(this.save.quests.q31?.state==='active'&&this.save.quests.q31.progress[1])choices.push({label:'Hear Sela’s testimony',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q31)}})
      if(this.save.quests.q32?.state==='active'&&this.save.quests.q32.progress[1])choices.push({label:'Report: The Commander’s Record',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q32)}})
      if(this.save.quests['c5-side-testimony']?.state==='ready')choices.push({label:'Return the witness account',run:()=>this.finish(QUESTS['c5-side-testimony'])})
      if(this.save.quests['c5-side-testimony']?.state==='active'&&!this.save.quests['c5-side-testimony'].progress[0])choices.push({label:'Ask about Testimony of Sela',run:()=>this.say(f.id,[QUESTS['c5-side-testimony'].begin],[{label:'Accept quest',run:()=>{this.startQuest(QUESTS['c5-side-testimony'])}},{label:'Not now',run:()=>{}}],QUESTS['c5-side-testimony'].title)})
      if(this.save.quests['c5-side-testimony']?.state==='done')lines.push('I will say the date aloud at the tribunal. Not as a grievance. As a record that the wall was a decision.')
      if(this.save.quests.q34?.state==='done')lines=[this.save.flags['c5-verdict']==='public'?'They will read my brother’s name next to the word wall. Good. He was a person before he was a structure.':'The families keep the names. The Crown keeps its paperwork. Let it try to close a hearing that the witnesses can reopen.']
    }
    if(f.id==='c5-edrin'){
      if(this.save.quests.q33?.state==='active')choices.push({label:'Hear Edrin’s account',run:()=>{if(!this.save.flags['c5-marshal-cleared']||!countItem(this.save.bag,'c5-record-of-two-oaths')){this.say('c5-edrin',['The ledger first. I will not speak for a vault I am still locked inside.']);return}this.mark('talk',f.id,1);this.finish(QUESTS.q33)}})
      if(this.save.quests.q34?.state==='active')choices.push({label:'Deliver the verdict',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q34)}})
      if(this.save.quests.q34?.state==='done')lines=[this.save.flags['c5-verdict']==='public'?'I signed in front of the families. The tribunal may dislike the reading. It cannot claim it did not happen.':'I signed into the witnesses’ roll. They hold my name the way they hold their own. That is more than the Crown ever offered them.']
    }
    if(f.id==='c6-halden'){
      if(this.save.quests.q35?.state==='active'&&this.save.quests.q35.progress[1])choices.push({label:'Report: The Memory Road',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q35)}})
      choices.push({label:'Read the memory loom again',run:()=>{this.save.flags['echo:c6-loom']=true;this.say('c6-halden',['The loom is not a door. It is a shelf of doors that the Veil forgot to label. Every one of them leads to somebody who was not asked.']);}})
      if(this.save.quests.q40?.state==='done')lines=[this.save.flags['c6-remembrance']==='names'?'The reading roll is up. Three families have already added corrections in their own hands. The Crown’s auditor is reading it for the fourth time.':'The borrowed memories are home. The reasons stayed with the families. I do not have a column for that, and I have stopped pretending the ledger is complete.']
    }
    if(f.id==='c6-orla'){
      if(this.save.quests.q36?.state==='active'){
        const ready=this.save.quests.q36.progress[0]>0&&this.save.quests.q36.progress[1]>=3
        choices.push({label:ready?'Report: The Copy That Was Asked':'Read the household and quiet the copies',run:()=>{
          if(!ready){this.say('c6-orla',['The household roll first. Then the copies that were not asked to be here. I will not open the door on a half-read house.']);return}
          this.mark('talk',f.id,1);this.finish(QUESTS.q36)}})
      }
      if(this.save.quests.q37?.state==='active')choices.push({label:'Ask who gets to be asked',run:()=>this.chooseMemoryEthic()})
      if(this.save.quests.q36?.state==='done')lines.push('The door stays locked from my side. It is the only locked door in this house that a person chose.')
    }
    if(f.id==='c6-mirae'){
      if(this.save.quests.q37?.state==='active'&&this.save.quests.q37.progress[1])choices.push({label:'Report: What the House Cannot Copy',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q37)}})
      if(this.save.quests.q37?.state==='done')lines=[this.save.flags['c6-memory-ethic']==='ask'?'The copy asked whether it could leave. The house gave it a corridor and called that an answer. At least the question is written down now.':'The record says the copies did not consent. I read it to the boy. He did not understand it, and that is not the same as its being a lie.']
    }
    if(f.id==='c6-bren'){
      if(this.save.quests.q38?.state==='active')choices.push({label:'Report: The Instrument and the Debt',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q38)}})
      if(this.save.quests.q38?.state==='done')lines.push('Seventy-one borrowed. Forty restored. Thirty-one unaccounted. I am going to keep counting until the column has a name.')
    }
    if(f.id==='c6-yesra'){
      if(this.save.quests.q39?.state==='active')choices.push({label:'Hear Yesra out',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q39)}})
      if(this.save.quests.q39?.state==='done')lines.push('I still have the morning where the child lived. It has a date under it now. A dated lie is easier to carry than a kind one.')
    }
    if(f.id==='c6-vesper'){
      if(this.save.quests.q40?.state==='active')choices.push({label:'Give Vesper the record',run:()=>{this.mark('talk',f.id,1);this.finish(QUESTS.q40)}})
      if(this.save.quests.q40?.state==='done')lines=[this.save.flags['c6-remembrance']==='names'?'The reading roll answers to the families first and the Crown second. That is not what the Sovereign would call order. It is what I would call one.':'The returns are private. The reasons are with the families. The Crown will call the account incomplete. I call it returned.']
    }
    if(f.id==='gatekeeper')lines=[this.save.flags['bell-fate']==='names'?'My father was on that list. All this time I thought he’d deserted. I don’t know how to take my helmet off in front of you.':this.entry==='warned'?'Your captain’s letter is on every desk in the city. That doesn’t mean it’s being read.':'It’s quiet on the census today. That usually means someone is working very hard to keep it that way.']
    if(f.id==='mira'&&this.save.quests['side-letter']?.state==='done')lines=[this.save.flags['bell-fate']==='names'?'Iona said Meret’s name to a whole square of people. I heard it all the way out here.':this.save.flags['bell-fate']==='sheltered'?'Iona kept my daughter’s name between us. I’ll say it to the street when I’m ready.':'I’ve put Meret’s letter on the sill. She always knew how to bring a little light in.']
    if(f.id==='iona'&&this.save.quests.q16?.state==='done')lines=[this.save.flags['bell-fate']==='names'?'Yesterday the chapel opened without a birth roll. There was a queue this morning.':'The first family came to the archives today. They asked what the pages could remember. We found out together.']
    const id=personaId(f.id)
    if(id==='tarek'||id==='lyra'||id==='veyra'){
      const canRecruit=id==='veyra'?this.save.quests.q11?.state==='done':this.save.quests.q6?.state==='done'
      if(canRecruit&&!this.save.companions[id])choices.push({label:`Recruit ${COMPANIONS[id].name}`,run:()=>{
        this.recruit(id)
        const q=this.main, response=id==='veyra'?'My commission says to recover the shard. It does not say I have to stop you carrying it. An interpretation, not a promise. Keep me in reserve if your party is full.':id==='lyra'?`I am coming for the people I can hear, ${this.save.name}. And for the one you cannot stop listening for. Neither of us has to do this alone.`:`I will walk beside you, ${this.save.name}. Not ahead of the witnesses. Not this time.`
        if(q?.end===f.id&&this.save.quests[q.id].state==='ready')this.say(id,[response],[{label:`Report: ${q.title}`,run:()=>this.finish(q)}]);else this.say(id,[response])
      }})
    }
    for(const q of QUEST_LIST)if(q.category==='Side'&&q.giver===f.id&&!this.save.quests[q.id]&&(!q.after||this.save.quests[q.after]?.state==='done')&&(q.id!=='side-lyra'||this.save.companions.lyra))choices.push({label:`Ask about ${q.title}`,run:()=>this.say(f.id,[q.begin],[{label:'Accept quest',run:()=>{this.startQuest(q)}},{label:'Not now',run:()=>{}}],q.title)})
    if(f.id==='oren'){
      choices.push({label:'Use the refuge forge',run:()=>this.setPanel('forge')})
      if(this.save.quests['c3-side-testimony']?.state==='done')lines.push('The first ration arrears have been claimed. I did not ask the families to come back here to collect them. The missing children are still missing. The debt was never theirs.')
    }
    if(f.id==='naima'){
      choices.push({label:'Use the ward workshop',run:()=>this.setPanel('forge')})
      if(this.save.quests['c4-side-testimony']?.state==='done')lines.push('I have corrected the zero. The original is with the patient; my name stays on both the error and its correction. No one gets to use the correction as a receipt for forgiveness.')
    }
    if(f.id==='ren')lines=['I’ve kept the window light on. If you walk out with anything down there, I want it to know where the road ends.']
    if(f.id==='forge-city')lines=['Bronze from the archives tempers well. Beats putting your ear to it and asking what it’s for.']
    if(f.id==='corin'||f.id==='ren')choices.push({label:'Browse wares',run:()=>this.setPanel('shop')})
    if(f.id==='mara'||f.id==='forge-city')choices.push({label:'Use the forge',run:()=>this.setPanel('forge')})
    if(f.id==='lyra')choices.push({label:'Rest and recover',run:()=>{this.recover();this.toast('The party is restored','good');void this.persist()}})
    if(f.id==='seris'&&this.save.quests.q4?.state==='active'&&!this.save.quests.q4.progress[0])choices.push({label:'Show Seris the sigil',run:()=>{this.mark('talk','seris',1);this.say('seris',['The waystone east of this camp retains voices from the ritual. Touch it. Tell me what it says, not what you hope it means.'])}})
    if(f.id==='tarek'&&this.save.quests.q10?.state==='done'&&!this.save.flags.decision)choices.push({label:'Decide the shard’s fate',run:()=>this.say('tarek',QUESTS.q10.finish,this.shardChoices())})
    if(f.id==='tarek'&&this.save.quests.q1.state==='active')lines=[QUESTS.q1.begin,`${ROLES[this.save.hero.classId].name} or no, don’t stand in its light. Click the spark to engage, or press Tab then use a skill.`]
    this.say(f.id,lines,choices)
  }
  get mapFeatures(){return this.map.features.filter(f=>this.onRoute(f)&&(f.kind==='exit'||((!f.needs||!!this.save.quests[f.needs]||!!this.save.flags[f.needs])&&!this.harvested.has(f.id)&&!this.save.flags[`taken:${f.id}`])))}
  onRoute(f:Pick<Feature,'entry'|'when'>){return (!f.entry||this.entry===f.entry)&&(!f.when||this.save.flags[f.when.flag]===f.when.is)}
  unlocked(f:Feature){return this.onRoute(f)&&(!f.needs||this.save.quests[f.needs]?.state==='done'||!!this.save.flags[f.needs])}
  focuses():Focus[]{
    const verb={npc:'Talk',exit:'Travel',loot:'Gather',shrine:'Rest & save',inspect:'Examine',rune:'Touch',chest:'Open'}
    return [...this.mapFeatures.map(f=>({label:f.name,action:verb[f.kind],x:f.x,y:f.y,key:f.id,feature:f})),...this.drops.map(d=>({label:d.stack?ITEMS[d.stack.id].name:`${d.gold} gold`,action:'Pick up',x:d.x,y:d.y,key:d.key,drop:d}))]
  }
  nearest(){const a=this.activeActor;return this.focuses().filter(f=>this.ranges(a,f,30)).sort((b,c)=>distance(a,b)-distance(a,c))[0]}
  interact(){if(this.blocked)return;const f=this.nearest();if(f)this.useFocus(f);else this.toast('Move closer to something you can interact with')}
  private useFocus(focus:Focus){
    if(focus.drop){this.pickup(focus.drop);return}
    const f=focus.feature;if(!f)return
    switch(f.kind){
      case 'npc':this.speak(f);return
      case 'exit':
        if(!this.unlocked(f)){this.toast(f.id==='to-pass'?'Finish The Broken Seal to travel onward.':'The way is closed. Follow the main quest.','bad');return}
        if(f.to){this.loadMap(f.to.region,f.to);this.refresh()}return
      case 'shrine':this.recover();this.save.checkpoint={region:this.map.id,x:this.activeActor.x,y:this.activeActor.y};this.render({x:f.x,y:f.y,kind:'burst',color:'#f0e0a0',size:34,sound:'heal'});this.toast('Checkpoint restored · HP and MP replenished','good');void this.persist();return
      case 'loot':case 'chest':{
        if(!f.item)return
        const quantity=f.qty??1
        if(!add(this.save.bag,f.item,quantity)){this.toast('Inventory full','bad');return}
        if(f.kind==='chest'||ITEMS[f.item].type==='Quest')this.save.flags[`taken:${f.id}`]=true;else this.harvested.add(f.id)
        this.mark('collect',f.item,quantity);this.render({x:f.x,y:f.y,kind:'loot',color:'#f2cf91',sound:'loot'});this.toast(`Acquired ${quantity>1?`${quantity} × `:''}${ITEMS[f.item].name}`,'good');void this.persist();return
      }
      case 'rune': {
        if(this.gate||this.save.flags.runes){this.toast('The runes are already lit');return}
        if(f.id!==RUNES[this.runeIndex]){this.runeIndex=0;this.toast('The light fades. Read the inscription for the order.','bad');return}
        this.runeIndex++;this.render({x:f.x,y:f.y,kind:'burst',color:'#c2dfff',size:22,sound:'spell'});this.toast(`${f.name} awakened · ${this.runeIndex}/3`,'good')
        if(this.runeIndex===RUNES.length){this.save.flags.runes=true;this.mark('puzzle','runes',1);void this.persist()}
        return
      }
      case 'inspect':{
        if(f.id==='c6-remembrance'){
          if(this.save.quests.q40?.state!=='active'){this.say('hero',['The reading roll is not open yet. The Sovereign holds the reliquary it belongs to.']);return}
          this.chooseRemembrance();return
        }
        if(f.id==='c5-altar'){if(this.save.quests.q33?.state==='done'){this.chooseVerdict();return}this.say('hero',['The altar is not ready. The ledger is still in the vault, under a soldier who believes the wall is worth more than the people behind it.']);return}
        if(f.id==='c5-convoy-ledger'){
          this.save.flags['echo:c5-convoy-ledger']=true;this.mark('inspect',f.id,1)
          this.say('hero',['Two hundred delivered. Nine missing. One gate. The ledger is written in two hands: a clerk’s and a cook’s. The cook’s figures are the only ones that add up.',{speaker:'c5-ilan',text:'They stopped sending the third column. I keep sending it anyway. A missing person does not become a missing number just because the paper would prefer it.'}],[],'A roll with three columns','/art/expansion/cinematics/chapter-5-opening.png');void this.persist();return
        }
        if(f.id==='c5-record'){
          if(!this.save.quests.q31?.progress[0]){this.say('hero',['Read the gate’s notice board before the record. Find out which side wrote the version of this siege that it wants you to believe.']);return}
          this.save.flags['echo:c5-record']=true;this.mark('inspect',f.id,1)
          this.say('c5-sela',['Crown paper. Covenant ink. And a third hand in the margins, keeping the count of people who ate. The margin is the only honest column on the page.',{speaker:'hero',text:'Your brother is entered here as a wall. Wall, not casualty. Someone wrote him into the structure of the city to make the arithmetic close.'}],[],'The recovered record','/art/expansion/cinematics/chapter-5-ending.png');void this.persist();return
        }
        if(f.id==='c5-seal'){
          if(!this.save.quests.q32?.progress[0]){this.say('hero',['The yard seal is held by the sappers’ cut lines. Break them before you ask it to open.']);return}
          if(this.save.quests.q32?.progress[1]){this.say('hero',['The seal is open. The vault stairs are behind it.']);return}
          this.mark('inspect',f.id,1)
          this.say('hero',['Two oaths, one water. The yard seal answers a witness, not a rank. The stone parts along the old conduit line and leaves the cistern untouched.'],[],'The rune-sealed yard','/art/expansion/cinematics/chapter-5-ending.png');void this.persist();return
        }
        if(f.id==='c6-loom'){
          this.save.flags['echo:c6-loom']=true;this.mark('inspect',f.id,1)
          this.say('hero',['The loom is a shelf of doors the Veil forgot to label. Each thread is a morning somebody lived and a second one they did not. The second one is wound tighter, and the tightest spool is labelled with a household that never existed.',{speaker:'c6-halden',text:'A copy is not a resurrection. It is a claim about a person, made by someone who was not them. Read the claim before you decide whether the house had the right to spin it.'}],[],'The memory loom',CHAPTER_SIX_ART);void this.persist();return
        }
        if(f.id==='c6-household'){
          this.save.flags['echo:c6-household']=true;this.mark('inspect',f.id,1,true,'q37')
          this.say('hero',['The household a copy was offered instead of its own: a father who came home, a child who was born, a table laid for six. The ink is the Veil’s. The handwriting in the margin is a copy’s, correcting the date of its own death.','A note at the foot reads: “Copy asked whether the record could be changed. Referred to household.” There is no household. There is a corridor.'],[],QUESTS.q37.title,CHAPTER_SIX_ART);void this.persist();return
        }
        if(f.id==='c6-false-roll'){
          this.save.flags['echo:c6-false-roll']=true;this.mark('inspect',f.id,1)
          this.say('hero',['The false household roll: every resident is entered twice, once as a person and once as a column the house may draw on. The second column is longer. Somebody has been adding to it since the gate failed.',{speaker:'c6-orla',text:'That is the roll I keep the door for. A name in the first column can refuse. A name in the second cannot, because it is not a person any more. It is stock.'}],[],QUESTS.q36.title,CHAPTER_SIX_ART);void this.persist();return
        }
        if(f.id==='c6-memory-writ'){
          this.mark('inspect',f.id,1)
          this.say('hero',['A writ for the unasked: it authorises the keeping of a memory whose owner never signed. Every line is witnessed by a clerk. The witnesses are all still alive, which the writ treats as an oversight rather than a safeguard.',{speaker:'c6-orla',text:'I keep the door and the pen. If you want the door to mean anything, the pen has to mean something first.'}],[],QUESTS.q36.title,CHAPTER_SIX_ART);void this.persist();return
        }
        if(f.id==='c6-host'){
          this.save.flags['echo:c6-host']=true;this.mark('inspect',f.id,1)
          this.say('hero',['The borrowed host is a borrowed morning, worn until it fits a child. You do not tear it off. You loosen it a little at a time, and you tell the child what is happening, because a copy that understands the seam is a witness, and a copy that does not is a wound with a face.',{speaker:'c6-yesra',text:'Six years I wore one of these. The kindest thing anyone did was describe it to me while they took it off.'}],[],QUESTS.q39.title,CHAPTER_SIX_ART);void this.persist();return
        }
        if(f.id==='c5-side-record'){
          const side=this.save.quests['c5-side-testimony']
          if(!side){this.say('c5-sela',['Not yet. First hear what I have to say about the record. A witness account is not a favour; it is a statement.'], [], 'Testimony of Sela');return}
          if(side.state==='done'){this.say('c5-sela',['You have the account. Read it to whoever needs it, not to whoever paid for it.']);return}
          this.mark('inspect',f.id,1);this.say('c5-sela',[QUESTS['c5-side-testimony'].finish[0]],[],QUESTS['c5-side-testimony'].title,'/art/expansion/cinematics/chapter-5-ending.png');this.finish(QUESTS['c5-side-testimony']);return
        }
        if(f.id==='c3-pay-counter'||f.id==='c4-raking-bench'){this.correctSideRecord(f.id);return}
        if(f.id==='countermand-press'){this.chooseCovenantRecall();return}
        if(f.id==='ward-exits'){
          if(!this.save.quests.q28?.progress[0]){this.say('hero',['Read the voluntary rota first. We are checking whether the assigned night shift can release these doors without a keeper’s key.']);return}
          this.save.flags['echo:ward-exits']=true;this.mark('inspect',f.id,1)
          this.say('lyra',['The hand-return opens from both sides, without a name or a keeper’s seal. The first handle sticks until you clear a splinter. We write that down too.',{speaker:'hero',text:'A release can exist and still be out of reach. The night shift needs an inspection, not another framed promise. Naima gets the defect as well as the successful test.'}],[],'The ordinary doors',TESTAMENT_ART);void this.persist();return
        }
        if(f.id==='admissions-board'){
          this.mark('inspect',f.id,1);this.say('hero',['Admission: injury, fever, cold, nowhere else to go. Name: if offered. The Synod’s replacement board is leaning against the wall, turned inward.','You once delivered these replacement notices. You remember asking for a receipt. You do not remember asking who would be turned away.'],[],'A door outside the register',TESTAMENT_ART);return
        }
        if(f.id==='testament-table'){
          if(this.save.quests.q23?.state==='done'){this.say('lyra',['The seat is still empty. That is not a vacancy. It is an answer.']);return}
          if(!this.save.quests.q23?.progress.slice(0,2).every(Boolean)){this.say('hero',['Read both research letters before accepting anyone’s account of this seat. The correction is as important as the first page.']);return}
          this.mark('inspect',f.id,1);this.finish(QUESTS.q23);return
        }
        if(f.id==='annex-contract'){
          this.mark('inspect',f.id,1);this.save.flags['echo:annex-contract']=true
          this.say('hero',['The Crown supplies “unclaimed identities.” The Synod supplies “continuing care.” The same columns continue beneath both signatures. Your old delivery number is in the margin.',{speaker:'lyra',text:'The test must send the feed to the ward circuit, not a living subject or the ground. The return must let any hand release it, not only a keeper. Turn the two selectors below the grating.'}],[],'Two seals · One command',TESTAMENT_ART);void this.persist();return
        }
        if(f.id==='source-selector'||f.id==='return-selector'){this.turnTestamentDial(f.id);return}
        if(f.id==='mercy-console'){
          if(this.save.quests.q24?.state==='done'){this.say('hero',['The seat is disconnected. Its release is no longer the Inquisitor’s decision.']);return}
          this.chooseTestamentMethod();return
        }
        if(f.id==='annex-release'){
          if(this.save.quests.q25?.state==='done'){this.say('hero',['The release stays within reach of the beds. There is nothing to lock again.']);return}
          if(!this.save.flags['inquisitor-cleared']){this.say('hero',['Serev’s staff still controls the inner circuit. Break that claim before opening the patients’ release.']);return}
          this.mark('inspect',f.id,1);this.finish(QUESTS.q25);return
        }
        if(f.id==='manual-pump'){
          this.save.flags['echo:manual-pump']=true;this.mark('inspect',f.id,1)
          this.say('hero',['A washer, a handle, the weight of your shoulder. The basin fills without listening for your name. Naima can put this work on the wardkeepers’ repair slip.'],[],'Ordinary work',TESTAMENT_ART);void this.persist();return
        }
        if(f.id==='signature-register'){
          this.save.flags['echo:signature-register']=true;this.mark('inspect',f.id,1)
          this.say('hero',['The training register pairs every courier’s mark with a countersignature. Your old commission has Veyra’s name beside it. There is a second line: “If recovery is refused, see termination authority.”'],[],'A second signature','/art/chapters/covenant.webp');void this.persist();return
        }
        if(f.id==='kill-order'){
          if(this.save.quests.q18?.state==='done'){this.say('hero',['The completion space remains empty. The order is in your hands now.']);return}
          if(!this.save.quests.q18?.progress[0]){this.say('hero',['The counterseal is unfamiliar. Read the signature register in the west classroom before breaking it.']);return}
          this.chooseCovenantOrder();return
        }
        if(f.id==='witness-latch'){
          if(!this.save.quests.q20){this.say('hero',['The latch asks for a witness’s account. Bring the calendar and the threshold evidence back to Oren before entering the shrine.']);return}
          if(this.save.flags['witness-gate']){this.toast('The witness’s account has opened the oath');return}
          this.save.flags['witness-gate']=true
          this.toast('The oath is open · Hadrik waits beyond the grating','good');this.render({x:f.x,y:f.y,kind:'burst',color:'#d6c9a4',size:30,sound:'chime'});void this.persist();return
        }
        if(f.id==='unbinding-brazier'){
          if(this.save.quests.q20?.state==='done'){this.say('hero',['You have the message. Nothing left in the brazier can order you to stay.']);return}
          if(!this.save.flags['executioner-cleared']){this.say('hero',['Hadrik’s blade holds the final seal. The brazier will not open while his commission stands.']);return}
          this.mark('inspect',f.id,1);this.finish(QUESTS.q20);return
        }
        if(f.id==='inscription'){this.say(f.id,['Ember first remembers what the water takes; only then may the thorn be laid.','Three marks glow on the map: Ember in the west, Tide to the north, Thorn to the south.']);return}
        if(f.id==='horizon'){this.say('Kingdom Overlook',['Twice the eclipse has crossed the capital. There is only one sun.','Below the arch, a woman holds her cloak against the wind. She watches the road, not the city.'],[],'Chapter II · The Bell Below','/art/vesperhold.webp');return}
        const echo=ECHO_BY_ID[f.id]
        if(echo){
          if(!this.save.flags[`echo:${f.id}`]){this.save.flags[`echo:${f.id}`]=true;this.toast(`Memory recorded · ${echo.title}`,'good')}
          this.mark('inspect',f.id,1);this.say(echo.title,[echo.text],[],echo.excerpt,echo.art);void this.persist();return
        }
        if(f.id==='west-wheel'||f.id==='east-wheel'){
          if(this.gate||this.save.flags[f.id]){this.toast(this.gate?'The bridge is open':'This wheel is set. Find the other one.');return}
          this.save.flags[f.id]=true;this.mark('inspect',f.id,1)
          this.save.flags['water-gates']=Boolean(this.save.flags['west-wheel']&&this.save.flags['east-wheel'])
          this.render({x:f.x,y:f.y,kind:'burst',color:'#a9e3da',size:28,sound:'chime'})
          this.toast(this.gate?'Both wheels are set · The central grating is open':'One wheel turns · Find the other wheel','good');void this.persist();return
        }
        if(f.id==='census-stone'){
          this.mark('inspect',f.id,1)
          this.say(f.id,['Households: 7,214. Residents: 19,903. Certified by the Office of Continuance. Several rows have been scraped deep enough to hold rain; the subtraction has been initialled in fresh ink.','A surviving line reads “Caldus: paid.” Beneath it, a rule: names accepted toward the stability of the Veil cannot be reclaimed. You have delivered letters to this office.']);return
        }
        if(f.id==='bell-altar'&&this.save.quests.q15?.state!=='ready'){
          this.say(f.id,[this.save.quests.q15?.state==='done'?'Nothing in the bronze asks you to stay. Your mark is quieter. Not healed. Somewhere, the other strand still answers.':'There is an empty slot in the altar. You can hear something walking between the columns.']);return
        }
        if(f.id==='sealing-press'&&this.save.quests.q13?.state!=='ready'){
          this.say(f.id,[this.save.quests.q13?.state==='done'?'A narrow strip of ink runs towards Seris’s hand.':'When the Husk moves, something printed inside it moves a moment later.']);return
        }
        if(f.id==='veilstone'&&!this.save.quests.q4?.progress[0]){this.say(f.id,['The stone is cold. Seris may know how to wake it.']);return}
        this.mark('inspect',f.id,1)
        const ending=QUEST_LIST.find(q=>q.end===f.id&&this.save.quests[q.id]?.state==='ready')
        if(ending){this.finish(ending);return}
        this.say(f.id,[f.id==='veilstone'?'“Little Lantern. Take my hand.” The voice comes from the stone. You reach before remembering there was no hand left to hold. Seris has turned away.':f.id==='oath-door'?'The latch is shaped to hold three moving lights. Look for the runes, and mind the guardians.':'The old stone is warm to the touch.']);return
      }
    }
  }
  private recover(){for(const a of [this.save.hero,...Object.values(this.save.companions)])if(a){const d=statsOf(this.save,a);a.hp=d.maxHp;a.mp=d.maxMp}for(const a of this.party){a.effects={};a.state='idle';a.inv=this.time+1200}}
  respawn(){this.recover();const p=this.save.checkpoint??{region:'village',...VILLAGE_START};this.panel=null;this.save.controlled='hero';this.loadMap(p.region,p);this.toast('The shrine answers. Your journey continues.','good');void this.persist()}
  guidance(): { quest:Quest; text:string; map:RegionId; points:Point[] }|null {
    const q=this.tracked;if(!q)return null
    const state=this.save.quests[q.id], index=q.objectives.findIndex((o,i)=>state.progress[i]<o.count), ob=q.objectives[index]
    let region:RegionId=ob?.map??'village',points:Point[]=[]
    let text=ob?`${ob.label}${ob.count>1&&ob.event!=='move'?` · ${state.progress[index]}/${ob.count}`:''}`:'Return to report your findings'
    if(!ob){for(const m of Object.values(MAPS)){const f=m.features.find(f=>f.id===q.end);if(f){region=m.id;points=[f];text=f.kind==='inspect'?`Examine ${f.name}`:`Return to ${f.name}`;break}}}
    else {
      const m=MAPS[region]
      if(ob.event==='kill')points=m.id===this.map.id?this.enemies.filter(a=>a.foe===ob.target&&a.hp>0):m.spawns.filter(s=>s.id===ob.target&&(!s.entry||s.entry===this.entry))
      if(ob.event==='collect')points=[...m.features.filter(f=>this.onRoute(f)&&f.item===ob.target&&!this.save.flags[`taken:${f.id}`]&&(!this.harvested.has(f.id)||m.id!==this.map.id)),...(this.save.drops[region]??[]).filter(d=>d.stack?.id===ob.target)]
      if(ob.event==='talk'||ob.event==='inspect'||ob.event==='recruit')points=m.features.filter(f=>f.id===ob.target)
      if(ob.event==='puzzle')points=m.features.filter(f=>f.kind==='rune')
      if(ob.event==='move')points=m.features.filter(f=>f.id==='tarek')
      if(ob.event==='visit')points=m.features.filter(f=>f.kind==='shrine').slice(0,1)
    }
    if(q.id==='q13'&&region==='archive'&&this.map.id==='archive'&&this.gate&&ob?.event==='kill'&&this.activeActor.y>23*16){points=[{x:29.5*16,y:22.1*16}];text='Cross the open grating to reach the Archive Husk'}
    if(q.id==='q24'&&ob?.event==='puzzle'&&this.map.id==='annex'){
      points=this.map.features.filter(f=>f.id==='source-selector'||f.id==='return-selector')
      const source=RELAY_SOURCES.indexOf(String(this.save.flags['relay-source']) as typeof RELAY_SOURCES[number]),ret=RELAY_RETURNS.indexOf(String(this.save.flags['relay-return']) as typeof RELAY_RETURNS[number])
      text=`Feed: ${SOURCE_LABELS[Math.max(0,source)]} · Return: ${RETURN_LABELS[Math.max(0,ret)]}. Set Ward circuit / Any hand.`
    }
    if(q.id==='c3-side-testimony'&&ob?.event==='puzzle')points=this.map.id==='covenant'?this.map.features.filter(f=>f.id==='c3-pay-counter'):[]
    if(q.id==='c4-side-testimony'&&ob?.event==='puzzle')points=this.map.id==='annex'?this.map.features.filter(f=>f.id==='c4-raking-bench'):[]
    if(q.id==='q27'&&ob?.event==='puzzle')points=this.map.id==='training'?this.map.features.filter(f=>f.id==='countermand-press'):[]
    if(q.id==='q20'&&this.map.id==='witness'&&!this.gate){points=this.map.features.filter(f=>f.id==='witness-latch');text='Open the oath latch with Oren’s account'}
    if(region!==this.map.id){
      const search:[RegionId,Feature|undefined][]=[[this.map.id,undefined]],seen=new Set<RegionId>([this.map.id]);let first:Feature|undefined
      while(search.length){const [r,from]=search.shift()!;if(r===region){first=from;break}for(const f of MAPS[r].features)if(f.to&&!seen.has(f.to.region)&&this.unlocked(f)){seen.add(f.to.region);search.push([f.to.region,from??f])}}
      points=first?[first]:[];if(first)text+=` · via ${first.name}`
    }
    return {quest:q,text,map:region,points}
  }
}
