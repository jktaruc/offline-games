// Four damped panels per wing. The phalanges are fixed boundaries, so
// each scalar is a transverse displacement, in metres, between two ribs.
// This is a reduced spring model. It makes no prediction of flight forces.
const {sin,cos,min,max,ceil}=Math;
export function membrane() {
  const offset=new Float32Array(8), velocity=new Float32Array(8);
  const acceleration=new Float32Array(8);
  return function advance(out,dt,time,speed,wind,state) {
    const span=1-state[4];
    if (!span) {
      offset.fill(0);
      velocity.fill(0);
      out.fill(0,0,8);
      return;
    }
    const q=min(2.5,(speed/7)**2);
    const power=state[2], phase=state[3], flare=max(0,state[11]);
    const gust=min(1,wind*.18);
    // The elastic load rises with airspeed. Substep the fastest outer
    // panel and use semi-implicit integration, including at 15 Hz.
    const steps=max(1,ceil(dt*180)), h=dt/steps;
    for(let n=1;n<=steps;n++) {
      const t=time-dt+n*h;
      const beat=phase+(t-time)*17.6;
      for(let j=0;j<8;j++){
        const k=j%4, side=j<4 ? -1 : 1;
        const stiffness=880+295*k+390*q;
        const pull=.39*q+.61*power*(-cos(beat-.23*k))+.44*flare+.22*side*state[1];
        const flutter=gust*(.15*sin(t*29+side+k)+.09*sin(t*43-1.2*k));
        const force=(pull+flutter)*span*(13.6-1.27*k);
        const adjacent=(k>0 ? offset[j-1] : 0)+(k<3 ? offset[j+1] : 0);
        acceleration[j]=force+132*(adjacent-2*offset[j])-stiffness*offset[j]-(32+3*k)*velocity[j];
      }
      for(let j=0;j<8;j++){
        velocity[j]+=acceleration[j]*h;
        offset[j]=min(.018,max(-.014,offset[j]+h*velocity[j]));
      }
    }
    out.set(offset);
  };
}
