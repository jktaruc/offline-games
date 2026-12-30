"""Playwright tests for Through Wild Eyes (Free Roam benchmark: cockatoo + flying-fox).

Usage:  python3 tests/through-wild-eyes-v3/test_twe.py --browser chromium|webkit [--chrome /usr/bin/google-chrome] [--base URL]
Serves the repository itself when --base is omitted. Physics checks drive the game's deterministic `step()` (no GPU
dependence). Mobile layouts are *simulated* with device emulation; nothing here runs on a physical phone.
Writes tests/through-wild-eyes-v3/results/<browser>/report.json and screenshots.
"""
import argparse, asyncio, json, os, subprocess, sys, time, traceback
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]; HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser(); ap.add_argument('--browser', default='chromium'); ap.add_argument('--base'); ap.add_argument('--chrome'); A = ap.parse_args()
OUT = HERE / 'results' / A.browser; OUT.mkdir(parents=True, exist_ok=True)
results, errors = [], []
IGNORE = ('GPU stall', 'swiftshader', 'WebGL-', 'GL Driver', 'Automatic fallback', 'deprecated')

def record(name, ok, detail=''):
    results.append({'test': name, 'ok': bool(ok), 'detail': str(detail)[:400]}); print(('PASS ' if ok else 'FAIL ') + name + (' — ' + str(detail)[:300] if detail != '' else ''), flush=True)

async def page(br, **kw):
    ctx = await br.new_context(**kw); pg = await ctx.new_page()
    await pg.add_init_script('window.__TWE_NO_TIPS = true')   # tip cards off, so they never cover what a test taps; one test turns them back on
    pg.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    pg.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type == 'error' and not any(s in m.text for s in IGNORE) else None)
    return ctx, pg

async def boot(pg, base, q):
    t0 = time.time(); await pg.goto(f'{base}/through-wild-eyes-v3/?{q}')
    await pg.wait_for_function('window.TWE && (window.TWE.started === true || window.TWE.failed === true)', timeout=180000)
    return time.time() - t0, await pg.evaluate('window.TWE.started === true')

FREEZE = "window.__twe.renderer.setAnimationLoop(null)"
RENDER = "(()=>{const g=window.__twe;g.W.trees.update(g.camera,1,true);g.W.atmo.follow(g.animal.pos,0.1,1);g.W.render(0.016);g.hud.acc=1;g.hud.update(0.2);g.hud.drawMap()})()"
# fly to the nearest branch and land with the species' own landing
FLY_AND_LAND = r"""(sp)=>{const g=window.__twe; g.setSpecies(sp,{quiet:true}); const a=g.animal, I=g.input, L=[];
  const s=()=>[a.state,+a.speed.toFixed(1),+(a.pos.y-g.env.floor(a.pos.x,a.pos.z)).toFixed(1)];
  L.push(s()); g.onAction('primary-down'); I.held.primary=true; g.step(45); L.push(s()); I.held.primary=false; g.step(45); L.push(s());
  let i=0; while(!g.target && i++<400){ I.held.primary = a.pos.y-g.env.floor(a.pos.x,a.pos.z) < 8; g.step(1);} I.held.primary=false; const d=g.target?+g.target._d.toFixed(1):null;
  g.onAction('land'); let k=0; const app=a.state; while(a.state==='approach'&&k++<900) g.step(1);
  const site=a.site, c=site?(a.contact==='top'?site.top:site.bottom):null;
  return {log:L, approach:app, end:a.state, d, contactErr: c?+a.pos.distanceTo(c).toFixed(3):null, branchR: site?+site.r.toFixed(3):null}}"""

# Phase 4: skills feed back into movement, notes, mastery and dynamic objectives
PROGRESS = r"""(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.setSpecies('cockatoo',{quiet:true});g.setMode('free');const a=g.animal,r=g.rec();
 r.skills={}; g.applyMods(); const r0=a.F.range,f0=a.F.cost.flap; g.addXP('landing',15); g.addXP('flight',6); const r1=a.F.range,f1=a.F.cost.flap;
 g.unlock('sc_beak',true); g.hud.renderProgress(); const notes=document.getElementById('notesBox').textContent;
 r.stats.feeds=25; g.hud.renderProgress(); const mast=document.getElementById('masteryBox').textContent, skills=document.getElementById('skillsBox').textContent;
 g.dyn.cur=null; g.dyn.next=0; g.step(2); const first=g.dyn.cur&&g.dyn.cur.id; g.dyn.skip(); const skipped=g.dyn.cur===null;
 const food=g.dyn.candidates().find(x=>x.id==='food'); g.dyn.cur={...food,age:0}; food.init?.(); const n=food.target(); const fx=r.skills.foraging||0;
 a.placeOnGround(n.x,n.z,0); g.step(2); g.onAction('land'); g.step(120); const fx2=r.skills.foraging||0;
 return {rangeUp:+(r1-r0).toFixed(2), flapDown:+(1-f1/f0).toFixed(3), note:notes.includes('Beak care')&&notes.includes('Field of Mars'), silver:/Feeds[^]*Silver/.test(mast), skillText:skills.includes('Landing precision'), first, skipped, foodDone:g.dyn.cur===null, foragingXP:fx2-fx}})()"""
WINGS = r"""(async()=>{const T=await import('../parramatta-park-v3/js/vendor/three-bundle.min.js'); const {makeCockatoo}=await import('./js/models/cockatoo.js'); const {makeFlyingFox}=await import('./js/models/flyingfox.js');
 const out={cockatoo:0,flyingfox:0}; const c=makeCockatoo(1), b=makeFlyingFox(1), v=new T.Vector3(), w=new T.Vector3();
 for(let i=0;i<40;i++){ c.pose({dt:1/30,time:i/30,rest:false,flapping:true,flare:0,roll:0,pitch:0}); c.root.updateMatrixWorld(true);
   const [L,R]=c.wings; L.wrist.localToWorld(v.set(0.1,0,0)); R.wrist.localToWorld(w.set(0.1,0,0)); out.cockatoo=Math.max(out.cockatoo,Math.abs(v.x+w.x),Math.abs(v.y-w.y),Math.abs(v.z-w.z));
   b.pose({dt:1/30,time:i/30,mode:'fly',flapping:true,spread:1,flip:0,roll:0,pitch:0}); const [BL,BR]=b.wings; for(const k of Object.keys(BL.j)){const p=BL.j[k],q=BR.j[k]; out.flyingfox=Math.max(out.flyingfox,Math.abs(p.x+q.x),Math.abs(p.y-q.y),Math.abs(p.z-q.z));} }
 out.cockatoo=+out.cockatoo.toFixed(5); out.flyingfox=+out.flyingfox.toFixed(5); return out})()"""
# agility rings must be in open air: start courses from every landmark (several are buildings) and fly each ring
RINGS = r"""(()=>{const g=window.__twe,E=g.env;document.getElementById('summary').classList.remove('on');g.setSpecies('cockatoo',{quiet:true});g.setMode('free');g.dyn.next=1e9;const a=g.animal;let tot=0,hit=0;const miss=[];
 for(const l of g.landmarks){a.state='fly';a.site=null;a.pos.set(l.x,E.floor(l.x,l.z)+4,l.z);a.yaw=(l.x*13+l.z*7)%6.28;g.kit.reset();g.kit.rings(4);const RR=g.kit.ringRun;
  for(const r of RR.rings){tot++;a.state='fly';a.site=null;a.pos.copy(r.c).addScaledVector(r.n,-1.5);a.yaw=Math.atan2(-r.n.x,-r.n.z);a.speed=9;a.vy=0;g.step(12);if(r.done)hit++;else miss.push(l.id);}}
 g.kit.reset();return {tot,hit,miss}})()"""
# the drink target is open water everywhere, and a low pass along the river from it counts as a drink
SKIM = r"""(()=>{const g=window.__twe,E=g.env;document.getElementById('summary').classList.remove('on');g.setSpecies('flyingfox',{quiet:true});g.setMode('free');g.dyn.next=1e9;const a=g.animal,r=g.rec();let ok=0;const bad=[];
 const pts=[...g.res.nodes.filter(n=>n.kind==='blossom'||n.kind==='fig'),...g.landmarks];
 for(const n of pts){a.state='fly';a.site=null;a.pos.set(n.x,E.floor(n.x,n.z)+10,n.z);const rp=g.riverPoint();const d0=r.stats.drinks;g._skimT=0;let by=0,bn=-1;
  for(let k=0;k<16;k++){const y=k/16*6.2832;let m=0;for(let d=3;d<=24;d+=3)if(E.overWater(rp.x-Math.sin(y)*d,rp.z-Math.cos(y)*d))m++;else break;if(m>bn){bn=m;by=y;}}
  a.yaw=a.faceYaw=by;a.pos.set(rp.x,E.waterLevel+0.5,rp.z);a.speed=6;a.vy=0;g.step(15);if(r.stats.drinks>d0&&E.overWater(rp.x,rp.z))ok++;else bad.push(n.id||n.kind);}
 return {n:pts.length,ok,bad}})()"""
LIFE_JS = (HERE / 'life_script.js').read_text()
DUCK_JS = (HERE / 'duck_script.js').read_text()
IBIS_JS = (HERE / 'ibis_script.js').read_text()
POSSUM_JS = (HERE / 'possum_script.js').read_text()
DRAGON_JS = (HERE / 'dragon_script.js').read_text()
KOOKA_JS = (HERE / 'kookaburra_script.js').read_text()
MODES_JS = (HERE / 'modes_script.js').read_text()
PH9_JS = (HERE / 'phase9_script.js').read_text()
VISION_JS = (HERE / 'vision_script.js').read_text()
AUTO_JS = (HERE / 'autopilot_script.js').read_text()
# daily course targets and medal times for a handful of dates (the same at every graphics preset since Phase 9)
DAILY_FP_JS = """(() => { const g = window.__twe, P = ['cockatoo','flyingfox','duck','ibis','possum','waterdragon','kookaburra'], r = []; let n = 0;
  for (let i = 0; i < 90 && n < 6; i++) { const k = g.M.dateKey(new Date(2027, 0, 1 + i)), d = g.M.dailyDef(k, P); if (d.kind !== 'course') continue; n++; document.getElementById('summary')?.classList.remove('on'); g.setMode('daily', { def: d }); g.step(2);
    r.push(k + ':' + d.task + ':' + (g.run ? g.run.cps.map(c => c.p ? Math.round(c.p.x) + ',' + Math.round(c.p.z) : '?').join(';') + '|' + d.tiers.join('/') : 'none')); g.setMode('free'); }
  return r.join(' '); })()"""
daily_fp = {}
# Phase 5: utility scores for the AI cockatoos (pure functions, checked directly)
UTIL = r"""(async()=>{const U=await import('./js/utility.js');const b=(o={})=>{const x=U.newBrain(0,1);Object.assign(x.needs,o.needs||{});Object.assign(x.pers,o.pers||{});x.action='rest';return x;};
 const base={threat:null,storm:0,heat:0,sheltered:false,shaded:false,feeding:true,lookout:true,foragersUnwatched:false,picnic:false,dogNear:false,distFlock:10,night:false};
 const fed={needs:{food:0.95,water:0.95,energy:0.95}}, c=(o)=>({...base,...o});
 return {
  storm:U.choose(b(fed),c({storm:0.9})), stormSheltered:U.choose(b(fed),c({storm:0.9,sheltered:true})),
  heat:U.choose(b(fed),c({heat:0.95})), thirsty:U.choose(b({needs:{food:0.95,water:0.1,energy:0.9}}),c({})),
  hungry:U.choose(b({needs:{food:0.1,water:0.9,energy:0.9}}),c({})), hungryNoLookout:U.score(b({needs:{food:0.1}}),c({lookout:false})).forage<U.score(b({needs:{food:0.1}}),c({})).forage,
  boldScraps:U.choose(b({needs:{food:0.1,water:0.9,energy:0.9},pers:{bold:0.95}}),c({picnic:true,feeding:false})),
  timidScrapsDog:U.score(b({needs:{food:0.1},pers:{bold:0.25}}),c({picnic:true,dogNear:true})).scavenge<0.1,
  lookout:U.choose(b(fed),c({foragersUnwatched:true})), regroup:U.choose(b({...fed,pers:{social:0.9}}),c({distFlock:140})), night:U.choose(b({needs:{food:0.4,water:0.6,energy:0.9}}),c({night:true})),
  flightBold:+U.flightDistance(b({pers:{bold:0.9}}),{r:12,kind:'dog'},false).toFixed(1), flightTimid:+U.flightDistance(b({pers:{bold:0.25}}),{r:12,kind:'dog'},false).toFixed(1),
  perchedIgnoresDog:U.flightDistance(b(),{r:26,kind:'dog'},true)===0, perchedMindsCrew:U.flightDistance(b(),{r:20,kind:'crew'},true)>0}})()"""
# Phase 5: the ecosystem in play (storm, closed tree, dog, warning, picnic and ibis, camp, determinism, cost per frame)
ECO = r"""(()=>{const g=window.__twe,E=g.eco,F=g.flock,out={};document.getElementById('summary').classList.remove('on');g.setSpecies('cockatoo',{quiet:true});g.setMode('free');g.clock.set(8,0);g.applyLighting();g.dyn.cur=null;g.dyn.next=1e9;F.mode='wander';F.joinedOnce=false;
 const a=g.animal; out.mode=E.mode; out.noteSrc=!!(g.hud&&true);
 // storm: gusts, rain, dim light, the shelter objective takes over; exposed AI birds go for shelter; the player shelters and it completes
 // wind speed swings with time, so compare the strongest gust over a few seconds before and during the storm (one sample each was flaky)
 const sun0=g.W.atmo.sun.intensity; let ws0=0; for(let i=0;i<40;i++){g.step(3);ws0=Math.max(ws0,g.updateWind());} a.act('takeoff'); g.step(10); E.forced.storm=1; g.step(30);
 let ws1=0; for(let i=0;i<40;i++){g.step(3);ws1=Math.max(ws1,g.updateWind());}
 out.storm={phase:E.weather.phase,rain:E.rain.visible,gustUp:ws1>ws0+3,ws:[+ws0.toFixed(1),+ws1.toFixed(1)],dim:g.W.atmo.sun.intensity<sun0*0.5,obj:g.dyn.cur&&g.dyn.cur.id,hud:g.weatherText};
 for(const b of F.birds){b.brain.rest=0;b.brain.u.action='rest';} g.step(600); out.storm.birds=F.birds.map(b=>(b.brain.u.action==='shelter'||E.sheltered(b))?1:0).reduce((x,y)=>x+y,0)+'/'+F.birds.length;
 const ss=E.shelterSite(a.pos,160,false,'top',0.02); a.placeOnSite(ss); const d0=g.dyn.done; g.step(330); out.storm.sheltered=E.sheltered(a); out.storm.done=g.dyn.done>d0; out.storm.note=g.save.codex.includes('habitat_shelter');
 E.forced.storm=0; g.step(60); delete E.forced.storm; out.storm.after=E.weather.phase; out.storm.flowering=E.log.some(l=>l.flowering==='storm'&&l.started.length>0&&l.finished.length>0);
 // a fenced-off tree refuses a landing and is skipped by branch search
 a.act('takeoff'); g.step(20); const s=g.env.branches.nearest(a.pos,a.yaw,60,'top',0.02); E.closed.add(s.tree); out.closed=[a.act('perchAt',{site:s})===false, g.env.branches.nearest(s.top,0,2,'top',0.005)?.tree!==s.tree]; E.closed.delete(s.tree);
 // an off-lead dog flushes the ground-feeding flock (their own flight distance), and the flock reports it
 const lawn=g.res.nodes.find(n=>n.kind==='lawn'); const toGround=()=>{for(const b of F.birds){b.placeOnGround(lawn.x+Math.random()*3,lawn.z+Math.random()*3,0);b.brain.foraging=true;b.brain.rest=40;b.brain.flush=false;}};
 F.mode='wander'; toGround(); g.step(5); const ev0=F.events.length; E.forced.dogs=true; E.forced.offLead=true; g.step(3); const D=E.humans.dogs[0];
 D.pos.set(lawn.x+30,0,lawn.z); D.dpos.set(lawn.x+12,0,lawn.z); g.step(150); out.dog={n:E.humans.dogs.length,up:F.birds.filter(b=>b.state!=='ground').length+'/'+F.birds.length,event:F.events.slice(ev0).some(e=>e.type==='flush'&&e.kind==='dog')};
 // the player warns the flock in time: screech near them while the dog is still 40 m off
 const ps=g.env.branches.nearest(new a.pos.constructor(lawn.x,g.env.H(lawn.x,lawn.z)+10,lawn.z),0,40,'top',0.02); a.placeOnSite(ps);
 toGround(); D.pos.set(lawn.x+70,0,lawn.z); D.dpos.set(lawn.x+40,0,lawn.z); D.chase=null; D.chaseT=1e9; D.roam={x:lawn.x+40,z:lawn.z}; g.step(2); g.dyn.cur=null; g.dyn.dogT=-1e9; g.dyn.urgAcc=0; g.dyn.update(0.1); out.dog.obj=g.dyn.cur&&g.dyn.cur.id;
 const dd0=g.dyn.done; g.onAction('call'); g.step(40);
 out.dog.warned=F.birds.filter(b=>b.state!=='ground').length+'/'+F.birds.length; out.dog.objDone=g.dyn.done>dd0;
 delete E.forced.dogs; delete E.forced.offLead; D.leaving=true; D.pos.set(9999,0,9999); g.step(5); g.dyn.cur=null;
 // picnic: scraps appear, the flock spots them, ibis gather round the blanket, a bold hungry bird goes for the scraps; the picnic packs up
 g.clock.set(12,0); g.applyLighting(); E.humans.clear(); F.mode='wander'; F.joinedOnce=false; E.forced.picnic=true; E.forced.picnicAt={x:lawn.x+3,z:lawn.z,from:{x:lawn.x+14,z:lawn.z+10}}; g.step(20);
 for(const b of F.birds){const st=g.env.branches.nearest(new a.pos.constructor(lawn.x+3,g.env.H(lawn.x,lawn.z)+10,lawn.z+(Math.random()-0.5)*20),0,60,'top',0.02);if(st)b.placeOnSite(st);b.brain.rest=5;} const P=E.humans.picnic; out.picnic={on:!!P,scraps:g.res.nodes.some(n=>n.kind==='scraps'&&n.uses>0)};
 g.step(1500); out.picnic.seated=P.state; out.picnic.spotted=F.known.has('scraps:picnic'); const ib=g.ibises.birds.filter(b=>b.brain.atPicnic); out.picnic.ibis=ib.length;
 const ring=4+P.people.filter(p=>p.state==='sit').length*0.6; out.picnic.ibisRing=ib.every(b=>{const d=Math.hypot(b.brain.tx-P.x,b.brain.tz-P.z);return d>=ring-0.01-0.6*4&&d<=ring+5.01;}); out.picnic.ibisNear=ib.filter(b=>Math.hypot(b.pos.x-P.x,b.pos.z-P.z)<12).length;
 for(const b of F.birds){b.brain.u.pers.bold=0.95;b.brain.u.needs.food=0.05;b.brain.rest=0;b.brain.u.action='rest';} let scav=0;
 for(let k=0;k<75;k++){g.step(30);scav=Math.max(scav,F.birds.filter(b=>b.state==='ground'&&Math.hypot(b.pos.x-P.x,b.pos.z-P.z)<5).length);}
 out.picnic.birds=F.birds.map(b=>b.brain.u.action+':'+b.state+':'+Math.round(Math.hypot(b.pos.x-P.x,b.pos.z-P.z))); out.picnic.scavenging=scav;
 const sc=g.dyn.candidates().find(x=>x.id==='scraps'); out.picnic.objective=!!sc;
 E.forced.picnic=false; delete E.forced.picnicAt; g.step(60); delete E.forced.picnic; out.picnic.leaving=!E.humans.picnic||E.humans.picnic.state==='leaving';
 // exploring: a bird that reaches a tree near food the flock didn't know about adds it to the flock's memory
 const far=g.res.nodes.find(n=>n.kind==='lawn'&&!F.known.has(n.id)); if(far){const b=F.birds[0];b.placeOnSite(g.env.branches.nearest(new a.pos.constructor(far.x,g.env.H(far.x,far.z)+10,far.z),0,60,'top',0.02));b.brain.exploring=true;const e0=F.events.length;g.step(4);out.discover=F.known.has(far.id)&&F.events.slice(e0).some(e=>e.type==='discover');} else out.discover='none unknown';
 // the camp: a daytime disturbance lifts part of it, which resettles; flowering steers the fly-out; a storm holds most bats in
 const C=g.camp,Cp=a.pos; C.liftCool=0; C.update(0.1,0,Cp,null,{threat:{kind:'dog'}}); out.camp={lifted:C.circling}; for(let i=0;i<70*20;i++)C.update(0.05,0,Cp,null,{}); out.camp.resettled=C.circling===0;
 const c0=C.sites[0].top, fA=[{x:c0.x+700,z:c0.z}], fB=[{x:c0.x,z:c0.z+700}]; for(let i=0;i<60*20;i++)C.update(0.05,1,Cp,null,{food:fA}); const hA=C.heading(); for(let i=0;i<150*20;i++)C.update(0.05,1,Cp,null,{food:fB}); const hB=C.heading();
 out.camp.headings=[hA&&+hA.brg.toFixed(2),hB&&+hB.brg.toFixed(2)]; out.camp.turned=!!(hA&&hB)&&Math.abs(Math.atan2(Math.sin(hA.brg-hB.brg),Math.cos(hA.brg-hB.brg)))>1;
 for(let i=0;i<300*20;i++)C.update(0.05,0,Cp,null,{}); out.camp.dayEmpty=C.active; for(let i=0;i<60*20;i++)C.update(0.05,1,Cp,null,{storm:1}); out.camp.stormOut=C.active; for(let i=0;i<60*20;i++)C.update(0.05,1,Cp,null,{storm:0}); out.camp.clearOut=C.active;
 for(let i=0;i<300*20;i++)C.update(0.05,0,Cp,null,{});
 // the same day plays out the same way; stories stay quiet (no storms) even with changing weather
 out.det=JSON.stringify(E.planFor(9))===JSON.stringify(E.planFor(9))&&JSON.stringify(E.planFor(9))!==JSON.stringify(E.planFor(10));
 g.setMode('story'); E.cycle={phase:'storm',t:0,len:150}; g.step(10); out.storyQuiet=[E.mode,E.weather.storm]; document.getElementById('summary').classList.remove('on'); g.setMode('free');
 // cost per frame with a picnic, dogs and joggers about
 g.clock.set(11.5,0); E.forced.picnic=true; E.forced.dogs=true; E.forced.joggers=true; g.step(30); let t0=performance.now(); for(let i=0;i<300;i++)E.update(1/30); out.ms={eco:+((performance.now()-t0)/300).toFixed(3)};
 t0=performance.now(); for(let i=0;i<300;i++)F.update(1/30,g.camera,a,{night:false,people:g.life.people},null); out.ms.flock=+((performance.now()-t0)/300).toFixed(3);
 E.forced={}; E.humans.clear(); g.clock.set(8,0); g.applyLighting(); return out})()"""


COCK_STORY = r"""(()=>{const g=window.__twe,E=g.env;document.getElementById('summary').classList.remove('on');g.setSpecies('cockatoo',{quiet:true});g.setMode('story');const a=g.animal,S=g.story,f=S.flags;
 const t0=a.site.tree;g.onAction('primary-down');g.step(30);let s=null,k=0;while((!s||s.tree===t0)&&k++<40){g.step(5);s=E.branches.nearest(a.pos,a.yaw,60,'top',0.02);} a.act('perchAt',{site:s});k=0;while(a.state==='approach'&&k++<600)g.step(1);g.step(2);
 g.senseReady=0;g.onAction('sense');g.step(2);
 const n=g.res.nearest(a.pos,'cockatoo',x=>x.kind==='lawn');a.placeOnGround(n.x,n.z,0);g.step(2);g.onAction('land');g.step(100);
 const w=g.res.nearest(a.pos,'cockatoo',x=>x.kind==='water');a.placeOnGround(w.x,w.z,0);g.step(2);g.onAction('land');g.step(80);
 const c=g.flock.centre();a.placeOnSite(E.branches.nearest(new a.pos.constructor(c.x,E.H(c.x,c.z)+12,c.z),0,40,'top',0.02));g.step(2);g.onAction('call');k=0;while(S.step&&S.step.id==='flock'&&k++<60)g.step(30);
 k=0;while(S.step&&S.step.id==='roost'&&S.step.wait(g)&&k++<200)g.step(30);
 const rs=E.branches.siblings({tree:g.flock.roostTree,id:-1}).filter(x=>x.height>5)[0];a.placeOnSite(rs);g.step(30);
 return {done:S.done,fed:f.fed,drank:f.drank,joined:f.joined,trees:f.trees.size,summary:document.getElementById('summary').classList.contains('on'),clock:g.clock.text}})()"""
BAT_STORY = r"""(()=>{const g=window.__twe,E=g.env;document.getElementById('summary').classList.remove('on');g.setSpecies('flyingfox',{quiet:true});g.setMode('story');const a=g.animal,S=g.story,f=S.flags;
 g.onAction('primary-down');g.input.held.primary=true;g.step(40);g.input.held.primary=false;a.pos.set(a.pos.x-120,a.pos.y+5,a.pos.z+120);g.step(20);
 g.senseReady=0;g.onAction('sense');g.step(2);
 const bl=g.res.nodes.filter(n=>n.kind==='blossom'&&n.found);const hangAt=n=>{a.placeOnSite(E.branches.siblings({tree:n.tree,id:-1}).find(x=>x.r>0.01));g.step(2);g.onAction('land');g.step(100);};
 hangAt(bl[0]);hangAt(bl[1]);
 const rp=g.riverPoint();let by=0,bn=-1;for(let k=0;k<16;k++){const y=k/16*6.2832;let n=0;for(let d=3;d<=24;d+=3)if(E.overWater(rp.x-Math.sin(y)*d,rp.z-Math.cos(y)*d))n++;else break;if(n>bn){bn=n;by=y;}}
 a.state='fly';a.site=null;a.pos.set(rp.x,E.waterLevel+0.5,rp.z);a.yaw=a.faceYaw=by;a.speed=6;a.vy=0;g.step(15);
 a.placeOnSite(g.camp.sites.find(s=>s.height>5));g.step(10);
 return {done:S.done,found:bl.length,fedBlossom:f.fedBlossom,pollinated:f.pollinated,skimmed:f.skimmed,left:f.left}})()"""

async def main():
    srv = None; base = A.base
    if not base:
        srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8823', '-d', str(ROOT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); base = 'http://localhost:8823'
    perf = {}
    try:
        async with async_playwright() as p:
            bt = getattr(p, A.browser); kw = {'args': ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']} if A.browser == 'chromium' else {}
            if A.chrome and A.browser == 'chromium': kw['executable_path'] = A.chrome
            br = await bt.launch(**kw)
            # ---------------------------------------------------- startup + species choice on the loading screen
            try:
                ctx, pg = await page(br, viewport={'width': 1200, 'height': 720})
                await pg.goto(f'{base}/through-wild-eyes-v3/?q=medium')
                await pg.wait_for_selector('#ldPicks:not([hidden])', timeout=180000)
                saves0 = await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ppark'))")
                picks = await pg.evaluate("[...document.querySelectorAll('#ldPicks .pick')].map(b=>b.id)")
                record('loading screen offers all seven playable animals (cockatoo, flying-fox, duck, ibis, possum, water dragon, kookaburra)', picks == ['ldCockatoo', 'ldBat', 'ldDuck', 'ldIbis', 'ldPossum', 'ldDragon', 'ldKooka'], picks)
                await pg.click('#ldBat'); await pg.wait_for_function('window.TWE.started===true', timeout=20000)
                st = await pg.evaluate("[window.__twe.animal.species.id, window.__twe.animal.state, document.getElementById('loader').style.display]")
                record('startup: loading screen offers both animals; choosing the flying-fox starts it hanging in the camp', st == ['flyingfox', 'hang', 'none'], st)
                await pg.evaluate(FREEZE); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'start_flyingfox.png'))
                info = await pg.evaluate("(()=>{const g=window.__twe;return {counts:g.branches.counts,camp:g.camp.sites.length,roost:g.camp.N,flock:g.flock.birds.length,calls:g.renderer.info.render.calls,tris:g.renderer.info.render.triangles,tex:g.renderer.info.memory.textures,heapMB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576)}})()")
                perf['medium_scene'] = info
                record('world: branch sites extracted from real bark geometry for every tree model', all(c >= 10 for c in info['counts']) and info['camp'] > 100, info)
                # ---- flight + landing, both species (deterministic)
                for sp in ['cockatoo', 'flyingfox']:
                    r = await pg.evaluate(FLY_AND_LAND, sp)
                    want = 'perch' if sp == 'cockatoo' else 'hang'
                    ok = r['log'][1][0] == 'fly' and r['approach'] == 'approach' and r['end'] == want and r['contactErr'] is not None and r['contactErr'] < 0.02
                    record(f'{sp}: take off, fly, glide, then assisted landing ends {"on top of" if want == "perch" else "hanging under"} a real branch', ok, r)
                    await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / f'landed_{sp}.png'))
                sp_ = await pg.evaluate("""(()=>{const g=window.__twe,S=g.animals.cockatoo.species.flight,B=g.animals.flyingfox.species.flight;return [S.cruise,B.cruise,S.turn,B.turn,S.land,B.land]})()""")
                record('species feel different: cockatoo flies about twice as fast and turns tighter; the bat hangs', sp_[0] > 1.8 * sp_[1] and sp_[2] > 1.5 * sp_[3] and sp_[4] == 'top' and sp_[5] == 'bottom', sp_)
                # measured speeds in level flapping flight, in open air above the trees (foliage slows an animal down on purpose)
                v = await pg.evaluate("""(()=>{const g=window.__twe,out={};for(const sp of ['cockatoo','flyingfox']){g.setSpecies(sp,{quiet:true});const a=g.animal;if(a.state!=='fly'){g.onAction('primary-down');g.step(5);} a.pos.y=g.env.floor(a.pos.x,a.pos.z)+45;   /* open air, clear of the crowns */
                  g.input.held.primary=true;let n=0,acc=0;for(let i=0;i<240;i++){g.step(1);if(i>150){acc+=a.speed;n++;}}g.input.held.primary=false;out[sp]=+(acc/n*3.6).toFixed(1);}return out})()""")
                record('measured cruise (flapping): cockatoo ~45–50 km/h, flying-fox ~21–26 km/h (wind-tunnel 21–24 km/h)', 40 < v['cockatoo'] < 55 and 19 < v['flyingfox'] < 27, v)
                # ---- branch clambering
                c = await pg.evaluate("""(()=>{const g=window.__twe,out={};for(const sp of ['cockatoo','flyingfox']){g.setSpecies(sp,{quiet:true});const a=g.animal;if(a.state!=='perch'&&a.state!=='hang'){const s=g.env.branches.nearest(a.pos,a.yaw,80,a.contact,0.02);if(!s){out[sp]='no site';continue;}a.placeOnSite(s);}
                  const id0=a.site.id;let ok=false;for(let k=0;k<8&&!ok;k++){a.faceYaw+=0.8;g.step(10);ok=a.act('clamber');}g.step(60);out[sp]=[ok,a.site&&a.site.id!==id0,a.state];}return out})()""")
                record('clambering: the cockatoo hops and the flying-fox climbs hand over hand to another branch', all(isinstance(x, list) and x[0] and x[1] for x in c.values()), c)
                # ---- cockatoo: land on the ground and waddle
                gw = await pg.evaluate("""(()=>{const g=window.__twe;g.setSpecies('cockatoo',{quiet:true});const a=g.animal,I=g.input;g.onAction('primary-down');I.held.primary=true;g.step(40);I.held.primary=false;
                  g.onAction('ground');let k=0;while(a.state==='approach'&&k++<900)g.step(1);const st=a.state,p0=a.pos.clone();I.keys.KeyW=true;g.step(60);I.keys.KeyW=false;
                  return [st,+a.pos.distanceTo(p0).toFixed(2),+(a.pos.y-g.env.floor(a.pos.x,a.pos.z)).toFixed(3)]})()""")
                record('cockatoo: lands on the ground and walks (≈0.55 m/s) with feet on the ground', gw[0] == 'ground' and 0.8 < gw[1] < 1.4 and abs(gw[2]) < 0.01, gw)
                # ---- flying-fox: ground is hard; climb a trunk, then drop into flight
                fx = await pg.evaluate("""(()=>{const g=window.__twe;g.setSpecies('flyingfox',{quiet:true});const a=g.animal,I=g.input,E=g.env;
                  const ti=E.branches.treesNear(300,240,60).find(i=>E.trees[i].t===0||E.trees[i].t===4);const t=E.trees[ti];
                  a.placeOnGround(t.x+1.6,t.z,Math.atan2(-(t.x-(t.x+1.6)),-(0)));g.step(2);const acts=a.actions().map(x=>x.id);
                  const hop=[];I.held.primary=true;g.step(20);hop.push(a.state);I.held.primary=false;g.step(20);
                  const climbed=a.act('climb');I.keys.KeyW=true;g.step(300);I.keys.KeyW=false;const h=+a.climb.h.toFixed(2),st=a.state;
                  g.onAction('primary-down');g.step(30);return {acts,afterShortFlap:hop[0],climbed,climbState:st,h,after:a.state}})()""")
                record('flying-fox: a short flap does not lift it off the ground; it climbs a trunk and lets go into flight', fx['climbed'] and fx['afterShortFlap'] == 'ground' and fx['climbState'] == 'climb' and fx['h'] > 2.5 and fx['after'] == 'fly', fx)
                gl = await pg.evaluate("""(()=>{const g=window.__twe;const a=g.animal,I=g.input;a.placeOnGround(320,230,0);g.save.settings.freeNeeds=true;g.applyModeRules();a.energy=50;I.held.primary=true;g.step(60);I.held.primary=false;const r=[a.state,+a.energy.toFixed(1)];g.save.settings.freeNeeds=false;g.applyModeRules();return r})()""")
                record('flying-fox: holding FLAP for about 1.4 s makes a laboured take-off from the ground that costs energy', gl[0] == 'fly' and gl[1] < 46, gl)
                # ---- collisions: a building blocks flight below roof height
                cb = await pg.evaluate("""(()=>{const g=window.__twe;g.setSpecies('cockatoo',{quiet:true});g.save.settings.assist=false;const a=g.animal,E=g.env;
                  const b=g.W.airColliders.find(b=>b.top-E.H(b.x0,b.z0)>9);const cz=(b.z0+b.z1)/2;a.state='fly';a.site=null;a.pos.set(b.x0-8,E.H(b.x0,cz)+3,cz);a.yaw=-Math.PI/2;a.speed=10;a.vy=0;
                  let inside=0;for(let i=0;i<90;i++){g.step(1);if(a.pos.y<b.top-0.2&&E.roofAt(a.pos.x,a.pos.z)>a.pos.y)inside++;}g.save.settings.assist=true;return [g.W.airColliders.length,inside]})()""")
                record('collisions: flight cannot pass through a building below its roof', cb[1] == 0, cb)
                # ---- species switching keeps each animal where it was; save persists across reload
                sw = await pg.evaluate("""(()=>{const g=window.__twe;g.setSpecies('flyingfox',{quiet:true});const a=g.animal;const p=a.pos.toArray();g.setSpecies('cockatoo',{quiet:true});g.setSpecies('flyingfox',{quiet:true});
                  return [a===g.animal, a.pos.distanceTo({x:p[0],y:p[1],z:p[2]})<1e-6, !!g.scene.getObjectById(a.model.root.id)]})()""")
                record('switching species keeps the world loaded and each animal where it was left', all(sw), sw)
                before = await pg.evaluate("""(()=>{const g=window.__twe;g.setSpecies('cockatoo',{quiet:true});const a=g.animal;if(a.state!=='perch'){const s=g.env.branches.nearest(a.pos,0,60,'top',0.02);a.placeOnSite(s);}
                  g.save.settings.weather='breezy';g.persist();return {pos:a.pos.toArray().map(v=>+v.toFixed(2)),state:a.state,cur:g.save.current}})()""")
                await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1&q=medium'); await pg.wait_for_function('window.TWE.started===true', timeout=180000)
                after = await pg.evaluate("(()=>{const g=window.__twe,a=g.animal;return {pos:a.pos.toArray().map(v=>+v.toFixed(2)),state:a.state,cur:a.species.id,weather:g.save.settings.weather}})()")
                d = sum((x - y) ** 2 for x, y in zip(before['pos'], after['pos'])) ** 0.5
                record('save/load: species, perch position and settings persist across a reload', after['cur'] == 'cockatoo' and after['state'] == 'perch' and d < 0.05 and after['weather'] == 'breezy', {'before': before, 'after': after})
                saves1 = await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ppark'))")
                record('explorer saves untouched (no ppark-* keys written by this game)', saves0 == saves1 == [], [saves0, saves1])
                # ---- Flight Lab: rings register, landing on the beacon tree finishes with a time and a medal
                lab = await pg.evaluate("""(()=>{const g=window.__twe;g.setSpecies('cockatoo',{quiet:true});g.setMode('lab');const a=g.animal,L=g.lab;g.onAction('primary-down');g.step(5);
                  for(const r of L.rings){a.pos.copy(r.c).addScaledVector(r.n,-1.5);a.yaw=Math.atan2(-r.n.x,-r.n.z);a.speed=10;a.vy=0;a.state='fly';g.step(12);}
                  const t=g.env.trees[L.goalTree];let site=null;for(const s of g.env.branches.siblings({tree:L.goalTree,id:-1}))if(s.r>0.012){site=s;break;}
                  a.pos.set(site.top.x+8,site.top.y+3,site.top.z);a.state='fly';a.act('perchAt',{site});let k=0;while(a.state==='approach'&&k++<600)g.step(1);
                  const r=L.result;g.setMode('free');return {hits:L.rings.filter(x=>x.done).length,result:r,best:g.save.species.cockatoo.records.lab}})()""")
                record('Flight Lab: all six rings register and landing on the beacon tree records a time and medal', lab['hits'] == 6 and lab['result'] and lab['best'], lab)
                # ---- graphics: time of day + night vision for the bat
                tv = await pg.evaluate("(()=>{const g=window.__twe;g.setSpecies('flyingfox',{quiet:true});const n1=g.W.atmo.nightVision,night=g.W.atmo.night;g.setSpecies('cockatoo',{quiet:true});return [n1,+night.toFixed(2),g.W.atmo.nightVision,+g.W.atmo.night.toFixed(2)]})()")
                record('time of day follows the species (bat: dusk with night vision; cockatoo: morning)', tv[0] == 1 and tv[1] > 0.5 and tv[3] < 0.2, tv)
                # ---- cameras
                cams = await pg.evaluate("""(()=>{const g=window.__twe,out=[];for(let i=0;i<4;i++){g.onAction('camera');g.step(20);out.push([g.rig.mode,+g.camera.position.distanceTo(g.animal.pos).toFixed(2)]);}return out})()""")
                record('cameras: third, animal-eye, cinematic and aerial all frame the animal', [c[0] for c in cams] == ['first', 'cinematic', 'aerial', 'third'] and cams[0][1] < 0.5 and cams[2][1] > 20, cams)
                await pg.evaluate("window.__twe.onAction('photo')"); ph = await pg.evaluate("[document.body.classList.contains('photo'), window.__twe.rig.mode]"); await pg.evaluate("window.__twe.onAction('photo')")
                record('photo mode hides the HUD and pauses the animal', ph == [True, 'photo'], ph)
                # ---- Phase 2–3: needs, food, senses, stories, survival
                st = await pg.evaluate("""(()=>{const g=window.__twe,R=g.res.nodes,c={};for(const n of R)c[n.kind]=(c[n.kind]||0)+1;
                  const t1=R.filter(n=>n.kind==='blossom').map(n=>n.tree).join(',');g.res.place(12345,{cockatoo:{x:340,z:262},flyingfox:{x:372,z:-472}});const t2=g.res.nodes.filter(n=>n.kind==='blossom').map(n=>n.tree).join(',');
                  return {counts:c,reseeded:t1!==t2}})()""")
                record('resources: flowering gums, figs, lawn seeds, gum nuts and drinking spots placed; a new seed moves them', all(st['counts'].get(k, 0) >= n for k, n in [('blossom', 15), ('fig', 2), ('lawn', 10), ('gumnut', 6), ('water', 4)]) and st['reseeded'], st)
                cs = await pg.evaluate(COCK_STORY); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'story_cockatoo_end.png'))
                record('Story "First Day" (cockatoo): fly, look, forage, drink, join the flock, roost at sunset', cs['done'] and cs['fed'] and cs['drank'] and cs['joined'] and cs['summary'], cs)
                bs = await pg.evaluate(BAT_STORY)
                record('Story "First Night" (flying-fox): leave camp, sniff, feed, pollinate a second gum, skim the river, hang in camp', bs['done'] and bs['pollinated'] >= 1 and bs['skimmed'], bs)
                dawn = await pg.evaluate("""(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.setSpecies('flyingfox',{quiet:true});g.setMode('story');g.clock.h=g.clock.sunrise+0.05;g.step(2);
                  return [g.story===null, document.getElementById('summary').classList.contains('on'), document.getElementById('sumBody').textContent.slice(0,22)]})()""")
                record('First Night fails gently if dawn comes before the bat is home (summary, retry)', dawn[0] and dawn[1] and 'Dawn' in dawn[2], dawn)
                sv = await pg.evaluate("""(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.save.settings.intensity='normal';g.setSpecies('cockatoo',{quiet:true});g.setMode('survival');const N=g.needs,a=g.animal;
                  const f0=N.v.food,h0=g.clock.h;g.step(30*20);const drained=N.v.food<f0,flowed=g.clock.h>h0+0.2;
                  const n=g.res.nearest(a.pos,'cockatoo',x=>x.kind==='lawn');a.placeOnGround(n.x,n.z,0);g.step(2);const fb=N.v.food;g.onAction('land');g.step(100);const ate=N.v.food>fb+10;
                  a.placeOnGround(n.x+1,n.z,0);g.step(2);N.v.food=0;N.v.water=0;N.v.health=0.5;g.step(60);
                  return {drained,flowed,ate,ended:document.getElementById('summary').classList.contains('on'),text:document.getElementById('sumBody').textContent.slice(0,40),record:g.save.species.cockatoo.records.survival}})()""")
                record('Survival: needs drain as time flows, foraging restores food, exhaustion ends the run (non-graphic) with a record', sv['drained'] and sv['flowed'] and sv['ate'] and sv['ended'] and 'Exhausted' in sv['text'] and sv['record'], sv)
                rx = await pg.evaluate("""(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.setMode('free');g.save.settings.freeNeeds=true;g.applyModeRules();const N=g.needs;N.v.food=0;N.v.water=0;N.v.health=20;g.step(120);const r=[N.level,Math.round(N.v.food),Math.round(N.v.health),!!g.blackout];g.save.settings.freeNeeds=false;g.applyModeRules();return r})()""")
                record('Free Roam needs are relaxed: meters floor at 15 and never fail', rx[0] == 'relaxed' and rx[1] >= 15 and rx[2] >= 15 and not rx[3], rx)
                sn = await pg.evaluate("""(()=>{const g=window.__twe;g.setSpecies('flyingfox',{quiet:true});g.res.place(777,{cockatoo:{x:340,z:262},flyingfox:{x:372,z:-472}});g.senseReady=0;g.onAction('sense');g.step(1);const shown=g.hud.marks.filter(m=>!m.hidden).length;
                  return [g.res.nodes.filter(n=>n.found&&(n.kind==='blossom'||n.kind==='fig')).length, (g.hud.markPts||[]).length]})()""")
                record('senses: "Sniff the air" reveals flowering trees and marks them on screen', sn[0] >= 1 and sn[1] >= 1, sn)
                await pg.evaluate("(()=>{const g=window.__twe;g.setSpecies('cockatoo',{quiet:true});g.onAction('menu')})()")
                txt = await pg.evaluate("document.title + ' ' + document.body.innerText")
                await pg.evaluate("window.__twe.hud.closeMenu()")
                record('no place names on screen (title, HUD, menu): players should recognise the park themselves', 'Parramatta' not in txt and 'Government House' not in txt, [w for w in ['Parramatta', 'Government House'] if w in txt])
                pr4 = await pg.evaluate(PROGRESS)
                record('skills change movement: landing practice widens branch spotting, flight practice cuts flapping cost', pr4['rangeUp'] == 4 and pr4['flapDown'] > 0.05, pr4)
                record('field notes, mastery and skills show in the menu (note with its source, Silver feeds tier)', pr4['note'] and pr4['silver'] and pr4['skillText'], pr4)
                record('dynamic objectives: one appears in Free Roam, can be skipped, and a forage objective completes with foraging XP', bool(pr4['first']) and pr4['skipped'] and pr4['foodDone'] and pr4['foragingXP'] >= 1, pr4)
                rg = await pg.evaluate(RINGS)
                record('agility rings sit in open air: a course started at every landmark can be flown ring by ring', rg['tot'] >= 20 and rg['hit'] == rg['tot'], rg)
                sk = await pg.evaluate(SKIM)
                record('river drinking: from every food tree and landmark, the drink target is open water and a low pass along it counts', sk['ok'] == sk['n'] and sk['n'] > 20, sk)
                wg = await pg.evaluate(WINGS)
                record('wings beat together: left and right wing tips mirror each other through the stroke (both species)', wg['cockatoo'] < 1e-3 and wg['flyingfox'] < 1e-3, wg)
                for sp, n in [('cockatoo', 'c'), ('flyingfox', 'f')]:
                    lr = await pg.evaluate(LIFE_JS, sp)
                    chs = [c for c in lr if 'ch' in c]; after = next((c['after'] for c in lr if 'after' in c), {}); lin = next((c['lineage'] for c in lr if 'lineage' in c), '')
                    record(f'Life Story ({sp}): all 5 chapters play through, then the story continues as the next generation', len(chs) == 5 and all(c['done'] for c in chs) and after.get('gen') == 2 and after.get('chapter') == 0 and 'Continue as your' in lin,
                           [(c['ch'], c['done'], c.get('step')) for c in chs] + [after] + [c['log'] for c in chs if not c['done']])
                # ---- Phase 5: ecosystem
                ut = await pg.evaluate(UTIL)
                record('utility AI: storms send birds to shelter, heat to shade, thirst to water, hunger to forage (a lookout matters); bold hungry birds risk picnic scraps, timid ones not with a dog about', ut['storm'] == 'shelter' and ut['stormSheltered'] == 'rest' and ut['heat'] == 'shade' and ut['thirsty'] == 'drink' and ut['hungry'] == 'forage' and ut['hungryNoLookout'] and ut['boldScraps'] == 'scavenge' and ut['timidScrapsDog'], ut)
                record('utility AI: a fed bird keeps lookout over unwatched foragers, regroups when far from the flock, rests at night; flight distance shrinks with boldness and perched birds only mind a crew', ut['lookout'] == 'lookout' and ut['regroup'] == 'regroup' and ut['night'] == 'rest' and ut['flightBold'] < ut['flightTimid'] and ut['perchedIgnoresDog'] and ut['perchedMindsCrew'], ut)
                ec = await pg.evaluate(ECO); perf['ecosystem_ms'] = ec.get('ms')
                S_ = ec['storm']; record('storm: gusts rise, rain falls and the light dims; "shelter" replaces the objective and completes once sheltered; AI birds take shelter', S_['phase'] == 'storm' and S_['rain'] and S_['gustUp'] and S_['dim'] and S_['obj'] == 'storm' and S_['hud'] == 'Storm' and S_['sheltered'] and S_['done'] and S_['birds'].split('/')[0] == S_['birds'].split('/')[1] and S_['note'], S_)
                record('after a storm: flowering moves (some gums finish, others open), so food changes', S_['after'] == 'clear' and S_['flowering'], S_)
                record('tree crew: a fenced-off tree refuses a landing and branch search skips it', ec['closed'] == [True, True], ec['closed'])
                D_ = ec['dog']; n_ = lambda x: x.split('/')
                record('dogs: an off-lead dog flushes the ground-feeding flock; a screech from a lookout warns them before it arrives (objective completes)', n_(D_['up'])[0] == n_(D_['up'])[1] and D_['event'] and D_['obj'] == 'dogwarn' and n_(D_['warned'])[0] == n_(D_['warned'])[1] and D_['objDone'], D_)
                P_ = ec['picnic']; record('picnic: scraps appear and the flock spots them; ibis wait in a ring round the blanket; a bold hungry cockatoo goes for the scraps; the picnic packs up', P_['on'] and P_['scraps'] and P_['seated'] == 'seated' and P_['spotted'] and P_['ibis'] >= 1 and P_['ibisRing'] and P_['scavenging'] >= 1 and P_['objective'] and P_['leaving'], P_)
                record('exploring: a bird that finds food the flock did not know about adds it to the flock memory', ec['discover'] is True, ec['discover'])
                C_ = ec['camp']; record('flying-fox camp: a daytime disturbance lifts part of it and it resettles; the fly-out turns towards where trees flower; a storm holds most bats in', C_['lifted'] >= 10 and C_['resettled'] and C_['turned'] and C_['stormOut'] < C_['clearOut'] * 0.4, C_)
                record('ecosystem is deterministic per day, and stories stay storm-free', ec['det'] and ec['storyQuiet'] == ['quiet', 0], [ec['det'], ec['storyQuiet']])
                record(f"ecosystem cost per frame (medium, picnic + dogs + joggers, desktop CPU): ecology {ec['ms']['eco']} ms, AI flock {ec['ms']['flock']} ms", ec['ms']['eco'] < 1.0 and ec['ms']['flock'] < 1.0, ec['ms'])
                # ---- Phase 6: the Pacific black duck
                dk = await pg.evaluate(DUCK_JS); perf['duck'] = {'ms': dk.get('ms'), 'tris': dk.get('tris')}
                await pg.evaluate("(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.setSpecies('duck',{quiet:true});g.setMode('free');g.animal.placeOnWater(g.duckHome.x,g.duckHome.z,1.0);g.rig.set('third');g.step(40)})()"); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'duck_swimming.png'))
                if dk.get('err'): record('duck tests ran without errors', False, dk['err'])
                st_ = dk.get('story', {}); record('Story "River Morning" (duck): paddle, dabble, drink, spring off the water, land on the marked water, find the ducklings and lead them to a quiet bank', st_.get('done') and (st_.get('rec') or {}).get('done'), st_.get('log'))
                P6 = dk.get('paddle', {}); record('swimming: paddling builds speed and the duck glides on and slows when it stops; holding Shift rushes about twice as fast', 0.6 < P6.get('cruise', 0) < 1.2 and 0 < P6.get('coast1s', 0) < P6.get('cruise', 0) and P6.get('coast4s', 1) < 0.1 and P6.get('rush', 0) > 1.7 * P6.get('cruise', 9) * 0.95, P6)
                B6 = dk.get('bank', {}); record('banks: the duck walks out up a low bank and walks back into the water (floating on the surface)', isinstance(B6, dict) and B6.get('ashore') == 'ground' and B6.get('backIn') == 'swim' and B6.get('waterLevelOK'), B6)
                T6 = dk.get('takeoff', {}); record('water take-off: the duck springs up off the water before speeding forward (a dabbler, not a runway take-off)', T6.get('state') == 'fly' and T6.get('up', 0) > 1.2 and T6.get('along', 9) < 3.5, T6)
                record('water landing: gliding in low over open water with the stick held down lands on the water', dk.get('glideIn', {}).get('state') == 'swim', dk.get('glideIn'))
                L6 = dk.get('lab', {}); record('Flight Lab (duck): six rings, then a landing on the water at the beacon records a time and medal', L6.get('hits') == 6 and L6.get('result') and L6.get('best'), L6)
                A6 = dk.get('aiDucks', {}); record('AI ducks: they paddle, dabble and rest on their own; a dog at the water flushes them and they land again on the river; a quack joins them and they paddle behind you', A6.get('onWater') and 'paddle' in A6.get('modes', []) and any('feed' in m for m in A6.get('modes', [])) and A6.get('dog', {}).get('flushed') and A6.get('dog', {}).get('backOnWater') and A6.get('join', {}).get('joined') and A6.get('join', {}).get('following', 0) >= 1, A6)
                record('duck in Survival starts on the water; a storm objective points to water under the bank trees', dk.get('survival', {}).get('state') == 'swim' and dk.get('storm', {}).get('target') and dk.get('storm', {}).get('onWater'), [dk.get('survival'), dk.get('storm')])
                record(f"duck cost: player model {dk.get('tris', {}).get('player')} triangles, AI duck {dk.get('tris', {}).get('ai')}; AI ducks {dk.get('ms', {}).get('aiDucks')} ms per frame, water effects {dk.get('ms', {}).get('waterFx')} ms", dk.get('tris', {}).get('ai', 1e9) < 9000 and dk.get('ms', {}).get('aiDucks', 9) < 1.0, dk.get('ms'))
                # ---- Phase 7: the Australian white ibis
                ib = await pg.evaluate(IBIS_JS); perf['ibis'] = {'ms': ib.get('ms'), 'tris': ib.get('tris')}
                await pg.evaluate("(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.setSpecies('ibis',{quiet:true});g.setMode('free');g.animal.placeOnGround(336,214,2.2);g.rig.set('third');g.step(30);g.rig.yawOff=1.5;g.step(10)})()"); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'ibis_lawn.png'))
                if ib.get('err'): record('ibis tests ran without errors', False, ib['err'])
                st_ = ib.get('story', {}); record('Story "City Ibis": probe a lawn, wade and probe the shallows, perch in a tree, get past a picnic unshooed, and carry two sticks to the colony tree', st_.get('done') and (st_.get('rec') or {}).get('done'), st_.get('log'))
                M7 = ib.get('move', {}); S7 = M7.get('stop', {}); record('ibis on foot: walks about 0.7 m/s and runs about 2 m/s; wades into the shallows with its legs in the water, is turned back short of deep water, and walks out again', 0.5 < M7.get('walk', 0) < 0.9 and 1.6 < M7.get('run', 0) < 2.3 and M7.get('wadeSeen') and S7.get('wading') and abs(S7.get('legsIn', 0) - 0.16) < 0.03 and S7.get('fromBank', 99) < 6 and M7.get('walkedOut'), M7)
                record('ibis flight: takes off from the ground and lands back on open ground', ib.get('takeoff', {}).get('state') == 'fly' and ib.get('takeoff', {}).get('up', 0) > 0.8 and ib.get('groundLanding'), [ib.get('takeoff'), ib.get('groundLanding')])
                F7 = ib.get('food', {}); record('ibis food: probing is natural food; a bin feeds it but costs a little health; people near a bin or a blanket shoo it off (safety drops, no feed); picnickers wave', F7.get('natural', {}).get('food', 0) > 10 and F7.get('natural', {}).get('health') == 0 and F7.get('natural', {}).get('stat') == 1 and F7.get('binFeed', {}).get('health', 0) < 0 and F7.get('binFeed', {}).get('junk') == 1 and F7.get('binShoo', {}).get('near') and F7.get('binShoo', {}).get('uses') == 0 and F7.get('binShoo', {}).get('safety', 0) < 0 and F7.get('blanket', {}).get('shoos', 0) >= 1 and F7.get('blanket', {}).get('safety', 0) < 0 and F7.get('blanket', {}).get('waving'), F7)
                C7 = ib.get('contest', {}); record('competition: another ibis feeding at a spot keeps it; a croak-and-wings display (Call) makes it give way', C7.get('holder0') and C7.get('blocked') and C7.get('won') and C7.get('fed'), C7)
                A7 = ib.get('ai', {}); record('AI ibis: forage (probing, wading, bins) on their own; wait in a ring round a picnic; a dog sends them off; at night they roost in the colony tree and come down in the morning', any('feed' in m for m in A7.get('modes', [])) and A7.get('picnic', {}).get('at', 0) >= 2 and A7.get('picnic', {}).get('onBlanket', 1) == 0 and A7.get('dog', {}).get('fled') and A7.get('night', {}).get('inColony', 0) >= 2 and A7.get('morning', {}).get('leftRoost', 0) >= 2, A7)
                R7 = ib.get('rain', {}); record('after rain the worms come up: soft lawns refill and a Free Roam objective points to them; ibis objectives include nesting sticks and never a bin', R7.get('refilled') == R7.get('of') and R7.get('objective') == 'worms' and 'sticks' in ib.get('objectives', []) and not any('bin' in o for o in ib.get('objectives', [])), [R7, ib.get('objectives')])
                record('Flight Lab (ibis) records a medal; Survival starts on the ground', ib.get('lab', {}).get('hits') == 6 and ib.get('lab', {}).get('best') and ib.get('survival', {}).get('state') == 'ground', [ib.get('lab'), ib.get('survival')])
                record(f"ibis field notes unlock from play ({len(ib.get('notes', []))} seen)", len(ib.get('notes', [])) >= 7, ib.get('notes'))
                record(f"ibis cost: player model {ib.get('tris', {}).get('player')} triangles, AI ibis {ib.get('tris', {}).get('ai')}; AI ibis {ib.get('ms', {}).get('aiIbis')} ms per frame", ib.get('tris', {}).get('ai', 1e9) < 9000 and ib.get('ms', {}).get('aiIbis', 9) < 1.0, ib.get('ms'))
                # ---- Phase 7: the common brushtail possum
                pm = await pg.evaluate(POSSUM_JS); perf['possum'] = {'ms': pm.get('ms'), 'tris': pm.get('tris')}
                await pg.evaluate("(()=>{const g=window.__twe,E=g.env,A=g.animal;document.getElementById('summary').classList.remove('on');g.setSpecies('possum',{quiet:true});g.setMode('free');g.clock.set(g.clock.sunset+0.3,0);g.applyLighting();g.placeAtStart(A);A.act('leaveden');A.act('trunk');g.step(3);let k=0;while(A.state==='climb'&&!(A.climbM.branchAt(A,E)&&!A.climbM.branchAt(A,E).hollow)&&k++<300){g.input.keys.KeyW=true;g.step(1);}g.input.keys.KeyW=false;A.act('onto');g.step(60);g.rig.set('third');g.rig.yawOff=1.4;g.step(5)})()"); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'possum_branch.png'))
                if pm.get('err'): record('possum tests ran without errors', False, pm['err'])
                sp_ = pm.get('story', {}); record('Story "Night Out": leave the hollow, eat leaves in the canopy, cross to another tree without touching the ground, get past a neighbour, find something sweet, and den in a free hollow at dawn', sp_.get('done') and (sp_.get('rec') or {}).get('done'), sp_.get('log'))
                M8 = pm.get('move', {}); record('possum climbing: climbs the trunk (about 1.2 m/s) into the crown, steps on to a branch, walks and scampers along the branches, turns round, and gets back on to the trunk', 1.0 < M8.get('climbV', 0) < 1.4 and M8.get('onBranch') and M8.get('walked', 0) > 1 and M8.get('scampers', 0) > 0 and M8.get('turned') and M8.get('backOnTrunk'), M8)
                record('balance: hurrying on a thin branch makes the possum wobble and stop to steady itself', (pm.get('wobble') or {}).get('steadied'), pm.get('wobble'))
                L8 = pm.get('leap', []); record('leaps: across the gap between two neighbouring trees, both ways, each counted as a canopy crossing', len(L8) == 2 and all(x.get('ok') and x.get('landed') and x.get('counted') == 1 for x in L8), L8)
                D8 = pm.get('dens', {}); record("dens: a neighbour's hollow isn't free; a free one is; safe in a den by day, exposed out of it by day, safer in the branches than on the ground at night", D8.get('takenRefused') and D8.get('freeOk') and D8.get('safeDenDay', 0) >= 90 and D8.get('exposedDay', 99) <= 30 and D8.get('climbNight', 0) > D8.get('groundNight', 99), D8)
                X8 = pm.get('dispute', {}); record('territory: a neighbour at night growls and rears, then lunges if the possum stays close (a dispute)', X8.get('growled') and X8.get('disputes', 0) >= 1 and X8.get('note'), X8)
                A8 = pm.get('ai', {}); record('AI possums: in their dens by day, out in the branches at night, home again at dawn', A8.get('count', 0) >= 2 and A8.get('dayDen') == A8.get('count') and A8.get('outAtNight', 0) >= 1 and A8.get('homeAtDawn') == A8.get('count'), A8)
                record('the Flight Lab is for flyers (the possum stays in Free Roam); Survival starts in the den at dusk', pm.get('lab', {}).get('mode') == 'free' and pm.get('survival', {}).get('denned') and pm.get('survival', {}).get('night'), [pm.get('lab'), pm.get('survival')])
                record(f"possum field notes unlock from play ({len(pm.get('notes', []))} seen)", len(pm.get('notes', [])) >= 5, pm.get('notes'))
                record(f"possum cost: player model {pm.get('tris', {}).get('player')} triangles, AI possum {pm.get('tris', {}).get('ai')}; AI possums {pm.get('ms', {}).get('aiPossums')} ms per frame", (pm.get('tris', {}).get('ai') or 1e9) < 6000 and (pm.get('ms', {}).get('aiPossums') or 9) < 1.0, pm.get('ms'))
                # ---- Phase 7: the eastern water dragon
                dr = await pg.evaluate(DRAGON_JS); perf['waterdragon'] = {'ms': dr.get('ms'), 'tris': dr.get('tris')}
                await pg.evaluate("(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.setSpecies('waterdragon',{quiet:true});g.setMode('free');g.clock.set(10,0);g.applyLighting();g.placeAtStart(g.animal);g.rig.set('third');g.step(60);g.rig.yawOff=1.4;g.rig.zoom=1.3;g.step(5)})()"); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'dragon_bank.png'))
                if dr.get('err'): record('water dragon tests ran without errors', False, dr['err'])
                sd_ = dr.get('story', {}); record('Story "Sun on the River": bask until warm, catch insects, escape a dog by diving, bask on a branch beside the water, and roost there at dusk', sd_.get('done') and (sd_.get('rec') or {}).get('done'), sd_.get('log'))
                W9 = dr.get('warmth', {}); record('warmth: basking in the sun warms the dragon, the river cools it, cold makes it slow, too hot warns; keeping still raises safety', W9.get('baskGain', 0) > 8 and W9.get('waterLoss', 0) > 3 and W9.get('coldK', 1) < 0.95 and 'hot' in (W9.get('hotPrompt') or '') and W9.get('sStill', 0) > W9.get('sMove', 99), W9)
                V9 = dr.get('dive', {}); record('diving: stays under at depth, comes up when out of breath, and drops off a branch into the river (under water)', V9.get('under') and V9.get('depth', 0) > 0.2 and V9.get('forcedUp') and 'dropwater' in V9.get('acts', []) and V9.get('dropped') and V9.get('sub'), V9)
                A9 = dr.get('ai', {}); record('AI dragons: a dog sends them into the river to dive; a big male bobs and waves at a dragon close by', A9.get('count', 0) >= 2 and A9.get('fled') and A9.get('under') and A9.get('display'), A9)
                record('the Flight Lab is for flyers (the dragon stays in Free Roam); Survival starts on the bank in the morning; warmth and branch objectives', dr.get('lab', {}).get('mode') == 'free' and dr.get('survival', {}).get('state') == 'ground' and 'warm' in dr.get('objectives', []), [dr.get('lab'), dr.get('survival'), dr.get('objectives')])
                record(f"water dragon field notes unlock from play ({len(dr.get('notes', []))} seen)", len(dr.get('notes', [])) >= 6, dr.get('notes'))
                record(f"water dragon cost: player model {dr.get('tris', {}).get('player')} triangles, AI dragon {dr.get('tris', {}).get('ai')}; AI dragons {dr.get('ms', {}).get('aiDragons')} ms per frame, sun test {dr.get('ms', {}).get('sun')} ms", (dr.get('tris', {}).get('ai') or 1e9) < 6000 and (dr.get('ms', {}).get('aiDragons') or 9) < 1.0, dr.get('ms'))
                # ---- Phase 7: the laughing kookaburra
                kb = await pg.evaluate(KOOKA_JS); perf['kookaburra'] = {'ms': kb.get('ms'), 'tris': kb.get('tris')}
                await pg.evaluate("(()=>{const g=window.__twe,A=g.animal;document.getElementById('summary').classList.remove('on');g.setSpecies('kookaburra',{quiet:true});g.setMode('free');g.clock.set(9.5,0);g.applyLighting();g.dropCatch();A.placeOnSite(g.kit.huntPerch()||g.kookas.perches[0]);g.rig.set('third');let t=0;while(t<30&&!A.pounceTarget){g.step(15);t+=0.5}g.step(10)})()"); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'kookaburra_watch.png'))
                if kb.get('err'): record('kookaburra tests ran without errors', False, kb['err'])
                sk_ = kb.get('story', {}); record('Story "Home Ground": laugh with the family at dawn, find a hunting perch, catch 2 prey by pouncing, bash a skink on a branch, patrol 3 parts of the territory, see off an intruder, find a good nest hollow, and feed the chicks twice', sk_.get('done') and (sk_.get('rec') or {}).get('done'), sk_.get('log'))
                W10 = kb.get('watch', {}); record('watching: moving along the branch spots nothing; keeping still marks prey with a gold ring and the view tips down; worms, beetles, grasshoppers and skinks are out', W10.get('movingMarks') == 0 and W10.get('firstMarkS', 99) < 40 and W10.get('watching') == 1 and W10.get('pitch', 0) > 0.2 and W10.get('kinds') == ['beetle', 'grasshopper', 'skink', 'worm'], W10)
                V10 = kb.get('dive', {}); D10 = V10.get('dart', [{}, {}]); record('the pounce: a beetle that darts a metre sideways is missed without steering and caught when the dive is steered on to it; a worm seen from far off pulls back before a long dive arrives', len(D10) == 2 and D10[0].get('tgt') and not D10[0].get('caught') and D10[1].get('caught') and D10[1].get('steered', 0) > 0 and V10.get('worm') and not V10['worm'].get('caught'), V10)
                B10 = kb.get('bash', {}); record('a skink is too big to swallow on the ground; on a branch E bashes it against the branch, then it is swallowed and food goes up', B10.get('groundLabel') is None and B10.get('stillCarrying') == 'skink' and B10.get('perchLabel') == 'Bash it' and B10.get('midBash') and B10.get('done') and B10.get('foodGain', 0) > 10, B10)
                X10 = kb.get('world', {}); record('prey takes cover from a bird on the ground; nothing to pounce on at night; safer on a perch than on the ground', X10.get('hid') and not X10.get('nightTarget') and X10.get('nightActive', 9) <= 1 and X10.get('sPerch', 0) > X10.get('sGround', 99), X10)
                F10 = kb.get('family', {}); record('the family: hunts from perches round the territory (and pounces), laughs with you, roosts together in one tree at night, and laughs at first light', F10.get('count', 0) >= 2 and F10.get('aiPounceFrames', 0) > 0 and F10.get('inTerritory') == F10.get('count') and F10.get('chorus') == 1 and F10.get('laughs', 0) >= 1 and F10.get('roosting') == F10.get('count') and F10.get('dawnLaughs', 0) >= 2 and F10.get('dawnChorus'), F10)
                Y10 = kb.get('rival', {}); record('territory: with the territory neglected a neighbour moves in (and an objective points to it); laughing close to it sends it home; the hold fades and patrolling restores it', Y10.get('intruded') and Y10.get('landedInside') and Y10.get('gone') and Y10.get('objective') and kb.get('territory', {}).get('faded', 0) > 0.5 and kb.get('territory', {}).get('gain', 0) > 8, [Y10, kb.get('territory')])
                N10 = kb.get('nests', []); record('nest candidates in the territory: a roomy hollow, one too small, one taken, and a termite nest', sorted(n[1] for n in N10) == ['good', 'good', 'small', 'taken'] and any(n[0] == 'termite' for n in N10) and all(n[3] for n in N10), N10)
                record('the kookaburra can fly the Flight Lab; Survival starts on a perch in the morning; hunting objectives in Free Roam', kb.get('lab', {}).get('mode') == 'lab' and kb.get('survival', {}).get('state') == 'perch' and kb.get('survival', {}).get('day') and 'catch' in kb.get('objectives', []) and 'huntperch' in kb.get('objectives', []), [kb.get('lab'), kb.get('survival'), kb.get('objectives')])
                record(f"kookaburra field notes unlock from play ({len(kb.get('notes', []))} seen)", len(kb.get('notes', [])) >= 8, kb.get('notes'))
                record(f"kookaburra cost: player model {kb.get('tris', {}).get('player')} triangles, AI kookaburra {kb.get('tris', {}).get('ai')}; AI family {kb.get('ms', {}).get('aiKookaburras')} ms per frame, prey {kb.get('ms', {}).get('prey')} ms", (kb.get('tris', {}).get('ai') or 1e9) < 6000 and (kb.get('ms', {}).get('aiKookaburras') or 9) < 1.0 and (kb.get('ms', {}).get('prey') or 9) < 1.5, kb.get('ms'))
                # ---- Phase 8: Wildlife Career, Daily Challenge, Scenic Journey, Discovery and Sandbox
                md = await pg.evaluate(MODES_JS)
                if md.get('err'): record('Phase 8 mode tests ran without errors', False, md['err'])
                ST = md.get('starts', {}); record(f"Wildlife Career: all {len(ST)} challenges (2 for each animal) start for their own animal, with an objective card and progress text", len(ST) == 14 and all(all(v) for v in ST.values()), ST)
                C8 = md.get('career', {}); crs = {k: C8.get(k, {}) for k in ['sc_agility', 'sc_perch', 'kb_patrol', 'dk_river', 'dk_landing']}
                record('Wildlife Career courses flown and swum by a bot (lands directly from 25 m): ' + ', '.join(f"{k} {v.get('secs')} s {v.get('medal') or 'no medal'}" for k, v in crs.items()), all(v.get('done') and v.get('medal') == 'Gold' for v in crs.values()), crs)
                cnt = {k: C8.get(k, {}) for k in ['ib_forage', 'dr_hunt', 'ff_forage', 'kb_hunt']}
                record('Wildlife Career counts played for real by a bot: ' + ', '.join(f"{k} {v.get('best')} ({v.get('medal') or 'no medal'})" for k, v in cnt.items()), all(v.get('done') and v.get('medal') in ('Gold', 'Silver') for v in cnt.values()), cnt)
                H8 = C8.get('dr_habitat', {}); record(f"Wildlife Career hold: the water dragon kept warm but not too hot and out of the dog's way for {H8.get('best')} of 180 s ({H8.get('medal') or 'no medal'}) by basking, cooling in the river and diving under", H8.get('done') and (H8.get('best') or 0) >= 125, H8)
                N9 = {k: C8.get(k, {}) for k in ['ff_return', 'ib_sticks', 'pm_den', 'pm_canopy']}
                record('Wildlife Career challenges timed by bots in Phase 9: ' + ', '.join(f"{k} {v.get('best')} ({v.get('medal') or 'no medal'})" for k, v in N9.items()) + '; Canopy navigation is a timed route (leap, then marked trees), ground touches add 5 s', all(v.get('done') and v.get('medal') in ('Gold', 'Silver') for v in N9.values()) and md.get('canopyRoute') == [True, True, True], [N9, md.get('canopyLeap'), md.get('canopyRoute'), md.get('ffSkim')])
                D8 = md.get('daily', {}); R8 = D8.get('route', {}); S8 = D8.get('storm', {})
                record(f"Daily Challenge: the same date gives the same scenario; 40 days give {D8.get('kinds')} different scenarios across {D8.get('species')} animals; a day's targets and medal times are the same whatever the player did before ({sum(D8.get('stable') or [])} of {len(D8.get('stable') or [])} sample days)", D8.get('same') and (D8.get('kinds') or 0) >= 15 and D8.get('species') == 7 and len(D8.get('stable') or []) >= 4 and all(D8.get('stable')), D8)
                record(f"Daily Challenge route played by a bot: {R8.get('secs')} s ({R8.get('medal')}; tiers {R8.get('tiers')}); a retry gets the same targets; a storm day is sheltered from and the storm is cleared afterwards; the medal streak counts days in a row", R8.get('done') and R8.get('sameTargets') and S8.get('sheltered') and S8.get('cleared') and D8.get('streak') == 2, [R8, S8, D8.get('streak')])
                J8 = md.get('journey', {}); auto = {k: J8.get(k, {}) for k in ['cockatoo', 'flyingfox', 'duck', 'ibis', 'kookaburra']}
                record('Scenic Journey: the autopilot completes the cockatoo, flying-fox, duck, ibis and kookaburra routes (' + ', '.join(f"{k} {v.get('mins')} min, {v.get('waypoints')} points" for k, v in auto.items()) + ') with captions, the cinematic camera and almost no interface', all(v.get('done') and v.get('captions', 0) > 0 and v.get('minimal') and v.get('camera') == 'cinematic' for v in auto.values()), auto)
                record('Scenic Journey: steering takes the controls back from the autopilot; the possum route is steered (no autopilot button); leaving restores the interface', J8.get('takeover') and J8.get('cleared') and J8.get('possum', {}).get('button') is True and J8.get('possum', {}).get('auto') is False, [J8.get('takeover'), J8.get('cleared'), J8.get('possum')])
                V8 = md.get('discovery', {}); record(f"Discovery: off in story modes; beacons at {V8.get('pins')} places; places, behaviours seen in other animals, people and combined entries unlock; the journal lists them with sources; found beacons hide", not V8.get('inStory') and (V8.get('pins') or 0) >= 12 and V8.get('house') and V8.get('river') and V8.get('probe') and V8.get('people') and V8.get('combo') and V8.get('journal') and V8.get('target') and V8.get('hidePin'), V8)
                B8 = md.get('sandbox', {}); BU = B8.get('busy', {}); RS = B8.get('restored', {})
                record('Sandbox: animal, start place, time, a storm, needs, quiet wildlife, no people, plenty of food and movement assistance all take effect; switching animal keeps the world; busy wildlife and people add a flock, picnic and dogs; leaving restores your own settings', B8.get('species') == 'cockatoo' and B8.get('nearStart') and B8.get('storm', 0) >= 0.85 and B8.get('needs') and B8.get('assist') and B8.get('parked', 0) >= 2 and B8.get('people') == 0 and (B8.get('lawnUses') or 0) > 5 and B8.get('switched') == ['sandbox', 'duck', B8.get('storm')] and BU.get('extra') and BU.get('picnic') and BU.get('dogs', 0) >= 1 and RS.get('assist') and RS.get('weather') and RS.get('storm') and RS.get('parked') == 0 and not RS.get('extra') and not RS.get('noPeople') and RS.get('forcedPeople') == 0, B8)
                SH = md.get('sheets', {}); record('the Career, Daily, Journey and Sandbox sheets build for all seven animals', len(SH) == 28 and all(v >= 1 for v in SH.values()), SH)
                await pg.evaluate("(()=>{const g=window.__twe;document.getElementById('summary').classList.remove('on');g.setSpecies('cockatoo',{quiet:true});g.hud.openSheet('career');})()"); await pg.screenshot(path=str(OUT / 'modes_career_sheet.png'))
                await pg.evaluate("(()=>{const g=window.__twe;g.hud.openSheet('sandbox');})()"); await pg.screenshot(path=str(OUT / 'modes_sandbox_sheet.png'))
                await pg.evaluate("(()=>{const g=window.__twe;document.getElementById('modeSheet').classList.remove('on');g.setMode('career',{def:g.M.careerDef('sc_agility')});g.step(20);})()"); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'modes_career_run.png'))
                await pg.evaluate("(()=>{const g=window.__twe;g.setMode('journey',{def:{...g.M.JOURNEYS.cockatoo,species:'cockatoo'}});g.step(90);})()"); await pg.evaluate(RENDER); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'modes_journey.png'))
                await pg.evaluate("(()=>{const g=window.__twe;g.setMode('discovery');g.step(30);g.hud.renderProgress&&g.hud.renderProgress();})()"); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'modes_discovery.png'))
                await pg.evaluate("(()=>{const g=window.__twe;g.setMode('free');document.getElementById('summary').classList.remove('on');})()")
                jsz = (OUT / 'modes_journey.png').stat().st_size; record(f'the Scenic Journey screenshot shows the park (not an empty frame): {jsz // 1024} KB', jsz > 150 * 1024, jsz)
                # ---- Phase 9: polish and optimisation
                p9 = await pg.evaluate(PH9_JS)
                if p9.get('err'): record('Phase 9 checks ran without errors', False, p9['err'])
                T9 = p9.get('tips', {}); record(f"tip cards: one for the animal ({T9.get('animal', ['', ''])[1]}) and one for the mode ({T9.get('mode', ['', ''])[1]}), each shown once; Got it closes; Show tips again brings them back; No more tips turns them off", T9.get('animal', [0])[0] and T9.get('mode', [0])[0] and T9.get('closes') and T9.get('once') and T9.get('replay') and T9.get('off'), T9)
                record('sound captions for important sounds the player did not make (with subtitles on), rate-limited, and none with subtitles off', all(p9.get('cues', {}).values()) and len(p9.get('cues', {})) == 3, p9.get('cues'))
                TS = p9.get('textSize', {}); record(f"text size: Larger makes prompt text {TS.get('larger')} px (Normal {TS.get('normal')} px)", TS.get('normal') == 14 and abs((TS.get('larger') or 0) - 18.2) < 0.3, TS)
                record('reduced motion holds the cinematic camera steady (no orbiting drift)', p9.get('reduced', {}).get('orbitStill'), p9.get('reduced'))
                SC = p9.get('scene', {}); record(f"scene optimisations: blossom drawn with {SC.get('blossomTris')}-triangle flowers, bridges merged into {SC.get('bridgeMeshes')} meshes, the camp roost hidden from far away and shown close by", SC.get('blossomTris') == 20 and 0 < SC.get('bridgeMeshes', 99) <= 4 and SC.get('campFar') is False and SC.get('campNear') is True, SC)
                FS = p9.get('farSync', {}); record('far-away AI ducks, ibis, kookaburras and cockatoos keep animating (each model stays on its animal; before Phase 9 all but the first of each froze beyond about 110 m)', all(max(v or [0]) < 0.05 for v in FS.values()) and p9.get('shadowsFar'), [FS, p9.get('shadowsFar')])
                LD = p9.get('landing', {}); record(f"landing and take-off: the pose cross-fades, the camera eases, and {LD.get('leaves')} leaves fall when landing in a crown", LD.get('state') == 'perch' and LD.get('xfTake') and LD.get('xfLand') and LD.get('xfDone') and LD.get('ease') and (LD.get('leaves') or 0) > 0, LD)
                record('no invalid camera or animal positions during the whole desktop run, and the guard repairs one if it happens', p9.get('guards') == {'cameraFixes': 0, 'positionFixes': 0} and p9.get('guardWorks'), [p9.get('guards'), p9.get('guardWorks')])
                # ---- Phase 10: animal vision (flying-fox)
                pv = await pg.evaluate(VISION_JS)
                if pv.get('err'): record('Phase 10 vision checks ran without errors', False, pv['err'])
                NV, DV, BV = pv.get('night', {}), pv.get('day', {}), pv.get('button', {})
                no, nn = NV.get('off', {}), NV.get('on', {})
                record(f"flying-fox vision at night: colour falls from {no.get('sat')} to {nn.get('sat')} (rods give one channel), brightness {no.get('lum')} to {nn.get('lum')}", NV.get('filtered') and NV.get('nightLevel', 0) > 0.9 and (nn.get('sat') or 1) < 0.2 and (nn.get('sat') or 1) < 0.5 * (no.get('sat') or 0) and (nn.get('lum') or 0) >= 0.95 * (no.get('lum') or 1), NV)
                do, dn = DV.get('off', {}), DV.get('on', {})
                record(f"flying-fox vision by day: two cone types mute the colour ({do.get('sat')} to {dn.get('sat')}) without removing it", DV.get('nightLevel', 1) < 0.1 and 0.04 < (dn.get('sat') or 0) < 0.85 * (do.get('sat') or 0), DV)
                record('flying-fox vision: the Vision button shows for the flying-fox and toggles (aria-pressed), the first use explains it as a game visualisation, and G switches it off', BV.get('shown') and BV.get('pressedOff') == 'false' and BV.get('pressedOn') == 'true' and pv.get('note') and pv.get('keyOff'), [BV, pv.get('note'), pv.get('keyOff')])
                record('the scent glow of trees in flower is drawn in colour on top of the filtered view', NV.get('overlay') == 1, NV.get('overlay'))
                record('animals without a vision view: no Vision button and an unfiltered frame, even with the setting on', pv.get('other') == {'hidden': True, 'filtered': False}, pv.get('other'))
                await pg.evaluate("(()=>{const g=window.__twe,S=g.save.settings;g.setSpecies('flyingfox',{quiet:true});S.time='dusk';g.setMode('free');g.applyModeRules();S.vision=true;g.step(30);g.W.render(0);})()"); await pg.screenshot(path=str(OUT / 'vision_flyingfox.png'))
                await pg.evaluate("(()=>{const g=window.__twe,S=g.save.settings;S.vision=false;S.time=null;g.setSpecies('cockatoo',{quiet:true});g.setMode('free');document.getElementById('summary').classList.remove('on');})()")
                # ---- Phase 10: Free Roam autopilot and the riverfront
                ap = await pg.evaluate(AUTO_JS)
                if ap.get('err'): record('Phase 10 autopilot and riverfront checks ran without errors', False, ap['err'])
                AC, AF, AP, AI, AT, RF = (ap.get(k, {}) for k in ('cockatoo', 'flyingfox', 'possumDay', 'ibisNight', 'takeover', 'riverfront'))
                record(f"autopilot, cockatoo: on its own for 60 s it fed {AC.get('feeds')} times and flew {AC.get('path')} m ({', '.join(AC.get('acts', [])[:5])})", AC.get('started') and AC.get('stillOn') and (AC.get('feeds') or 0) >= 1 and (AC.get('path') or 0) > 60 and len(AC.get('acts', [])) >= 3, AC)
                record(f"autopilot, flying-fox at dusk: skims the river for a drink, then heads for food ({', '.join(AF.get('acts', [])[:4])})", AF.get('stillOn') and AF.get('skimmed') and (AF.get('path') or 0) > 60, AF)
                record('autopilot, possum at midday: asleep in a hollow; ibis at night: roosting in the colony tree', AP.get('denned') and AI.get('tree') == AI.get('roostTree'), [AP.get('acts'), AI.get('acts'), AI.get('tree'), AI.get('roostTree')])
                record('autopilot: the Auto button and O switch it on, the status card says what the animal is doing, the camera and Vision keep it on, steering or an action takes over, and it switches off (and hides) outside Free Roam, Sandbox and Discovery', all(AT.get(k) for k in ('button', 'on', 'status', 'keptOnCameraAndVision', 'steerTakesOver', 'keyO', 'actionTakesOver', 'offInCareer')), AT)
                record(f"riverfront: the map continues east to the city ({RF.get('meshes')} meshes), the ground meets the park's terrain without a step ({RF.get('seam')} m), the museum's roof stands {RF.get('museumRoof')} m up, and the places are named without naming them", (RF.get('meshes') or 0) >= 15 and float(RF.get('seam') or 9) < 0.5 and (RF.get('groundEast') or 0) > 0 and (RF.get('museumRoof') or 0) > 20 and RF.get('placeMuseum') == 'The white lattice on the river' and RF.get('placeCity') == 'The city by the river', RF)
                daily_fp['medium'] = await pg.evaluate(DAILY_FP_JS)
                bundle = await pg.evaluate("fetch('../parramatta-park-v3/js/vendor/three-bundle.min.js').then(r=>r.text()).then(t=>t.includes('static{'))")
                record('Safari 15 compatibility: the 3D engine has no class static blocks (needed Safari 16.4)', not bundle, bundle)
                await ctx.close()
            except Exception: record('desktop suite crashed', False, traceback.format_exc()[-900:])
            # ---------------------------------------------------- save migration from an older schema
            if os.environ.get('TWE_DESKTOP_ONLY'): await br.close(); raise SystemExit(print(f"{sum(r['ok'] for r in results)}/{len(results)} passed (desktop only)"))
            try:
                ctx, pg = await page(br, viewport={'width': 900, 'height': 560})
                await pg.goto(f'{base}/through-wild-eyes-v3/?fallback=1')
                await pg.evaluate("localStorage.setItem('twe-v3-save', JSON.stringify({current:'flyingfox', settings:{assist:false}, species:{flyingfox:{flights:3}}}))")
                await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1&q=low'); await pg.wait_for_function('window.TWE.started===true', timeout=180000)
                m = await pg.evaluate("(()=>{const s=window.__twe.save;return [s.schema,s.current,s.settings.assist,s.settings.weather,s.species.flyingfox.flights,typeof s.species.flyingfox.records,typeof s.species.flyingfox.stats]})()")
                record('save migration: an unversioned save upgrades to schema 5 and keeps its data', m == [5, 'flyingfox', False, 'changing', 3, 'object', 'object'], m)
                await pg.goto(f'{base}/through-wild-eyes-v3/?fallback=1')          # leave the running game first (it saves on exit)
                await pg.evaluate("localStorage.setItem('twe-v3-save', JSON.stringify({schema:2,current:'cockatoo',settings:{meters:true,assist:true},species:{cockatoo:{flights:5,records:{},skills:{},discoveries:['ogh']}}}))")
                await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1&q=low'); await pg.wait_for_function('window.TWE.started===true', timeout=180000)
                m2 = await pg.evaluate("(()=>{const s=window.__twe.save;return [s.schema,s.settings.freeNeeds,'meters' in s.settings,s.settings.intensity,s.species.cockatoo.flights,s.species.cockatoo.discoveries[0],s.species.cockatoo.stats.feeds,window.__twe.needs.level]})()")
                record('save migration 2→5: "show energy" becomes relaxed Free Roam needs; progress kept', m2 == [5, True, False, 'normal', 5, 'ogh', 0, 'relaxed'], m2)
                await pg.goto(f'{base}/through-wild-eyes-v3/?fallback=1')
                await pg.evaluate("localStorage.setItem('twe-v3-save', JSON.stringify({schema:3,current:'flyingfox',settings:{freeNeeds:false,intensity:'normal'},species:{flyingfox:{flights:9,records:{},skills:{flight:7},discoveries:['camp'],stats:{feeds:4,drinks:1,closeCalls:0,pollinated:3},story:{ff_first_night:{done:true,best:300}}}}}))")
                await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1&q=low'); await pg.wait_for_function('window.TWE.started===true', timeout=180000)
                m3 = await pg.evaluate("(()=>{const s=window.__twe.save,r=s.species.flyingfox;return [s.schema,Array.isArray(s.codex),r.life.gen,r.life.chapter,r.life.done.length,r.flights,r.skills.flight,r.stats.pollinated,r.stats.perches,Array.isArray(r.stats.roofs)]})()")
                record('save migration 3→5: adds Life Story, field notes and mastery counters without losing progress', m3 == [5, True, 1, 0, 0, 9, 7, 3, 0, True], m3)
                m4 = []
                for w in ['calm', 'windy']:
                    await pg.goto(f'{base}/through-wild-eyes-v3/?fallback=1')
                    await pg.evaluate("(w)=>localStorage.setItem('twe-v3-save', JSON.stringify({schema:4,current:'cockatoo',settings:{weather:w,intensity:'normal'},species:{cockatoo:{flights:2,records:{},skills:{},discoveries:[],stats:{feeds:1},life:{gen:2,chapter:1,done:['c1']}}},codex:['sc_screech']}))", w)
                    await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1&q=low'); await pg.wait_for_function('window.TWE.started===true', timeout=180000)
                    m4.append(await pg.evaluate("(()=>{const s=window.__twe.save,r=s.species.cockatoo;return [s.schema,s.settings.weather,r.life.gen,r.stats.feeds,r.stats.campLifts,s.codex.includes('sc_screech'),document.querySelector('#qWeather option[value=changing]')!==null]})()"))
                record('save migration 4→5: the old default "calm" becomes "changing" (storms roll in), a chosen "windy" stays; progress kept', m4 == [[5, 'changing', 2, 1, 0, True, True], [5, 'windy', 2, 1, 0, True, True]], m4)
                await ctx.close()
            except Exception: record('migration crashed', False, traceback.format_exc()[-600:])
            # ---------------------------------------------------- mobile (simulated)
            for name, vp in [('portrait', {'width': 390, 'height': 844}), ('landscape', {'width': 844, 'height': 390})]:
                try:
                    ctx, pg = await page(br, viewport=vp, is_mobile=True, has_touch=True, device_scale_factor=2)
                    dt, ok = await boot(pg, base, 'autostart=1&species=cockatoo')
                    preset = await pg.evaluate('window.__twe.presetName'); await pg.evaluate(FREEZE); await pg.evaluate(RENDER)
                    boxes = await pg.evaluate("""['status','topR','acts','prompt'].map(id=>{const el=document.getElementById(id);const b=el.getBoundingClientRect();return {id,l:b.left,t:b.top,r:b.right,b:b.bottom,vis:getComputedStyle(el).display!=='none'}})""")
                    inside = all(b['l'] >= -1 and b['t'] >= -1 and b['r'] <= vp['width'] + 1 and b['b'] <= vp['height'] + 1 for b in boxes if b['vis'])
                    def ov(a, b): return not (a['r'] <= b['l'] or b['r'] <= a['l'] or a['b'] <= b['t'] or b['b'] <= a['t'])
                    main = [b for b in boxes if b['id'] in ('status', 'topR', 'acts')]
                    overlap = any(ov(main[i], main[j]) for i in range(3) for j in range(i + 1, 3))
                    big = await pg.evaluate("(()=>{const b=document.getElementById('bPrimary').getBoundingClientRect();return Math.min(b.width,b.height)})()")
                    await pg.screenshot(path=str(OUT / f'mobile_{name}.png'))
                    record(f'mobile {name} (simulated): loads, auto preset, HUD inside the screen without overlap, big touch targets', ok and preset in ('medium', 'low') and inside and not overlap and big >= 72, f'{preset}, {dt:.1f}s, primary {big}px, overlap={overlap}')
                    if name == 'portrait':
                        # FLAP button: press and hold with touch → take off and fly; stick steers
                        await pg.dispatch_event('#bPrimary', 'pointerdown', {'pointerId': 7, 'pointerType': 'touch', 'isPrimary': True})
                        await pg.evaluate('window.__twe.step(40)')
                        await pg.dispatch_event('#bPrimary', 'pointerup', {'pointerId': 7, 'pointerType': 'touch', 'isPrimary': True})
                        y0 = await pg.evaluate('window.__twe.animal.yaw')
                        cv = pg.locator('#c'); await cv.dispatch_event('pointerdown', {'pointerId': 3, 'pointerType': 'touch', 'clientX': 90, 'clientY': 700, 'isPrimary': False, 'button': 0})
                        await cv.dispatch_event('pointermove', {'pointerId': 3, 'pointerType': 'touch', 'clientX': 140, 'clientY': 700, 'isPrimary': False})
                        await pg.evaluate('window.__twe.step(30)'); await cv.dispatch_event('pointerup', {'pointerId': 3, 'pointerType': 'touch', 'clientX': 140, 'clientY': 700})
                        s = await pg.evaluate('[window.__twe.animal.state, window.__twe.animal.yaw]')
                        record('touch (simulated): hold the FLAP button to take off, left stick banks the bird', s[0] in ('fly', 'approach') and s[1] < y0 - 0.2, [round(y0, 2), s])
                        await pg.evaluate("document.body.classList.add('lefty')"); lb = await pg.evaluate("document.getElementById('bPrimary').getBoundingClientRect().left")
                        record('left-handed layout moves the action buttons to the left', lb < 120, lb)
                    await ctx.close()
                except Exception: record(f'mobile {name} crashed', False, traceback.format_exc()[-600:])
            try:   # older iPad (iPadOS 15 Safari reports itself as a Mac with touch): starts on Low
                ctx, pg = await page(br, viewport={'width': 768, 'height': 1024}, user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15', has_touch=True, is_mobile=False, device_scale_factor=2)
                dt, ok = await boot(pg, base, 'autostart=1&species=flyingfox'); pr = await pg.evaluate('[window.__twe.presetName, window.__twe.camp.N, window.__twe.flock.birds.length]')
                await pg.evaluate(FREEZE); await pg.evaluate(RENDER); await pg.screenshot(path=str(OUT / 'ipad_safari15_ua.png'))
                record('iPadOS 15 Safari user agent starts on Low with a lighter camp and flock (emulated, not a real iPad)', ok and pr[0] == 'low' and pr[1] <= 350 and pr[2] <= 2, pr); await ctx.close()
            except Exception: record('ipad check crashed', False, traceback.format_exc()[-400:])
            # ---------------------------------------------------- graphics presets
            for q in ['low', 'high']:
                try:
                    ctx, pg = await page(br, viewport={'width': 1000, 'height': 620}); dt, ok = await boot(pg, base, f'autostart=1&q={q}')
                    n = await pg.evaluate('[window.__twe.presetName, window.__twe.flock.birds.length]'); record(f'graphics preset {q}', ok and n[0] == q, f'{dt:.1f}s, AI cockatoos {n[1]}')
                    if ok: daily_fp[q] = await pg.evaluate(DAILY_FP_JS)
                    await ctx.close()
                except Exception: record(f'preset {q} crashed', False, traceback.format_exc()[-400:])
            if 'medium' in daily_fp: record('Daily Challenge targets and medal times are the same on Low, Medium and High (6 sample days)', all(daily_fp.get(q) == daily_fp['medium'] for q in ['low', 'high']), {q: (daily_fp.get(q) or '')[:160] for q in daily_fp})
            # ---------------------------------------------------- loading failures, no WebGL, offline
            try:
                ctx, pg = await page(br, viewport={'width': 900, 'height': 560}); hits = {'n': 0}
                async def flaky(route):
                    hits['n'] += 1; await (route.abort() if hits['n'] == 1 else route.continue_())
                await pg.route('**/parramatta-park-v3/data/trees.json*', flaky)
                dt, ok = await boot(pg, base, 'autostart=1&q=low'); record('shared asset retried after a transient failure', ok and hits['n'] >= 2, f'{hits["n"]} requests'); await ctx.close()
                ctx, pg = await page(br, viewport={'width': 900, 'height': 560}); await pg.route('**/parramatta-park-v3/data/terrain_slice.bin*', lambda r: r.abort())
                await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1'); await pg.wait_for_function('window.TWE.failed===true', timeout=120000)
                vis = await pg.evaluate("[!document.getElementById('ldRetry').hidden,!document.getElementById('ldLow').hidden,document.getElementById('ldStatus').textContent]")
                await pg.click('#ldMap'); fb = await pg.is_visible('#fallback'); await pg.screenshot(path=str(OUT / 'load_failure.png'))
                record('permanent failure: error with Retry, Low quality and 2D map (no endless spinner)', vis[0] and vis[1] and fb, vis); await ctx.close()
                # Phase 9: a download that stalls brings up Retry and Low quality (the 20 s watchdog), and a missing game module ends on the failure screen with a plain-language hint
                ctx, pg = await page(br, viewport={'width': 900, 'height': 560})
                async def stall(route):
                    try: await asyncio.sleep(70); await route.continue_()
                    except Exception: pass                        # the page is closed by then
                await pg.route('**/parramatta-park-v3/data/terrain_slice.bin*', stall); t0 = time.time()
                await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1&q=low'); await pg.wait_for_function("!document.getElementById('ldRetry').hidden", timeout=60000)
                st = await pg.evaluate("[document.getElementById('ldStatus').textContent, !document.getElementById('ldLow').hidden]"); await pg.screenshot(path=str(OUT / 'load_stalled.png'))
                record(f'a stalled download brings up Retry and Low quality after {time.time() - t0:.0f} s (no endless spinner)', 'slow' in st[0] and st[1], st); await ctx.close()
                ctx, pg = await page(br, viewport={'width': 900, 'height': 560}); await pg.route('**/through-wild-eyes-v3/js/modes.js*', lambda r: r.abort())
                await pg.goto(f'{base}/through-wild-eyes-v3/?autostart=1'); await pg.wait_for_function('window.TWE.failed===true', timeout=60000)
                fm = await pg.evaluate("[document.getElementById('ldHint').textContent, !document.getElementById('ldRetry').hidden, document.getElementById('ldDetail').textContent.startsWith('Details:')]")
                record('a game file that fails to download ends on the failure screen with a plain-language hint, Retry and the technical details', len(fm[0]) > 40 and fm[1] and fm[2], fm); await ctx.close()
                errors[:] = [e for e in errors if 'terrain_slice' not in e and 'Could not load' not in e and 'ERR_FAILED' not in e and 'trees.json' not in e and 'modes.js' not in e and 'dynamically imported' not in e]
                ctx, pg = await page(br, viewport={'width': 600, 'height': 800})
                await pg.add_init_script("HTMLCanvasElement.prototype.getContext=(function(o){return function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)}})(HTMLCanvasElement.prototype.getContext)")
                await pg.goto(f'{base}/through-wild-eyes-v3/'); await pg.wait_for_selector('#fallback.on', timeout=20000); await asyncio.sleep(1.5)
                svg = await pg.locator('#fallback svg').count(); await pg.screenshot(path=str(OUT / 'no_webgl.png'), full_page=True)
                record('no WebGL: accessible 2D park map with the camp and both animals described', svg == 1, f'map {svg}'); await ctx.close()
            except Exception: record('failure tests crashed', False, traceback.format_exc()[-600:])
            # ---------------------------------------------------- builds never mix: every import between this game's modules is versioned
            try:
                ctx, pg = await page(br, viewport={'width': 900, 'height': 560}); await pg.goto(f'{base}/through-wild-eyes-v3/?fallback=1')
                st = await pg.evaluate(r"""(async()=>{const m=await (await fetch('manifest.json',{cache:'no-store'})).json();const bad=[];let n=0;
                  for(const f of m.files.filter(f=>f.endsWith('.js'))){const t=await (await fetch(f,{cache:'no-store'})).text();
                    for(const x of t.matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+?\.js[^'"]*)['"]/g)){if(x[1].includes('parramatta-park-v3'))continue;n++;if(!x[1].endsWith('?v='+m.build))bad.push(f+': '+x[1]);}}
                  const idx=await (await fetch('index.html',{cache:'no-store'})).text();return {n,bad:bad.slice(0,5),index:idx.includes("var BUILD='"+m.build+"'")}})()""")
                record('versioned modules: every import between this game\'s own files carries the build id, so caches cannot mix two builds', st['n'] > 40 and not st['bad'] and st['index'], st)
                await ctx.close()
            except Exception: record('module versioning check crashed', False, traceback.format_exc()[-400:])
            if A.browser == 'chromium':
                try:
                    ctx, pg = await page(br, viewport={'width': 900, 'height': 560}); dt, ok = await boot(pg, base, 'autostart=1&q=low')
                    await pg.wait_for_function("navigator.serviceWorker.controller !== null || navigator.serviceWorker.ready.then(()=>true)", timeout=60000)
                    await pg.evaluate("navigator.serviceWorker.ready"); await asyncio.sleep(20)
                    await pg.reload(); await pg.wait_for_function('window.TWE.started===true', timeout=180000); await asyncio.sleep(2)
                    await ctx.set_offline(True); await pg.reload(); await pg.wait_for_function('window.TWE && (window.TWE.started || window.TWE.failed)', timeout=180000)
                    ok2 = await pg.evaluate('window.TWE.started===true'); record('offline: restarts from the cache with the network disabled', ok2, await pg.evaluate("document.getElementById('ldDetail').textContent")); await ctx.close()
                except Exception: record('offline test crashed', False, traceback.format_exc()[-400:])
                try:
                    ctx, pg = await page(br, viewport={'width': 900, 'height': 560}); dt, ok = await boot(pg, base, 'autostart=1&q=low')
                    await pg.evaluate("navigator.serviceWorker.ready"); await asyncio.sleep(8)
                    n = await pg.evaluate("""(async()=>{const m=await (await fetch('manifest.json',{cache:'no-store'})).json();const ks=(await caches.keys()).filter(k=>k.startsWith('twe-v3-'));let n=0;
                      for(const k of ks){const c=await caches.open(k);for(const f of m.files.filter(f=>f.endsWith('.js'))){await c.put(f,new Response('export const stale = true; throw new Error("stale module from an older build");',{headers:{'content-type':'text/javascript'}}));n++;}}return n})()""")
                    await pg.goto(f'{base}/through-wild-eyes-v3/?v=fresh-link&autostart=1&q=low'); await pg.wait_for_function('window.TWE && (window.TWE.started || window.TWE.failed)', timeout=180000)
                    ok2 = await pg.evaluate('window.TWE.started===true')
                    record('an older build left in the offline cache cannot break a new one (stale copies of every module planted, game still starts)', n > 10 and ok2, [n, await pg.evaluate("document.getElementById('ldDetail').textContent")]); await ctx.close()
                    errors[:] = [e for e in errors if 'stale module' not in e]
                except Exception: record('stale cache test crashed', False, traceback.format_exc()[-400:])
            await br.close()
    finally:
        if srv: srv.terminate()
    errs = sorted(set(errors)); record('no unexpected console errors', not errs, errs[:6])
    (OUT / 'report.json').write_text(json.dumps({'browser': A.browser, 'results': results, 'perf': perf, 'note': 'Mobile results are device emulation, not physical devices.'}, indent=1))
    print(f"{sum(r['ok'] for r in results)}/{len(results)} passed")

asyncio.run(main())
