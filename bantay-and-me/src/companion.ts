import {scents} from './scent'
import type { Reading } from './trail'
import {Walker,distance,pt,route,nearest,face,type Point} from './navigation'
export const poses='idle walk run sit down sleep stretch sniff dig bark wag tilt bow jump paw treat drink pet shake look startle'.split(' ')
export type Action='five'|'pet'|'play'|'call'|'sit'
type Mood='trail'|'offer'|'search'|'five'|'greet'|'follow'|'watch'|'rest'|'curious'|'seek'|'bow'|'chase'|'return'|'pet'|'call'|'sit'|'cuddle'|'celebrate'
const interests=[pt(286,197),pt(405,197),pt(477,254),pt(179,198),pt(621,198)]
export class Bantay extends Walker {
  mood:Mood='greet'
  pose='wag'
  elapsed=0
  love=3
  ball?:Point
  origin?:Point
  destination?:Point
  cooldown=5
  target?:Point
  bond=new Set<string>()
  constructor(){super(pt(366,232));this.facing=1}
  private enter(mode:Mood,pose:string){
    this.mood=mode;this.pose=pose;this.elapsed=0;this.path=[];this.target=undefined
  }
  private reaction='sniff'
  private lookAt?:Point
  search(goal:Point,reaction:string,lookAt?:Point){
    this.ball=undefined;this.enter('search','look');this.target=goal;this.reaction=reaction;this.lookAt=lookAt
  }
  finishSearch(){this.enter('watch','look')}
  highFive(){this.ball=undefined;this.enter('five','paw');this.love=2}

  command(action:Action,player:Point){
    this.ball=undefined
    this.cooldown=9
    this.facing=face(this.pos,player)
    if(action==='five'){this.enter('offer','look');return}
    if(action==='play'){
      this.enter('bow','bow')
      const dir=player.x>510?-1:player.x<180?1:this.pos.x<player.x?-1:1
      this.origin={...player}
      this.destination=nearest(player.x+dir*107,player.y<244?271:208)
    }else this.enter(action,action==='sit'?'sit':'tilt')
  }
  private go(goal:Point,dt:number,speed:number){
    if(!this.target||distance(this.target,goal)>5||!this.path.length){
      this.target=goal
      this.path=route(this.pos,goal)
    }
    this.walk(dt,speed)
    this.pose=speed>80?'run':'walk'
  }
  // Only take over ordinary following. Commands, fetch, affection and the
  // actual slipper sniff finish on their own and then return to the trail.
  private pausedFor=0
  private track(reading:Reading,player:Point,dt:number,moving:boolean){
    this.pausedFor=moving?0:this.pausedFor+dt
    if(this.mood!=='trail')this.enter('trail','look')
    const {direction,trend,strength,check}=reading
    const facing=direction<0?1:3
    const d=distance(this.pos,player)
    const fading=trend==='fading'
    const side=fading ? (this.pos.x<player.x?-1:1) : direction
    // A weak smell brings him alongside. When it's clear he trots ahead.
    const stride=fading?29:31+Math.round(27*strength)
    const source=scents[reading.lead].source
    const atClue=trend==='close'
    const ahead=atClue
      ? nearest(source.x+(reading.lead==='food'?-24:16),source.y+23)
      : nearest(player.x+side*stride,player.y+9)
    const gap=distance(this.pos,ahead)
    const pause=check && d<62
    if(!pause && gap>4 && (gap>10||this.path.length)){
      const pace=fading && d<64?52:Math.min(117,76+gap*.78+strength*16)
      this.go(ahead,dt,pace)
      return
    }
    this.path=[]
    this.target=undefined
    // Glance back first, then point the nose back at the trail on a pause.
    const glance=fading&&!check&&this.pausedFor<1.25
    this.facing=glance?face(this.pos,player):facing
    if(atClue)this.facing=reading.lead==='food'?1:3
    if(glance)this.pose='tilt'
    else if(check||trend==='close'||trend==='stronger')this.pose='sniff'
    else this.pose=reading.lead==='food'?'tilt':'look'
  }
  update(dt:number,player:Point,moving:boolean,fly:Point,reading?:Reading){
    this.elapsed+=dt;this.love-=dt;this.cooldown-=dt;this.speed=0
    const t=this.elapsed,d=distance(this.pos,player)
    const toward=face(this.pos,player)
    if(reading && (this.mood==='trail'||this.mood==='watch'||this.mood==='follow'||this.mood==='greet')){
      this.track(reading,player,dt,moving)
      return
    }
    if(this.mood==='trail')this.enter('watch','wag')
    const side=this.pos.x>player.x?1:-1
    let near=nearest(player.x+side*36,player.y+4)
    if(distance(near,player)<28)near=nearest(player.x-side*36,player.y+4)
    switch(this.mood){
      case 'five':
        this.facing=toward
        if(t>2)this.enter('watch','wag')
        return
      case 'search':
        if(this.target&&distance(this.pos,this.target)>2)this.go(this.target,dt,87)
        else if(this.target){this.target=undefined;this.elapsed=0;this.pose=this.reaction;if(this.lookAt)this.facing=face(this.pos,this.lookAt)}
        else if(t>2)this.enter('watch','look')
        return
      case 'bow':{
        if(t<.55)return
        const u=Math.min(1,(t-.55)*2),a=this.origin!,b=this.destination!
        this.ball=pt(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u-32*Math.sin(Math.PI*u))
        if(u===1)this.enter('chase','jump')
        return
      }
      case 'chase':
        if(distance(this.pos,this.ball!)>1)this.go(this.ball!,dt,109)
        else this.enter('return','sniff')
        return
      case 'offer':case 'pet':case 'call':case 'return':case 'seek':{
        if(t<.18)return
        const goal=this.mood==='offer'||this.mood==='pet'||this.mood==='seek'?near:player
        if(distance(this.pos,goal)>(goal===player?33:3)||route(this.pos,goal).length>1){
          this.go(goal,dt,d>48?114:50)
          if(this.ball)this.ball=pt(this.pos.x+(this.facing===1?-19:this.facing===3?19:0),this.pos.y-19)
        }else{
          this.facing=toward
          if(this.mood==='offer'){this.highFive();return}
          if(this.mood==='pet'){this.bond.add('A scratch behind the ears');this.enter('cuddle','pet');this.love=2}
          else{
            if(this.ball){this.bond.add('Our first game of fetch');this.ball=undefined;this.love=2}
            this.enter('celebrate',this.mood==='seek'?'paw':'jump')
          }
        }
        return
      }
      case 'celebrate':case 'cuddle':
        if(t<(this.mood==='cuddle'?1.7:.65)&&d<55)return
        this.enter('watch','wag')
        return
      case 'sit':
        if(t<5&&d<101)return
        this.enter('watch','tilt')
        break
      case 'greet':
        if(t<4&&d<58&&!moving)return
        this.enter('watch','tilt')
        break
      case 'curious':
        if(d>83||moving&&d>56||t>4){this.enter('follow','look');break}
        if(this.target&&distance(this.pos,this.target)>2)this.go(this.target,dt,41)
        else this.pose=t<3?'sniff':'look'
        return
      case 'rest':
        if(d<58&&!moving){
          this.pose=t<4?'sit':t<7?'down':t<15?'sleep':'stretch'
          if(t>16)this.enter('seek','tilt')
          return
        }
        this.enter('watch','look')
        break
    }
    if(d>59||this.mood==='follow'&&d>37){
      if(this.mood!=='follow')this.enter('follow','walk')
      this.go(player,dt,Math.min(116,48+d*.59))
    }else if(this.mood==='follow'){
      this.facing=toward
      this.enter('watch','wag')
    }else if(!moving){
      if(d<22){this.enter('seek','look');return}
      if(t>4&&this.cooldown<0){
        const interest=[fly,...interests].find(item=>distance(item,player)<84&&distance(item,this.pos)>23)
        if(interest){
          this.enter('curious','look')
          this.target=nearest(interest.x,interest.y)
          this.cooldown=32
          return
        }
      }
      if(t>6)this.enter('rest','sit')
      else if(t>2){this.pose=t<3?'tilt':'idle';this.facing=toward}
    }else if(d<30)this.facing=toward
  }
}
