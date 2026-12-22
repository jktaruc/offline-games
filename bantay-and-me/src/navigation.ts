export type Point = {x:number,y:number}
export const pt = (x:number,y:number)=>({x,y})
export const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y)
export const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
export const scenery = [
  {name:'bench',x:202,y:254,w:88,h:26},
  {name:'bed',x:478,y:246,w:92,h:24},
  {name:'tree0',x:141,y:377,w:110,h:38},
  {name:'tree1',x:543,y:392,w:110,h:38},
]
const blocked = [
  [-512,0,301,195],[385,0,1216,195],[653,178,793,218],[-218,170,-103,201],[89,177,131,216],[524,177,566,216],
  ...scenery.map(({x,y,w,h})=>[x-w/2,y-h,x+w/2,y+4])
]
export const open=(x:number,y:number)=> x>=-489 && x<=1193 && y>=162 && y<=309 &&
  !blocked.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)

// Visibility graph through the walkable corners of inflated footprints.
function visible(a:Point,b:Point){
  for(const [l,t,r,d] of blocked){
    let start=0,end=1
    for(const [s,v,lo,hi] of [[a.x,b.x-a.x,l,r],[a.y,b.y-a.y,t,d]]){
      if(v===0){if(s<lo||s>hi){end=-1;break}}
      else{
        start=Math.max(start,((v>0?lo:hi)-s)/v)
        end=Math.min(end,((v>0?hi:lo)-s)/v)
      }
    }
    if(start<=end)return false
  }
  return true
}
const corners=blocked.flatMap(([l,t,r,b])=>[pt(l-2,t-2),pt(l-2,b+2),pt(r+2,t-2),pt(r+2,b+2)]).filter(p=>open(p.x,p.y))
export function nearest(x:number,y:number):Point{
  const start=pt(clamp(x,-489,1193),clamp(y,162,309))
  if(open(start.x,start.y))return start
  const choices=blocked.flatMap(([l,t,r,b])=>[pt(l-1,start.y),pt(r+1,start.y),pt(start.x,t-1),pt(start.x,b+1)])
  return [...choices,...corners].filter(p=>open(p.x,p.y)).sort((a,b)=>distance(a,start)-distance(b,start))[0]
}
export function route(a:Point,b:Point){
  const goal=nearest(b.x,b.y)
  if(visible(a,goal))return [goal]
  const nodes=[a,goal,...corners], cost=nodes.map(()=>Infinity), from:number[]=[], visited=new Set<number>()
  cost[0]=0
  while(true){
    let i=-1
    for(let j=0;j<nodes.length;j++)
      if(!visited.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j
    if(i<0)return []
    if(i===1)break
    visited.add(i)
    nodes.forEach((v,j)=>{
      const length=cost[i]+distance(nodes[i],v)
      if(length<cost[j]&&visible(nodes[i],v)){cost[j]=length;from[j]=i}
    })
  }
  const path=[]
  for(let j=1;j!==0;j=from[j])path.unshift(nodes[j])
  return path
}
export function face(a:Point,b:Point){
  return Math.abs(a.x-b.x)>Math.abs(a.y-b.y)?b.x>a.x?3:1:b.y>a.y?0:2
}
export class Walker {
  path:Point[]=[]
  facing=0
  phase=0
  speed=0
  constructor(public pos:Point){}
  walk(dt:number,speed:number){
    const goal=this.path[0]
    this.speed=0
    if(!goal)return
    const d=distance(this.pos,goal)
    const step=Math.min(speed*dt,d)
    if(d>0){
      this.facing=face(this.pos,goal)
      this.pos=pt(this.pos.x+(goal.x-this.pos.x)*step/d,this.pos.y+(goal.y-this.pos.y)*step/d)
      this.phase+=step
      this.speed=step/dt
    }
    if(d<=step)this.path.shift()
  }
}
