import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, UserRound } from 'lucide-react'
import { EDITION_LABEL, PROTAGONIST } from '../data/continuity'
import { CLASS_ART } from '../data/art'
import { DYES, ROLES, SKINS } from '../data/classes'
import type { ChapterNumber } from '../data/opening'
import { ATTRIBUTES, CLASSES, type ClassId, type Save } from '../game/types'
import { Button, Ornament, PixelIcon, Sigil, SpriteArt, type SpritePreview } from './ui'
export type CreationData={name:string;classId:ClassId;skin:number;dye:number;style:number;slot:number;dyeOverride:number|null}
export function Creation({slots,chapter,draft,motion,back,onRead}:{slots:(Save|null)[];chapter:ChapterNumber;draft?:CreationData;motion:boolean;back:()=>void;onRead:(d:CreationData)=>void}){
  const firstEmpty=slots.findIndex(s=>!s)
  const [classId,setClass]=useState<ClassId>(draft?.classId??'knight'),[name,setName]=useState(draft?.name??''),[skin,setSkin]=useState(draft?.skin??0),[dyeOverride,setDye]=useState<number|null>(draft?.dyeOverride??null),[style,setStyle]=useState(draft?.style??0),[slot,setSlot]=useState(draft?.slot??(firstEmpty>=0?firstEmpty+1:1)),[confirm,setConfirm]=useState(false)
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{window.scrollTo(0,0);heading.current?.focus({preventScroll:true})},[])
  const [preview,setPreview]=useState<SpritePreview>('idle')
  const role=ROLES[classId],art=CLASS_ART[classId],dye=dyeOverride??art.dye,look={classId,dye,skin,style},exists=slots[slot-1]
  const submit=(e:FormEvent)=>{e.preventDefault();if(exists&&!confirm){setConfirm(true);return}onRead({name,classId,dye,skin,style,slot,dyeOverride})}
  return <main className={`creation-screen ${chapter===2?'creation-screen--capital':''}`}>
    <header className="creation-top"><button className="back-button" onClick={back}><ArrowLeft size={16}/> <span>Back to title</span></button><div className="brand"><Sigil size={32}/><div><b>Veilbound</b><span>Chronicles</span></div></div><span className="creation-chapter">Chapter {chapter===2?'II':'I'} <i/> {chapter===2?'The Bell Below':'The Broken Seal'}</span></header>
    <div className="creation-heading"><div className="eyebrow"><span/> {chapter===2?'The road into Vesperhold':'The first oath'} <span/></div><h1 ref={heading} tabIndex={-1}>Create Your Veilbound</h1><p>{chapter===2?'Prepare a level-six hero and read the recap before entering Ashen Pass.':'Choose your discipline. Your past is a courier’s; your next oath is your own.'}</p></div>
    <ol className="journey-steps" aria-label="Journey setup"><li aria-current="step">01 <span>Hero</span></li><li>02 <span>{chapter===1?'Prologue':'Recap'}</span></li><li>03 <span>Journey</span></li></ol>
    <form className="creation-layout" onSubmit={submit}>
      <section className="creation-panel class-picker"><div className="section-title"><span>01</span> Choose a class</div><div className="class-options">{CLASSES.map(id=>{const r=ROLES[id];return <button key={id} type="button" className={`class-option ${id===classId?'selected':''}`} aria-pressed={id===classId} onClick={()=>{setClass(id);setPreview('idle')}} style={{'--class-color':r.color} as CSSProperties}><i className="class-avatar"><img src={CLASS_ART[id].portrait} alt="" width={39} height={39}/></i><span><b>{r.name}</b><small>{r.short}</small></span><span className="selection-dot"/></button>})}</div></section>
      <section className="hero-stage" style={{'--class-color':role.color} as CSSProperties} aria-label={`${role.name} character preview`}>
        <img className="hero-class-art" src={art.portrait} alt="" width={320} height={320}/>
        <div className="hero-stage-top"><Sigil size={20}/><span>{role.epithet}</span></div>
        <figure className="sprite-showcase" aria-label="In-game sprite preview">
          <div className="sprite-stage"><SpriteArt look={look} preview={preview} motion={motion}/><span>In-world</span></div>
          <div className="sprite-poses" role="group" aria-label="Preview animation">{(['idle','walk','attack'] as const).map(p=><button key={p} type="button" aria-pressed={preview===p} onClick={()=>setPreview(p)}>{p[0].toUpperCase()+p.slice(1)}</button>)}</div>
        </figure>
        <div className="stage-description"><Ornament/><h2>{role.name}</h2><p>{role.description}</p><div className="stage-skills">{role.skills.slice(0,chapter===2?4:2).map(s=><span key={s.id} title={s.desc}><PixelIcon id={s.icon} skillId={s.id} tone={s.color} size={18}/> {s.name}</span>)}</div></div>
      </section>
      <section className="creation-panel identity-panel"><div className="section-title"><span>02</span> Define your hero</div>
        <label htmlFor="hero-name">Character name</label><div className="field-with-icon"><UserRound size={17}/><input id="hero-name" value={name} maxLength={20} onChange={e=>setName(e.target.value)} placeholder="Aster" autoComplete="off"/></div>
        <div className="appearance-label">Cloak dye</div><div className="swatches">{DYES.map((color,i)=><button key={color} type="button" style={{'--swatch':color} as CSSProperties} className={dye===i?'selected':''} aria-label={['Crimson','River teal','Wisteria','Ochre','Pine green','Silver'][i]} aria-pressed={dye===i} onClick={()=>setDye(i)}/>)}</div>
        <div className="appearance-label">Complexion</div><div className="swatches swatches--skin">{SKINS.map((color,i)=><button key={color} type="button" style={{'--swatch':color} as CSSProperties} className={skin===i?'selected':''} aria-label={`Complexion ${i+1}`} aria-pressed={skin===i} onClick={()=>setSkin(i)}/>)}</div>
        <div className="appearance-label">Hair style</div><div className="segments">{['Short','Long'].map((s,i)=><button key={s} type="button" className={i===style?'selected':''} aria-pressed={i===style} onClick={()=>setStyle(i)}>{s}</button>)}</div>
        <div className="appearance-label creation-stat-label">Starting attributes</div><div className="creation-stats">{ATTRIBUTES.map(k=><div key={k}><small>{k}</small><b>{role.attrs[k]+(chapter===2?5:0)}</b></div>)}</div>
        <label className="appearance-label" htmlFor="creation-slot">Save slot</label><div className="select-with-icon"><select id="creation-slot" value={slot} onChange={e=>{setSlot(Number(e.target.value));setConfirm(false)}}>{slots.map((s,i)=><option value={i+1} key={i}>{`Slot ${i+1} · ${s?.name??'Empty'}`}</option>)}</select><ChevronDown size={15}/></div>
        {confirm&&<p className="muted warning-text" role="status">{exists?.name} in slot {slot} will be replaced only when you enter the world.</p>}
        <Button variant="primary" type="submit" className="begin-button">{confirm?'Confirm slot & read story':chapter===2?'Read Chapter I Recap':'Begin Prologue'} <ArrowRight size={18}/></Button>
      </section>
    </form>
    <aside className="hero-background"><span className="eyebrow">Your history · {EDITION_LABEL}</span><p>{PROTAGONIST}</p></aside><footer className="creation-footer">{CLASSES.length} classes <i/> One life, not a prophecy</footer>
  </main>
}
