// Extend the Growing Up controls with two player-flown legs. The original
// learner and parent trade roles here. Never set an animal pose or a save.
() => {
  const g=window.__twe, base=window.growingPilot;
  const round=n=>Math.round(n*100)/100;
  const clamp=n=>Math.max(-1,Math.min(1,n));
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const get=id=>document.getElementById(id);
  function status(source=base.status()) {
    const s=g.growth.state;
    // Preserve the growth harness's real actor samples but label them
    // by who is flying this leg, not by their original role.
    const {child:companion,...data}=source;
    const tag=get('routeGuide');
    return {...data,companion,pilot:s?.pilot||null,flown:!!s?.flown,
      routeTaken:s?.routeTaken,playerSize:g.animal.sizeK??1,
      tag:tag && !tag.hidden ? tag.textContent : '',
      heading:get('objHead').textContent,identity:get('spName').textContent,
      sameFood:!!g.food && g.food===g.growth.meal,feeding:g.animal.feedT>0,
      grip:g.animal.site?.id,otherGrip:g.growth.actor?.site?.id};
  }
  function pilot(leg, capture=false) {
    const x=g.growth, a=g.animal, stick=g.input.stick;
    const trail=[];
    let control,largestStep=0;
    const prev=a.pos.clone();
    try {
      for(let i=0;i<60*30;i++) {
        const goal=leg==='out'?x.meal:x.home?.point;
        if(a.state!=='fly' || x.state.pilot!==leg || !goal) break;
        const lawn=goal.kind==='lawn', dist=distance(a.pos,goal);
        const gap=a.pos.distanceTo(x.actor.pos);
        if(i%30===0) {
          const s=status();
          if(s.playerSize>=1 || g.animal!==a)throw Error('Lost control of youngster');
          trail.push({time:s.time,state:a.state,d:round(dist),height:round(a.pos.y),gap:round(gap),
            player:s.player.position,companion:s.companion.state,tree:s.companion.tree});
        }
        // Let the browser draw the young flyer's actual journey mid-flight.
        if(capture && gap>35 && dist>29) {control='capture';break;}
        if(lawn && dist<33) {
          const p=a.groundSite();
          if(p && distance(p,goal)<goal.r-.4) {control='bAlt';break;}
        }
        const tree=leg==='out'?goal.tree:x.home?.tree;
        if(!lawn && tree!=null && g.target?.tree===tree) {control='bLand';break;}
        const delta=Math.atan2(a.pos.x-goal.x,a.pos.z-goal.z)-a.yaw;
        const h=g.env.floor(goal.x,goal.z)+(lawn?7:12);
        stick.id=991;
        stick.x=clamp(-1.5*Math.atan2(Math.sin(delta),Math.cos(delta))+.60*a.roll);
        stick.y=clamp((h-a.pos.y)*.13-.12*a.vy);
        g.input.held.primary=a.pos.y<h+2 || a.speed<4;
        g.advance(1/30);
        largestStep=Math.max(largestStep,prev.distanceTo(a.pos));
        prev.copy(a.pos);
      }
    } finally {
      stick.id=null;stick.x=stick.y=0;g.input.held.primary=false;
    }
    return {...status(),control,trail,largestStep:round(largestStep)};
  }
  function wait(event,seconds=45) {
    const trail=[];
    let hit=false,prev;
    for(let i=0;i<=seconds*30;i++) {
      const x=g.growth,a=g.animal,s=x.state;
      const key=[a.state,s.stage,s.pilot,x.actor?.state].join('/');
      if(key!==prev || i%30===0) {
        const data=status();
        trail.push({time:data.time,state:key,food:data.sameFood,uses:data.uses,
          gap:data.companion?.gap,feeding:data.feeding,tree:data.player.tree});
      }
      prev=key;
      switch(event) {
        case 'meal': hit=g.food && g.food===x.meal && !a.feedT;break;
        case 'home': hit=x.atHome(a);break;
        case 'handback': hit=s.flown && !s.pilot && s.stage==='proved';break;
        default: hit=s.pilot===event;
      }
      if(hit || i===seconds*30)break;
      g.advance(1/30);
    }
    return {...status(),event,hit:!!hit,trail};
  }
  window.legacyPilot={status,pilot,wait,advance:n=>status(base.advance(n)),draw:()=>status(base.draw()),
    teach:stage=>status(base.fly(stage)),lesson:event=>status(base.wait(event,120))};
}
