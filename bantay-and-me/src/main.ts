import {bindFullscreen} from './fullscreen'
import {Journal} from './save'
import {offline} from './offline'
import {Investigation} from './investigation'
import {interact} from './story'
import {neighbours,locationName,nearestNeighbour} from './neighbours'
import {Soundscape} from './audio'
import Phaser from 'phaser'
import {Bantay,poses} from './companion'
import {Player} from './player'
import {el,Controls} from './input'
import {distance,route,clamp,face,pt,scenery,type Point} from './navigation'
const size=()=>{
  const ratio=innerWidth/innerHeight
  const height=Math.min(480,Math.max(1,Math.min(ratio<1?440:354,704/ratio)))
  return {width:Math.min(704,Math.round(height*ratio)),height:Math.round(height)}
}
const pixel=Math.round
class Lane extends Phaser.Scene {
  soundscape=new Soundscape()
  people:Phaser.GameObjects.Sprite[]=[]
  investigation!:Investigation
  journal!:Journal
  previousStep=''
  hero=new Player()
  dog=new Bantay()
  controls!:Controls
  elapsed=0
  props:Phaser.GameObjects.Image[]=[]
  pup!:Phaser.GameObjects.Sprite
  child!:Phaser.GameObjects.Sprite
  shadow!:Phaser.GameObjects.Image
  shade!:Phaser.GameObjects.Image
  heart!:Phaser.GameObjects.Image
  ball!:Phaser.GameObjects.Image
  fly!:Phaser.GameObjects.Image
  motes:Phaser.GameObjects.Rectangle[]=[]
  preload(){
    for(const name of ['basket','slipper','kitten','smoke','paw','west','east','trike','yard','shadow','love','fly','play',...scenery.map(p=>p.name)])this.load.image(name,'./'+name+'.png')
    this.load.spritesheet('people','./people.png',{frameWidth:48,frameHeight:72})
    for(const name of ['child','bantay'])this.load.spritesheet(name,'./'+name+'.png',{frameWidth:64,frameHeight:64})
  }
  create(){
    this.add.image(0,-64,'yard').setOrigin(0).setDepth(-100)
    this.add.image(-512,-64,'west').setOrigin(0).setDepth(-100)
    this.add.image(704,-64,'east').setOrigin(0).setDepth(-100)
    this.add.image(723,201,'trike').setDepth(0).setOrigin(.5,79/90)
    this.people=neighbours.map(({pos:{x,y}},i)=>{
      this.add.image(x,y-2,'shadow').setDisplaySize(30,12)
      return this.add.sprite(x,y,'people',2*i).setOrigin(.5,68/72).setDepth(y)
    })
    el('talk').onclick=()=>{
      const n=nearestNeighbour(this.hero.pos,this.investigation.story.tracking)
      if(!n)return
      this.hero.path=[]
      this.controls.keys.clear()
      el('talk').blur()
      interact(neighbours.indexOf(n),this.investigation.story,this.dog)
    }
    this.props=scenery.map(({x,y,name})=>{
      const tree=name.startsWith('tree')
      if(!tree)this.add.image(x+4,y-6,'shadow').setDisplaySize(94,25)
      return this.add.image(x,y,name).setOrigin(.5,tree?157/168:66/80).setDepth(y)
    })
    this.pup=this.add.sprite(0,0,'bantay').setOrigin(.5,55/64)
    this.child=this.add.sprite(0,0,'child').setOrigin(.5,55/64)
    this.heart=this.add.image(0,0,'love').setDepth(500)
    this.ball=this.add.image(0,0,'play').setScale(.55).setDepth(490)
    this.fly=this.add.image(0,0,'fly').setDepth(450)
    this.shadow=this.add.image(0,0,'shadow').setDisplaySize(38,13)
    this.shade=this.add.image(0,0,'shadow').setDisplaySize(28,12)
    this.motes=Array.from({length:32},()=>this.add.rectangle(0,0,2,2,0xfff6aa).setDepth(400))
    this.investigation=new Investigation(this,this.hero,this.dog)
    this.journal=new Journal(this.hero,this.dog,this.investigation.story)
    offline(this.journal.flush)
    bindFullscreen()
    this.controls=new Controls(action=>{
      if(action==='sniff'){this.investigation.ask();return}
      this.dog.command(action,this.hero.pos)
      if(action==='call')this.soundscape.tone('effects',690,1080,.36,.15)
      else this.soundscape.tone('effects',1100,1390,.17,.07)
    },()=>this.hero.path=[],this.dog.bond)
    this.game.canvas.addEventListener('click',e=>{
      const cam=this.cameras.main
      const goal=pt(e.clientX*cam.width/innerWidth+cam.scrollX,e.clientY*cam.height/innerHeight+cam.scrollY)
      const n=nearestNeighbour(this.hero.pos,this.investigation.story.tracking)
      if(n&&distance(goal,pt(n.pos.x,n.pos.y-32))<32){el('talk').click();return}
      if(distance(goal,pt(this.dog.pos.x,this.dog.pos.y-17))<24)this.dog.command('pet',this.hero.pos)
      else if(el<HTMLInputElement>('tap').checked)this.hero.path=route(this.hero.pos,goal)
    })
    this.cameras.main.setRoundPixels(true)
    this.scale.on('resize',()=>this.positionCamera(1))
    this.positionCamera(1)
    el('title').hidden=true
  }
  positionCamera(k:number){
    const cam=this.cameras.main
    const {x,y}=this.hero.pos
    const offset=cam.width<270&&this.investigation.story.tracking?0:cam.width<270&&x<210?-5:21
    const cx=clamp(x+offset,-512+cam.width/2,1216-cam.width/2)
    const cy=clamp(181+(y-227)*(cam.height<320?.76:.34),cam.height/2-64,416-cam.height/2)
    cam.setScroll(pixel(Phaser.Math.Linear(cam.scrollX,cx-cam.width/2,k)),pixel(Phaser.Math.Linear(cam.scrollY,cy-cam.height/2,k)))
  }
  update(_time:number,delta:number){
    if(this.controls.dialog.open)return
    const dt=clamp(delta/1000,.001,.05)
    this.elapsed+=dt
    const {dog:d,hero:h,elapsed:t}=this
    this.hero.update(dt,this.controls.axis())
    const n=nearestNeighbour(h.pos,this.investigation.story.tracking)
    const talk=el('talk')
    talk.hidden=!n
    if(n&&talk.textContent!=='Talk · '+n.name)talk.textContent='Talk · '+n.name
    this.people.forEach((sprite,i)=>sprite.setFrame(i*2+Math.floor(t*2+i)%2))
    const place=el('place').lastChild!
    const name=locationName(h.pos.x)
    if(!this.journal.places.has(name)||!el('places').textContent){
      this.journal.places.add(name)
      if(this.journal.places.size>=4)this.dog.bond.add("A long walk around the neighbourhood")
      el('places').textContent='Walks together · '+[...this.journal.places].join(' · ')
    }
    if(place.textContent!==name)place.textContent=name
    this.soundscape.update(t,dt,h.pos.x,h.speed>0)
    const fly=pt(253+37*Math.cos(t*.56),212+33*Math.sin(t*.9))
    this.fly.setPosition(pixel(fly.x),pixel(fly.y-18+4*Math.sin(4*t))).setScale(Math.abs(Math.sin(t*13))>.5?1:.5,1)
    const reading=this.investigation.read(t,h,d)
    d.update(dt,h.pos,h.speed>0,fly,reading)
    this.investigation.update(t,h,d,reading)
    if(this.previousStep!==this.investigation.story.step){this.previousStep=this.investigation.story.step;this.journal.flush()}
    this.people.forEach(sprite=>{
      const behind=[h.pos,d.pos].some(p=>p.y<sprite.y&&sprite.y-p.y<58&&Math.abs(sprite.x-p.x)<30)
      sprite.setAlpha(behind?.28:1)
    })
    const pet=d.mood==='cuddle'&&!h.speed
    if(pet)h.facing=face(h.pos,d.pos)
    this.positionCamera(Math.min(1,dt*8))
    const cam=this.cameras.main
    this.props.forEach((img,j)=>{
      const {x,y}=scenery[j]
      const hidden=[d.pos,h.pos].some(a=>a.y<y&&a.y>y-img.height&&Math.abs(x-a.x)<img.width/2+7)
      img.alpha=Phaser.Math.Linear(img.alpha,hidden?(j>1?.08:.32):1,Math.min(1,dt*16))
    })
    this.motes.forEach((m,i)=>m.setPosition(pixel((i*79+t*8)%704),pixel(55+i*11%246+12*Math.cos(i+t))).setAlpha(.32+.3*Math.sin(t*1.9+i)))
    const heroFrame=pet?64+Math.floor(d.elapsed*8)%8:h.speed?32+Math.floor(h.phase/3)%8:Math.floor(t*4)%8
    this.child.setPosition(pixel(h.pos.x),pixel(h.pos.y)).setDepth(h.pos.y).setFrame(heroFrame+h.facing*8)
    this.shade.setPosition(this.child.x,this.child.y-2)
    const gait=d.pose==='walk'||d.pose==='run'
    const rate=d.pose==='jump'?12:d.pose==='sleep'?2:d.pose==='wag'?9:5
    const frame=gait?Math.floor(d.phase/(d.pose==='run'?3:2))%8:Math.floor(d.elapsed*rate)%8
    this.pup.setPosition(pixel(d.pos.x),pixel(d.pos.y)).setDepth(d.pos.y+.1).setFrame(poses.indexOf(d.pose)*32+d.facing*8+frame)
    this.shadow.setPosition(this.pup.x,this.pup.y-2)
    this.heart.setPosition(this.pup.x,this.pup.y-55+pixel(Math.sin(t*4)*2)).setVisible(d.love>0).setScale(.78)
    this.ball.setVisible(!!d.ball)
    if(d.ball)this.ball.setPosition(pixel(d.ball.x),pixel(d.ball.y))
    const tag=el('name')
    tag.hidden=d.mood==="trail"||d.love>0||Math.abs(d.pos.x-h.pos.x)<24||distance(h.pos,d.pos)<28||d.pose==='sleep'
    tag.style.left=(this.pup.x-cam.scrollX)/cam.width*100+'%'
    tag.style.top=(this.pup.y-cam.scrollY-48)/cam.height*100+'%'
    if(location.search.includes('inspect'))Object.assign(el('game').dataset,{x:h.pos.x,y:h.pos.y,dogX:d.pos.x,dogY:d.pos.y,lead:this.investigation.story.lead,trend:reading?.trend,facing:d.facing,step:this.investigation.story.step,pose:d.pose,mood:d.mood,frame,camX:cam.scrollX,camY:cam.scrollY,alpha:this.props[0].alpha})
  }
}
const game=new Phaser.Game({type:Phaser.CANVAS,parent:'game',...size(),scene:Lane,pixelArt:true,backgroundColor:'#9fe4ec',input:{keyboard:false,touch:false,mouse:false}})
window.addEventListener('resize',()=>{const {width,height}=size();game.scale.resize(width,height)})
