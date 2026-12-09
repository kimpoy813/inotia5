import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { ROLES, COMPANIONS } from '../data/classes'
import { personFor } from '../data/chronicle'
import { countItem } from '../game/inventory'
import type { ActorKey, Game } from '../game/model'
import { statsOf, xpRequired } from '../game/progression'
import { assignShortcut, defaultShortcuts, loadShortcuts, shortcutCharacter, storeShortcuts, type ShortcutLayout, type SkillSlot } from '../game/shortcuts'
import { STATUS_ART } from '../game/statusArt'
import type { Settings, StatusId } from '../game/types'
import { Button, Meter, PixelIcon, SpriteArt } from './ui'
import { suppressActivationClick } from './pointerClick'

export function useTouchControls(preference:Settings['controls']){
  const [coarse,setCoarse]=useState(()=>window.matchMedia('(pointer: coarse)').matches)
  useEffect(()=>{const media=window.matchMedia('(pointer: coarse)'),changed=()=>setCoarse(media.matches);media.addEventListener('change',changed);return ()=>media.removeEventListener('change',changed)},[])
  return preference==='Always'||preference==='Auto'&&coarse
}

/** One pointer owns one control. Pointer-down activates once, even when it is a
 * non-primary touch; the subsequent compatibility click must not activate again.
 */
export function TouchButton({sim,label,title,act,unavailable=false,selected,className='',style,children}:{sim:Game;label:string;title?:string;act:()=>void;unavailable?:boolean;selected?:boolean;className?:string;style?:CSSProperties;children?:ReactNode}){
  const ref=useRef<HTMLButtonElement>(null),pointer=useRef<number|null>(null),lastPointer=useRef(0),[pressed,setPressed]=useState(false)
  const stop=()=>{const id=pointer.current;pointer.current=null;setPressed(false);if(id!==null&&ref.current?.hasPointerCapture(id))ref.current.releasePointerCapture(id)}
  useEffect(()=>{stop()},[sim.inputEpoch,sim.blocked,sim.save.controlled])
  useEffect(()=>{window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);return ()=>{window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop)}},[])
  const release=(e:PointerEvent<HTMLButtonElement>)=>{if(pointer.current===e.pointerId)stop()}
  return <button ref={ref} type="button" className={`${className} ${pressed?'is-pressed':''}`} style={style} aria-label={label} aria-pressed={selected} title={title??label} aria-disabled={unavailable||sim.blocked}
    onPointerDown={e=>{if(e.button!==0||pointer.current!==null)return;e.preventDefault();e.stopPropagation();lastPointer.current=performance.now();if(unavailable||sim.blocked)return;suppressActivationClick(e.currentTarget.ownerDocument,e.pointerId);pointer.current=e.pointerId;setPressed(true);e.currentTarget.setPointerCapture(e.pointerId);act()}}
    onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
    onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.stopPropagation();lastPointer.current=0;if(e.repeat)e.preventDefault()}}}
    onClick={e=>{e.stopPropagation();if(e.detail!==0||performance.now()-lastPointer.current<500)return;if(!unavailable&&!sim.blocked)act()}}>{children}</button>
}

export function ClassicJoystick({sim}:{sim:Game}){
  const ref=useRef<HTMLButtonElement>(null),pointer=useRef<number|null>(null),epoch=useRef(sim.inputEpoch),[thumb,setThumb]=useState({x:0,y:0})
  const reset=()=>{const id=pointer.current;pointer.current=null;setThumb({x:0,y:0});sim.setStick(0,0);if(id!==null&&ref.current?.hasPointerCapture(id))ref.current.releasePointerCapture(id)}
  useEffect(()=>{reset()},[sim.inputEpoch,sim.blocked,sim.save.controlled])
  useEffect(()=>{window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);return ()=>{window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);sim.setStick(0,0)}},[sim])
  const steer=(e:PointerEvent<HTMLButtonElement>)=>{
    if(pointer.current!==e.pointerId)return
    if(sim.blocked||epoch.current!==sim.inputEpoch){reset();return}
    const box=e.currentTarget.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2,distance=Math.hypot(x,y),limit=box.width*.30
    if(distance<box.width*.08){setThumb({x:0,y:0});sim.setStick(0,0);return}
    // Eight stable directions. Thumb position remains smooth, speed is authoritative in the simulation.
    const angle=Math.round(Math.atan2(y,x)/(Math.PI/4))*Math.PI/4,ratio=Math.min(1,limit/distance)
    setThumb({x:x*ratio,y:y*ratio});sim.setStick(Math.cos(angle),Math.sin(angle))
  }
  const release=(e:PointerEvent<HTMLButtonElement>)=>{if(pointer.current===e.pointerId)reset()}
  return <div className="joystick-wrap"><button ref={ref} type="button" className="joystick classic-joystick" aria-label="Movement joystick" aria-describedby="joystick-help" onPointerDown={e=>{
    if(e.button!==0||pointer.current!==null||sim.blocked)return;e.preventDefault();e.stopPropagation();pointer.current=e.pointerId;epoch.current=sim.inputEpoch;e.currentTarget.setPointerCapture(e.pointerId);steer(e)
  }} onPointerMove={steer} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    <span style={{transform:`translate(${thumb.x}px, ${thumb.y}px)`}}/>
  </button><span id="joystick-help" className="sr-only">Drag from the center to move in eight directions. Release to stop. Keyboard movement is also available.</span></div>
}

export function ClassicParty({sim}:{sim:Game}){
  const {save}=sim
  return <section className="classic-party" aria-label="Active party">
    {sim.party.map(a=>{const c=a.character!,key=a.key as ActorKey,hero=key==='hero',name=hero?save.name:COMPANIONS[key].name,level=hero?save.level:save.companions[key]!.level,stats=statsOf(save,c),art=personFor(key)?.art,selected=save.controlled===key
      return <TouchButton sim={sim} className={`classic-member ${selected?'selected':''}`} label={`Control ${name}`} selected={selected} key={key} unavailable={c.hp<=0} act={()=>sim.control(key)}>
        <span className="classic-portrait">{art?<img src={art} alt=""/>:<SpriteArt look={c} face person={hero?undefined:key}/>}<small>{level}</small></span>
        <span className="classic-vitals"><b>{name}</b><Meter value={c.hp} max={stats.maxHp} skin="hp" label={`${name} HP`} show={false}/><Meter value={c.mp} max={stats.maxMp} skin="mp" label={`${name} MP`} show={false}/>{hero&&<Meter value={save.xp} max={xpRequired(save.level)} skin="xp" label="XP" show={false}/>}</span>
      </TouchButton>
    })}
    <div className="classic-status" aria-label="Active effects">{(Object.keys(sim.activeActor.effects) as StatusId[]).filter(id=>sim.activeActor.effects[id]!.end>sim.time).map(id=><span key={id} title={STATUS_ART[id].name}><PixelIcon id={STATUS_ART[id].glyph} statusId={id} size={18}/><span className="sr-only">{STATUS_ART[id].name}</span></span>)}</div>
  </section>
}

export function ClassicActions({sim}:{sim:Game}){
  const key=shortcutCharacter(sim.save),[layout,setLayout]=useState<ShortcutLayout>(()=>loadShortcuts(key))
  useEffect(()=>{setLayout(loadShortcuts(key))},[key,sim.panel])
  const a=sim.activeActor,role=ROLES[sim.actor.classId],focus=sim.contextualFocus,action=focus?.action??'Attack',label=focus?`${action} ${focus.label}`:'Basic attack'
  const changePage=()=>{const next={...layout,page:(1-layout.page) as 0|1};setLayout(next);if(!storeShortcuts(key,next))sim.toast('Shortcuts work for this session; device storage is unavailable.','bad')}
  return <div className="classic-action-zone" aria-label="Combat controls">
    <div className="classic-utilities"><TouchButton sim={sim} label="Select target" act={()=>sim.targetNext()} className="classic-utility classic-target"/>
      <TouchButton sim={sim} label="Dodge" act={()=>sim.dodge()} unavailable={a.recovery>sim.time||!!a.effects.stun||!!a.effects.root} className="classic-utility classic-dodge">{a.recovery>sim.time&&<small>{Math.ceil((a.recovery-sim.time)/1000)}</small>}</TouchButton>
      <TouchButton sim={sim} label="Switch quick slots" title={`Quick slots page ${layout.page+1} of 2`} act={changePage} className="classic-utility classic-page"><small>{layout.page+1}/2</small></TouchButton></div>
    <div className="classic-arc" role="group" aria-label={`Quick slots page ${layout.page+1}`}>
      {layout.pages[layout.page].map((index,i)=>{const skill=role.skills[index],rank=sim.rank(a,skill),seconds=Math.max(0,((a.skills[skill.id]??0)-sim.time)/1000),disabled=!rank||seconds>0||sim.actor.mp<skill.cost||!!a.effects.stun||!!a.effects.silence||!!a.roll
        return <TouchButton sim={sim} key={`${i}-${skill.id}`} label={`Use ${skill.name}`} title={`${skill.name} · ${rank?`Rank ${rank} · ${skill.cost} MP`:`Learn at level ${skill.level}`}`} act={()=>sim.useSkill(index)} unavailable={disabled} className={`classic-slot classic-slot-${i} ${!rank?'locked':''} ${disabled?'unavailable':''}`} style={{'--skill-color':skill.color,'--cooldown':`${100*seconds/skill.cd}%`} as CSSProperties}>
          {rank>0&&<PixelIcon id={skill.icon} skillId={skill.id} size={28}/>}<span className="rank-marks" aria-hidden="true">{[1,2,3].map(n=><i key={n} className={rank>=n?'earned':''}/>)}</span>
          {seconds>0&&<><span className="cooldown-mask"/><small className="cooldown-num">{seconds>=1?Math.ceil(seconds):seconds.toFixed(1)}</small></>}{!rank&&<small className="classic-unlock">{skill.level}</small>}
        </TouchButton>
      })}
      {(['mp','hp'] as const).map((id,i)=>{const count=countItem(sim.save.bag,id),seconds=Math.max(0,(a.nextPotion-sim.time)/1000);return <TouchButton sim={sim} key={id} label={`${id==='hp'?'Health':'Mana'} tonic (${count})`} act={()=>sim.potion(id)} unavailable={!count||seconds>0} className={`classic-slot classic-slot-${i+4} classic-tonic`}><PixelIcon id="bottle" itemId={id} size={28}/><small className="classic-count">{count}</small>{seconds>0&&<small className="cooldown-num">{Math.ceil(seconds)}</small>}</TouchButton>})}
    </div>
    <TouchButton sim={sim} label={label} act={()=>sim.contextAction()} className={`classic-primary ${focus?'is-interact':''} ${sim.auto?'engaged':''}`}>
      <PixelIcon id={focus?'hand':ROLES[sim.actor.classId].icon} size={34}/><span>{action}</span>
    </TouchButton>
    {focus&&<span className="classic-focus-label">{focus.label}</span>}
  </div>
}

export function ShortcutEditor({sim}:{sim:Game}){
  const [member,setMember]=useState<ActorKey>(sim.save.controlled)
  return <section className="shortcut-editor"><p>Four skills on each page. Both tonics always remain within reach. Reassigning a skill preserves access to all six abilities across the two pages.</p><nav className="record-tabs" aria-label="Configure member">{sim.party.map(a=><button key={a.key} aria-pressed={member===a.key} onClick={()=>setMember(a.key as ActorKey)}>{a.key==='hero'?sim.save.name:COMPANIONS[a.key as keyof typeof COMPANIONS].name}</button>)}</nav><MemberShortcuts key={member} sim={sim} member={member}/></section>
}
function MemberShortcuts({sim,member}:{sim:Game;member:ActorKey}){
  const key=shortcutCharacter({...sim.save,controlled:member}),[layout,setLayout]=useState(()=>loadShortcuts(key)),[error,setError]=useState(false)
  const character=member==='hero'?sim.save.hero:sim.save.companions[member]!,role=ROLES[character.classId]
  const change=(next:ShortcutLayout)=>{setLayout(next);setError(!storeShortcuts(key,next))}
  return <><div className="shortcut-pages">{([0,1] as const).map(page=><fieldset key={page}><legend>Page {page+1}</legend>{layout.pages[page].map((index,position)=><label key={position}><span>Slot {position+1}</span><PixelIcon id={role.skills[index].icon} skillId={role.skills[index].id} size={24}/><select value={index} aria-label={`Page ${page+1} slot ${position+1}`} onChange={e=>change(assignShortcut(layout,page,position,Number(e.target.value) as SkillSlot))}>{role.skills.map((skill,i)=><option key={skill.id} value={i}>{skill.name}</option>)}</select></label>)}<p className="mini">Slots 5–6: Mana tonic · Health tonic</p></fieldset>)}</div><Button onClick={()=>change(defaultShortcuts())}>Restore default shortcuts</Button>{error&&<p role="alert">Assignments work for this session but could not be saved on this device.</p>}<p className="muted mini">Stored on this device per save slot, hero class and party member. Saves and save exports remain unchanged.</p></>
}

export function ClassicMenus({sim}:{sim:Game}){
  return <nav className="world-tools" aria-label="Journey menus">{([{id:'inventory',name:'Inventory',icon:'bag'},{id:'character',name:'Character',icon:'shield'},{id:'skills',name:'Skillbook',icon:'wand'},{id:'journal',name:'Journal',icon:'scroll'},{id:'party',name:'Party',icon:'hand'}] as const).map(p=><TouchButton key={p.id} sim={sim} className="hud-panel" label={p.name} act={()=>sim.toggle(p.id)}><PixelIcon id={p.icon} tone="#d3a878" size={23}/>{p.id==='skills'&&sim.save.skillPoints>0&&<span className="point-dot"/>}{p.id==='character'&&sim.save.points>0&&<span className="point-dot"/>}</TouchButton>)}</nav>
}
