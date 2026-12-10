import { chapterComplete } from '../data/aftermath'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, BookOpen, Check, ChevronRight, Compass, Feather, Sparkles } from 'lucide-react'
import { CHAPTERS, CHAPTER_PLAN, ECHOES, PEOPLE, isEchoFound, isPersonMet, narrativeRecord } from '../data/chronicle'
import { EDITION_LABEL, EDITION_NOTICE } from '../data/continuity'
import { assetRef } from '../game/assetRegistry'
import { loadArtImage } from '../game/assetImages'
import { BESTIARY, ENEMIES, type EnemyId } from '../data/enemies'
import { ITEMS } from '../data/items'
import { MAPS } from '../data/maps'
import type { Save } from '../game/types'
import { enemyAtlas } from '../game/pixels'
import { Button } from './ui'

export function ChronicleMenu({save,onNew,onChapterTwo,onContinue,onRead}:{save?:Save;onNew:()=>void;onChapterTwo:()=>void;onContinue:()=>void;onRead:()=>void}) {
  return <><div className="chronicle-edition"><span className="eyebrow">{EDITION_LABEL}</span><p>{EDITION_NOTICE}</p></div><div className="chapters-grid">{CHAPTERS.map(c=>{
    const complete=!!save&&chapterComplete(save,c.id),started=c.id===1?!!save:c.id===2?!!save?.quests.q11||save?.quests.q10?.state==='done':c.id===3?!!save?.quests.q17||save?.quests.q16?.state==='done':!!save?.quests.q22||save?.quests.q21?.state==='done'
    const state=complete?'Complete':started?'In progress':c.id===1?'Available':c.id===3?'After Chapter II':c.id===4?'After Chapter III':'New chapter'
    return <article className="chapter-detail-card" key={c.id} style={{'--chapter-image':`url(${c.art})`} as CSSProperties}>
      <div className="chapter-card-art"><span className="chapter-numeral">{c.numeral}</span></div>
      <div className="chapter-card-body"><div className="eyebrow"><span>Chapter {c.numeral}</span><span>{complete?<Check size={13}/>:!started&&c.id===2?<Sparkles size={12}/>:null}{state}</span></div><h3>{c.name}</h3><small><Compass size={13}/> {c.place}</small><p>{c.detail}</p>{c.id===3&&<small className="chapter-access">Continue through Vesperhold’s northern road after Chapter II. No separate quick start.</small>}{c.id===4&&<small className="chapter-access">Follow the pilgrim road from the Covenant’s eastern court after Chapter III. No separate quick start.</small>}{c.id===2&&<Button className="chapter-resume" onClick={onChapterTwo}>Start in Chapter II <ArrowRight size={15}/></Button>}</div>
    </article>
  })}</div><div className="chronicle-controls"><Button variant="quiet" onClick={onRead}><BookOpen size={16}/> Read the Prologue</Button><Button variant="primary" onClick={save?onContinue:onNew}>{save?'Continue Journey':'Start Chapter I'} <ArrowRight size={16}/></Button></div><section className="chapter-roadmap" aria-label="Planned chapters"><h3>Beyond the sanctuary</h3><p>Chapter V is playable through the annex’s service road once the I–IV records, the recall and the testament custody are settled. Chapter VI is playable beyond the detention vault once its verdict is written. Chapter VII and the full-campaign endings are planned, not playable.</p><ol>{CHAPTER_PLAN.map(c=><li key={c.id}><span>{c.numeral}</span><div><b>{c.name}</b><small>{c.premise}</small></div><em>Planned</em></li>)}</ol></section></>
}

export const recordTabs=['Quests','Threads','People','Memories','Bestiary'] as const
export type RecordTab=typeof recordTabs[number]
function EnemyIcon({id}:{id:EnemyId}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const c=ref.current?.getContext('2d');if(!c)return
    const {a,w,h}=enemyAtlas(id);let active=true
    const draw=(source:CanvasImageSource)=>{
      c.imageSmoothingEnabled=false;c.clearRect(0,0,72,68)
      const scale=Math.min(66/w,64/h,1.33),dw=Math.floor(w*scale),dh=Math.floor(h*scale)
      c.drawImage(source,0,0,w,h,Math.floor((72-dw)/2),64-dh,dw,dh)
    }
    draw(a);void loadArtImage(assetRef('enemy',id)).then(image=>{if(active&&image)draw(image)})
    return ()=>{active=false}
  },[id])
  return <canvas ref={ref} width={72} height={68} aria-hidden="true"/>
}
export function FieldRecord({save,tab}:{save:Save;tab:Exclude<RecordTab,'Quests'|'Threads'>}){
  const entries=tab==='People'?PEOPLE.filter(p=>isPersonMet(save,p.id)):tab==='Memories'?ECHOES.filter(e=>isEchoFound(save,e.id)):BESTIARY.filter(e=>save.flags[`seen:${e.id}`]||e.id==='warden'&&save.flags['boss-cleared']||e.id==='hollow'&&save.flags['hollow-cleared']||e.id==='executioner'&&save.flags['executioner-cleared']||e.id==='inquisitor'&&save.flags['inquisitor-cleared'])
  const count=entries.length,total=tab==='People'?PEOPLE.length:tab==='Memories'?ECHOES.length:BESTIARY.length
  const [selected,setSelected]=useState<string>()
  const active=entries.find(e=>e.id===selected)??entries[0]
  const name=(e:typeof entries[number])=>'name' in e?e.name:'title' in e?e.title:ENEMIES[e.id].name
  return <>
    <div className="record-intro"><span>{tab==='People'?'People you have met on the journey.':tab==='Memories'?'Lost accounts and fragments you have found.':'What you have learned about the creatures of the Veil.'}</span><b>{count} / {total}</b></div>
    {!active?<div className="record-empty"><Feather size={30}/><p>{tab==='People'?'Speak to a named companion or story character.':tab==='Memories'?'Follow the story and examine objects marked with a pale shard of light.':'Encounter a creature to record what you’ve learned about it.'}</p></div>:<div className="record-layout">
      <nav className="journal-list" aria-label={tab}>{entries.map(e=><button key={e.id} aria-pressed={active.id===e.id} onClick={()=>setSelected(e.id)}><b>{name(e)}</b><ChevronRight size={13}/></button>)}</nav>
      <article className="record-entry">
        {'bio' in active?<><div className="record-person" style={{'--person':active.color} as CSSProperties}>{active.art&&<img src={active.art} alt=""/>}<div><span className="eyebrow">{active.title}</span><h3>{active.name}</h3></div></div><p>{active.bio}</p></>: 'excerpt' in active?<><div className="record-landscape" style={{backgroundImage:`linear-gradient(0deg,#15242c,transparent 80%),url(${active.art})`}}/><div className="eyebrow">{MAPS[active.region].name}</div><h3>{active.title}</h3><p className="record-quote">{active.text}</p></>:<><div className="record-monster" style={{'--person':ENEMIES[active.id].color} as CSSProperties}><EnemyIcon id={active.id}/><div><span className="eyebrow">{active.habitat}</span><h3>{ENEMIES[active.id].name}</h3></div></div><p>{active.note}</p><div className="record-tell"><b>Combat tell</b><p>{active.tell}</p></div></>}
      </article>
    </div>}
  </>
}
export function Deeds({save}:{save:Save}){
  const fate=save.flags['bell-fate'],decision=save.flags.decision
  const started=save.flags['chapter-start']==='II'
  if(!fate&&!decision&&!started)return null
  return <div className="deeds"><div className="eyebrow">Your chronicle</div>{started&&<p>Started in Chapter II at Ashen Pass.</p>}{decision&&<p><b>The Oath Shard:</b> {decision==='warned'?'Warned the kingdom':'Kept the shard hidden'}</p>}{fate&&<p><b>The recovered names:</b> {fate==='names'?'Read in public':'Sheltered with the families'} · {ITEMS[fate==='names'?'dawnseal':'cipherheart'].name}</p>}</div>
}

/** A consequence journal, not an omniscient synopsis. Only record choices this save has made. */
export function StoryThreads({save}:{save:Save}){
  const entries=narrativeRecord(save)
  return <section className="story-threads"><header><span className="eyebrow">In your own hand</span><h3>What remains with you</h3><p>Promises, evidence, and the cost of your decisions. New entries appear as you learn the truth.</p></header><ol>{entries.map((entry,i)=><li key={entry.title}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><h4>{entry.title}</h4><p>{entry.text}</p></div></li>)}</ol></section>
}
