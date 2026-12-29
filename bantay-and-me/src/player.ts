import { Walker, pt, open } from './navigation'
export class Player extends Walker {
  constructor(){super(pt(321,227))}
  update(dt:number,axis:{x:number,y:number}){
    const {x,y}=this.pos
    if(axis.x||axis.y){
      const u=x+dt*axis.x*78,v=y+dt*axis.y*78
      this.path=open(u,v)?[pt(u,v)]:open(u,y)?[pt(u,y)]:open(x,v)?[pt(x,v)]:[]
    }
    this.walk(dt,78)
  }
}
