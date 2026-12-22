import type Phaser from 'phaser'
import {Mystery} from './mystery'
import {Trail, type Reading} from './trail'
import {el} from './input'
import {distance,pt,route} from './navigation'
import type {Player} from './player'
import type {Bantay} from './companion'

const words={faint:'Faint scent',stronger:'Getting stronger',fading:'Fading',close:'Right here!'}
export class Investigation{
  story=new Mystery()
  private trail=new Trail()
  private asked=false
  private slipper:Phaser.GameObjects.Image
  private kitten:Phaser.GameObjects.Image
  private particles:Phaser.GameObjects.Image[]
  private last=''
  constructor(scene:Phaser.Scene,hero:Player,dog:Bantay){
    this.slipper=scene.add.image(134,280,'slipper').setDepth(2).setScale(.68)
    scene.add.image(866,161,'basket').setDepth(1)
    this.kitten=scene.add.image(866,153,'kitten').setDepth(194)
    this.particles=Array.from({length:5},()=>scene.add.image(0,0,'paw').setDepth(390))
    el('task').onclick=()=>{
      el('task').blur()
      const q=this.story
      if(q.tracking)q.step='track'
      const dest=q.destination
      if(distance(hero.pos,dest)<69)el('talk').click()
      else hero.path=route(hero.pos,pt(dest.x+32,dest.y+23))
    }
    el('five').onclick=()=>{document.querySelector('dialog')!.close();dog.command('five',hero.pos)}
  }
  ask(){
    if(!el('sniff').hidden)this.asked=true
  }
  read(t:number,hero:Player,dog:Bantay){
    const q=this.story
    if(!q.tracking)return
    if(q.step==='reference'){
      // A save may reopen mid-sniff, with no active animation to finish.
      if(dog.mood==='search'&&(dog.pose!=='sniff'||dog.elapsed<.95))return
      q.step='choose'
      if(dog.mood==='search')dog.finishSearch()
    }
    const reading=this.trail.read(q,hero.pos,t,this.asked)
    this.asked=false
    return reading
  }
  update(t:number,hero:Player,dog:Bantay,reading?:Reading){
    const q=this.story
    const task=el('task')
    const nearby=distance(hero.pos,q.destination)<69
    const label=q.tracking?'Guide me':(nearby?'':hero.pos.x>q.destination.x?'← ':'→ ')+q.title
    const journalKey=q.step+q.clues.join()+label
    if(journalKey!==this.last){
      task.textContent=label
      const title=document.createElement('h2')
      title.textContent='The Missing Slipper'
      const entries=q.tracking?q.notes:[...q.notes,label]
      el('case').replaceChildren(title,...entries.map(text=>{
        const p=document.createElement('p')
        p.textContent=text
        return p
      }))
      this.last=journalKey
    }
    task.hidden=q.step==='free'||!el<HTMLInputElement>('hints').checked
    el('five').hidden=q.step!=='free'
    el('sniff').hidden=!reading||dog.mood!=='trail'
    this.slipper.setVisible(q.step!=='free').setPosition(q.step==='return'?864:120,q.step==='return'?178:290)
    this.kitten.setVisible(q.step==='return'||q.step==='free')
    this.signal(t,dog,dog.mood==='trail'?reading:undefined)
  }
  private signal(t:number,dog:Bantay,reading?:Reading){
    const cue=el('cue')
    cue.hidden=!reading
    if(!reading){
      for(const p of this.particles)p.visible=false
      return
    }
    const {lead,strength,trend}=reading
    const direction=trend==='close'?(lead==='food'?-1:1):reading.direction
    const smoke=lead==='food'
    const text=(smoke?'Smoke':'Flowers')+' · '+words[trend]
    if(cue.textContent!==text){
      cue.textContent=text
      cue.dataset.lead=lead
    }
    // Curl drifting smoke upward. Leave alternating paw marks on the ground.
    const count=trend==='fading'?2:Math.min(5,3+Math.floor(strength*4))
    this.particles.forEach((img,j)=>{
      img.visible=j<count
      if(!img.visible)return
      const age=(t*.72+j/count)%1
      const travel=smoke?age:Math.floor(age*count)/count
      const x=dog.pos.x+direction*(22+travel*34)+(smoke?Math.sin(age*9)*4:0)
      const y=dog.pos.y-(smoke?12+age*36:5+(Math.floor(age*count)%2)*6)
      img.setTexture(smoke?'smoke':'paw').setPosition(Math.round(x),Math.round(y)).setScale(.8)
      img.setAlpha((smoke?Math.sin(age*Math.PI):1-travel*.55)*(trend==='fading'?.52:.82+strength*.18))
    })
  }
}
