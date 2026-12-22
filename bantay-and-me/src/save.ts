import {open,type Point} from './navigation'
import {steps,type Mystery} from './mystery'
import type {Bantay} from './companion'
import type {Player} from './player'
import {el} from './input'

const slot='ronin.scent-preview.adventure',backup=slot+'.backup',prefs='ronin.scent-preview.settings'
interface Save{
  version:2
  player:Point
  dog:Point
  story:Pick<Mystery,'step'|'clues'|'lead'>
  memories:string[]
  locations:string[]
}
const validPoint=(p:Point)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&open(p.x,p.y)
const strings=(s:unknown)=>Array.isArray(s)&&s.every(v=>typeof v==='string')
export function decode(raw:string|null):Save|null{
  if(!raw)return null
  try{
    const s=JSON.parse(raw)
    if(s.version===1){s.locations=[];s.version=2}
    if(s.version!==2||!validPoint(s.player)||!validPoint(s.dog)||!strings(s.locations)||!strings(s.memories))return null
    const {step,lead,clues}=s.story
    const scent=(l:unknown)=>l==='food'||l==='familiar'
    if(!steps.includes(step)||!scent(lead)||!Array.isArray(clues)||!clues.every(scent)||new Set(clues).size!==clues.length)return null
    if((steps.indexOf(step)>=4)!==(clues.length===2))return null
    return s
  }catch{return null}
}
export class Journal {
  places=new Set<string>()
  warn=false
  constructor(private hero:Player,private dog:Bantay,private story:Mystery){
    try{
      const s=decode(localStorage.getItem(slot))??decode(localStorage.getItem(backup))
      if(s){
        hero.pos=s.player;dog.pos=s.dog
        this.places=new Set(s.locations)
        s.memories.forEach(m=>dog.bond.add(m))
        const {step,clues,lead}=s.story
        Object.assign(story,{step,clues,lead})
      }
    }catch{this.warning()}
    this.settings()
    window.addEventListener('pagehide',this.flush)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.flush()})
    window.setInterval(this.flush,2500)
  }
  warning(){this.warn=true;el('status').textContent='Saving unavailable'}
  flush=()=>{
    try{
      const {step,clues,lead}=this.story
      const next:Save={version:2,player:this.hero.pos,dog:this.dog.pos,story:{step,clues,lead},memories:[...this.dog.bond],locations:[...this.places]}
      const raw=JSON.stringify(next),prev=localStorage.getItem(slot)
      if(prev===raw)return true
      if(prev){
        try{if(JSON.parse(prev).version>2){this.warning();return false}}catch{/* corrupt primary, keep the backup */}
      }
      if(prev&&decode(prev))localStorage.setItem(backup,prev)
      localStorage.setItem(slot,raw)
      return true
    }catch{this.warning();return false}
  }
  settings(){
    const ids=['big','tap','hints','music','ambience','effects']
    const inputs=ids.map(id=>el<HTMLInputElement>(id))
    try{
      const data=JSON.parse(localStorage.getItem(prefs)||'{}')
      for(const b of inputs){
        const value=data?.[b.id]
        if(b.type==='checkbox'&&typeof value==='boolean')b.checked=value
        if(b.type==='range'&&Number.isFinite(value))b.valueAsNumber=value
      }
      document.documentElement.style.setProperty('--size',inputs[0].checked?'1.2':'1')
    }catch{/* keep native defaults */}
    inputs.forEach(b=>b.addEventListener('change',()=>{
      try{
        const data=Object.fromEntries(inputs.map(i=>[i.id,i.type==='checkbox'?i.checked:i.valueAsNumber]))
        localStorage.setItem(prefs,JSON.stringify(data))
      }catch{this.warning()}
    }))
  }
}
