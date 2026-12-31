// Drive ordinary Free Roam controls at 30 Hz. Only the analogue stick, camera gesture and
// held flap input are synthetic. The browser taps every action button.
() => {
  const g=window.__twe, $=id=>document.getElementById(id);
  const round=x=>Math.round(x*100)/100;
  const clamp=x=>Math.max(-1,Math.min(1,x));
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const pos=a=>a?.pos.toArray().map(round);
  function details(a) {
    if (!a) return null;
    const p=a.pos.clone().project(g.camera);
    return {state:a.state,tree:a.site?.tree,position:pos(a),
      gap:round(a.pos.distanceTo(g.animal.pos)),scale:round(a.model.root.scale.x),onScene:a.model.root.parent===g.scene && a.model.root.visible,
      screen:[(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2].map(Math.round),inFront:p.z>-1 && p.z<1};
  }
  function valid() {
    if (!g.started || g.lost || g.paused || g.photo || g.nanFixes || g.autopilot?.on ||
        !g.save.settings.assist || g.mode!=='free' || g.blackout)
      throw Error('Unexpected mode, interruption, position correction or disabled landing assistance');
    for (const a of [g.animal,g.growth?.actor,g.neighbours?.adult,g.neighbours?.young])
      if (a && !Number.isFinite(a.pos.lengthSq())) throw Error('Invalid actor position');
  }
  function status() {
    valid();
    g.camera.updateMatrixWorld();
    g.hud.update(.25);
    const x=g.growth, s=x?.state, n=g.neighbours, w=g.rec().wild;
    return {time:round(g.t), species:g.animal.species.id, mode:g.mode, player:details(g.animal),
      stage:s?.stage??null, phase:x?.phase, child:details(x?.actor), meal:x?.meal?.kind, uses:x?.meal?.uses,
      reserve:s?.reserve,leading:x?.leading,patch:s?.patch, visits:s?.visits, trips:s?.trips, kin:s?.kin,
      descendant:details(x?.descendant?.a), chosen:s?.chosen, practice:s?.practice, tree:x?.home?.tree,
      cue:x?.actor?.socialCue?.style, call:$('bCall').getAttribute('aria-label'), land:$('bLand').textContent,
      weather:g.eco.weather.phase, objective:$('obj').hidden?'':$('objText').textContent,
      toast:$('toast').classList.contains('on')?$('toast').textContent:'',
      neighbours:n?{names:n.names,phase:n.phase,alert:n.alert,adult:details(n.adult),young:details(n.young),
        meal:n.node?.kind,helped:w?.neighbours?.helped,meals:w?.neighbours?.meals}:null};
  }
  function advance(count) {
    for(let i=0;i<count;i++) {valid();g.advance(1/30);}
    return status();
  }
  // Pan as with the read() camera gesture, centring the adjacent canopy
  // above the player's shoulders. Only the camera input buffer is written.
  function look() {
    const n=g.neighbours, r=g.rig;
    if (!n?.adult || !n?.young) return status();
    const q=n.adult.pos.clone().lerp(n.young.pos,.5);
    q.y+=g.animal.state==='hang'?-.2:.28;
    const p=r.look, yaw=Math.atan2(p.x-q.x,p.z-q.z), tilt=Math.atan2(p.y-q.y,distance(p,q));
    // If bark forces a close-up, continue panning to the other side.
    const pan=(offset,up,count)=>{
      const angle=yaw-r.chase-r.yawOff+offset;
      g.input.I.lookX=-Math.atan2(Math.sin(angle),Math.cos(angle))/.0065;
      g.input.I.lookY=(tilt+up-r.pitch)/.005;
      return advance(count);
    };
    let seen=pan(.08,.18,10);
    if (r.perchView?.pull>.25) seen=pan(-.14,.02,22);
    if (r.perchView?.pull>.25) seen=pan(.15,-.15,22);
    return seen;
  }
  function draw() {
    valid();g.frame();
    return status();
  }
  // Steer to within reach of an actual landing. Stop the pilot and let
  // Playwright tap Land / Hang. No forced capture, food or relocation.
  function fly(stage) {
    const a=g.animal, x=g.growth, stick=g.input.stick;
    const trail=[];
    let control;
    try {
      for(let i=0;i<60*30;i++) {
        valid();
        const n=stage==='lesson'?x.meal:x.home?.point;
        if (a.state!=='fly' || stage!==x.state.stage || !n) break;
        const d=distance(a.pos,n), ground=n.kind==='lawn';
        if (i%30===0) trail.push([round(g.t),round(d),round(a.pos.y),x.actor.state]);
        if (ground && d<33) {
          const p=a.groundSite();
          if (p && distance(p,n)<n.r-.4) {control='bAlt';break;}
        }
        const tree=stage==='lesson'?n.tree:x.home?.tree;
        if (!ground && tree!=null && g.target?.tree===tree) {control='bLand';break;}
        const delta=Math.atan2(a.pos.x-n.x,a.pos.z-n.z)-a.yaw;
        const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
        const h=g.env.floor(n.x,n.z)+(ground?7:12);
        stick.id=991;
        stick.x=clamp(-turn*1.5+a.roll*.60);
        stick.y=clamp((h-a.pos.y)*.13-a.vy*.12);
        g.input.held.primary=a.pos.y<h+2 || a.speed<4;
        g.advance(1/30);
      }
    } finally {
      stick.id=null;stick.x=stick.y=0;g.input.held.primary=false;
    }
    return {...status(),control,trail};
  }
  // Keep samples at all phase and motor transitions, plus every second.
  // The young must travel through the world under its own controller.
  function wait(event, seconds) {
    const trail=[];
    let prev='', hit=false, last, maximumStep=0;
    let kinLast, kinStep=0, kinAirSteps=0;
    for(let i=0;i<=seconds*30;i++) {
      valid();
      const x=g.growth, s=x?.state, child=x?.actor, n=g.neighbours;
      const neighbour=event==='alert'||event==='neighbourMeal';
      const actor=neighbour?n?.adult:child;
      const stage=neighbour?n?.phase:s?.stage, phase=neighbour?n?.alert:x?.phase;
      const gap=actor?.pos.distanceTo(g.animal.pos);
      if (actor) {
        if (last) maximumStep=Math.max(maximumStep,last.distanceTo(actor.pos));
        (last ||= actor.pos.clone()).copy(actor.pos);
      }
      const grandchild=x?.descendant?.a;
      if (grandchild) {
        if (grandchild.state==='fly') kinAirSteps++;
        if (kinLast) kinStep=Math.max(kinStep,kinLast.distanceTo(grandchild.pos));
        (kinLast ||= grandchild.pos.clone()).copy(grandchild.pos);
      }
      const key=[stage,phase,actor?.state,grandchild?.state].join(':');
      if (i%30===0 || key!==prev)
        trail.push({t:round(g.t),stage,phase,state:actor?.state,gap:actor?round(gap):null,position:pos(actor),
          tree:actor?.site?.tree,player:g.animal.state,uses:x?.meal?.uses,
          grandchild:grandchild?.state,kinPosition:pos(grandchild)});
      prev=key;
      switch (event) {
        case 'discovery':hit=x?.leading && x.phase==='feed' && s.reserve===s.chosen;break;
        case 'alert':hit=!!n?.alert;break;
        case 'neighbourMeal':hit=g.rec().wild?.neighbours?.meals>0;break;
        case 'share':hit=s?.stage==='lesson' && x.canOffer() && x.companionReady();break;
        case 'kin':hit=s?.kin && s.trips>=2 && !!grandchild;break;
        case 'kinPerched':
          hit=grandchild?.state===g.animal.state && child?.state===g.animal.state &&
            !!grandchild.site && !!child.site && ['perch','hang'].includes(g.animal.state);
          break;
        case 'nearby':hit=s?.stage==='wild' && i>=16*30 && gap<50;break;
        default:hit=stage===event;
      }
      if (hit || i===seconds*30) break;
      g.advance(1/30);
    }
    return {...status(),event,hit:!!hit,maximumStep:round(maximumStep),trail,
      kinAirSeconds:round(kinAirSteps/30),kinMaximumStep:round(kinStep)};
  }
  window.growingPilot={status,wait,advance,draw,fly,look};
}
