import {el} from './input'
export class Soundscape{
  context?:AudioContext
  constructor(){
    const start=()=>{
      if(!window.AudioContext)return
      this.context??=new AudioContext()
      if(this.context.state==='suspended')void this.context.resume()
    }
    window.addEventListener('pointerdown',start)
    window.addEventListener('keydown',start)
  }
  tone(type:'music'|'ambience'|'effects',hz:number,end:number,duration:number,level:number,delay=0){
    const c=this.context
    if(!c||c.state!=='running'||document.hidden)return
    const vol=el<HTMLInputElement>(type).valueAsNumber*.01*level
    if(vol<=0)return
    const osc=c.createOscillator(),gain=c.createGain(),t=c.currentTime+delay
    osc.connect(gain).connect(c.destination)
    osc.frequency.setValueAtTime(hz,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+duration)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.linearRampToValueAtTime(vol,t+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.start(t);osc.stop(t+duration)
  }
  update(t:number,dt:number,x:number,walking:boolean){
    const beat=(period:number)=>Math.floor(t/period)!==Math.floor((t-dt)/period)
    if(beat(7)){
      this.tone('ambience',1750,3100,.26,.043)
      this.tone('ambience',2200,1590,.21,.035,.22)
    }
    if(x>970&&beat(.8))this.tone('ambience',156,66,.26,.14)
    if(walking&&beat(.23))this.tone('effects',129,83,.088,.06)
    if(beat(.55)&&t%69<35){
      const notes=[392,494,587,0,659,587,494,0,330,392,494,0,440,392,330,0,294,330,392,494,587,0,494,440,392,0,294,0,330,0,0,0]
      const i=Math.floor(t/.55)%notes.length
      if(notes[i])this.tone('music',notes[i],notes[i],1.22,.09)
      if(i%4===0)this.tone('music',notes[i]/2,notes[i]/2,2.25,.075)
    }
  }
}
