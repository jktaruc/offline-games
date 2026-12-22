import {test,expect} from 'vitest'
import {Bantay} from '../src/companion'
import {pt,route,open,distance,nearest} from '../src/navigation'
import {Player} from '../src/player'

test('footprints admit routes around both garden obstacles and to porch',()=>{
 for(let x=-489;x<1194;x+=13)for(let y=162;y<=309;y+=13){
   const goal=nearest(x,y)
   const a=pt(37,242),path=route(a,goal)
   let good=true
   for(const b of path){
     const n=Math.ceil(distance(a,b))
     for(let i=0;i<=n;i++){
       const u=i/(n||1)
       good&&=open(a.x+u*(b.x-a.x),a.y+u*(b.y-a.y))
     }
     Object.assign(a,b)
   }
   expect(good&&distance(a,goal)<.01).toBe(true)
 }
})
test('recall cancels fetch and never jumps across a blocked tile',()=>{
 const dog=new Bantay(),p=pt(78,239)
 dog.command('play',p)
 dog.command('call',p)
 let safe=true
 for(let j=0;j<300;j++){
   const old=dog.pos
   dog.update(1/60,p,false,p)
   safe&&=distance(old,dog.pos)<2&&open(dog.pos.x,dog.pos.y)
 }
 expect(safe).toBe(true)
 expect(distance(dog.pos,p)).toBeLessThan(40)
 expect(dog.ball).toBeUndefined()
})
test('nearby attention, shared memory and eventual sleep without loss',()=>{
 const dog=new Bantay(),p=pt(321,227)
 dog.command('pet',p)
 const poses=new Set()
 for(let i=0;i<2100;i++){
   dog.update(1/60,p,false,p)
   poses.add(dog.pose)
 }
 expect([...poses]).toEqual(expect.arrayContaining(['pet','sit','sleep','stretch']))
 expect(dog.bond.size).toBe(1)
})
test('stop foot cycle on collision',()=>{
 const p=new Player()
 p.pos.y=240
 for(let i=0;i<86;i++)p.update(1/60,pt(-1,0))
 const phase=p.phase
 p.update(1/60,pt(-1,0))
 expect(p.phase).toBe(phase)
})
import {Mystery} from '../src/mystery'
import {sniff} from '../src/scent'
test('fresh food grows stronger toward the cart and overlaps the other scent',()=>{
 const here=pt(112,245)
 expect(sniff(here,'food').strength).toBeLessThan(sniff(pt(-160,215),'food').strength)
 expect(sniff(here,'familiar').direction).toBe(1)
 expect(sniff(here,'food').direction).toBe(-1)
})
test.each([2,3])('both leads needed, including when starting at neighbour %i',first=>{
 const q=new Mystery()
 q.step='choose'
 q.select(first===2?'food':'familiar')
 q.investigate(first);q.investigate(first)
 expect(q.step).toBe('track')
 expect(q.clues).toHaveLength(1)
 q.investigate(5-first)
 expect(q.step).toBe('deduce')
 expect(q.target).toBe(3)
})
import {decode} from '../src/save'
test('migrate old journals and reject broken saves',()=>{
 const old={version:1,player:pt(200,281),dog:pt(164,270),story:new Mystery(),memories:['Pet']}
 expect(decode(JSON.stringify(old))?.locations).toEqual([])
 expect(decode('{bad')).toBeNull()
 expect(decode(JSON.stringify({...old,player:pt(202,245)}))).toBeNull()
 expect(decode(JSON.stringify({...old,version:3}))).toBeNull()
})

import {Trail} from '../src/trail'
test('sampling the fork keeps both leads open until the player walks',()=>{
  const q=new Mystery(),trail=new Trail()
  q.step='choose'
  const p=pt(154,270)
  expect(trail.read(q,p,0,false).lead).toBe('food')
  expect(trail.read(q,p,1,true).lead).toBe('familiar')
  expect(q.step).toBe('choose')
  expect(trail.read(q,pt(200,270),2,false).direction).toBe(1)
  expect(q.step).toBe('track')
  expect(trail.read(q,pt(254,270),3,false).trend).toBe('stronger')
  expect(trail.read(q,pt(195,270),4,false).trend).toBe('fading')
  expect(trail.read(q,pt(125,270),5,false).lead).toBe('food')
  expect(trail.read(q,pt(-185,270),6,false).trend).toBe('close')
  q.investigate(2)
  expect(trail.read(q,pt(-210,270),7,false).lead).toBe('familiar')
})
test('a saved choice at the fork resumes on foot',()=>{
  const q=new Mystery()
  q.step='choose'
  const s=decode(JSON.stringify({version:2,player:pt(130,270),dog:pt(104,266),story:q,memories:[],locations:[]}))
  expect(s?.story.step).toBe('choose')
})
test('on losing the scent he checks back, then points to it again when still',()=>{
  const d=new Bantay(),p=pt(395,228)
  const reading={lead:'food',direction:-1,strength:.25,trend:'fading',check:false} as const
  d.update(1/60,p,false,p,reading)
  expect(d.facing).toBe(3)
  for(let i=0;i<80;i++) d.update(1/60,p,false,p,reading)
  expect(d.facing).toBe(1)
})
