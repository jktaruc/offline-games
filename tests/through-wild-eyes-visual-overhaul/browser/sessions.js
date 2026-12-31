() => {
  const g=window.__twe, $=id=>document.getElementById(id);
  const click=id=>$(id).click();
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const go=id=>{click('bMenu');assert(g.paused,'pause');click(id)};
  const steer=()=>{
    g.input.stick.id=77;g.input.stick.x=.8;tick(3);
    g.input.stick.id=null;g.input.stick.x=0;
  };
  // The course tests isolate scoring and the end screens by positioning the
  // player at successive objectives. These times are not player benchmarks.
  window.checkSession=(sp,task)=>{
    const checks=[];
    try {
      if(g.paused)g.hud.closeMenu();
      g.setMode('free');g.setSpecies(sp);g.save.settings.tips=false;tick(2);
      const a=g.animal;
      if(task==='survival'){
        for(const level of ['relaxed','challenging']){
          click('bMenu');assert(g.paused,'not paused');
          $('qIntensity').value=level;$('qIntensity').onchange();click('mSurv');
          assert(g.needs.level===level,'intensity');
          g.onAction('primary-down');tick(30);
          assert(g.needs.v.food<80 && g.needs.v.water<80,'needs');
          // Force exhaustion only after checking real needs drain.
          g.exhausted();
          assert(g.rec().records.survival[level] && $('summary').classList.contains('on'),'no result');
          click('sumAgain');tick(2);
          assert(g.mode==='survival'&&g.needs.level===level&&g.needs.v.health>90,'retry');
          go('mFree');assert(!g.needs.on,'needs leaked');
          checks.push(level);
        }
      }
      if(task==='explore'){
        go('mDisc');tick(3);click('bMenu');
        assert($('discBox').innerText.trim().length>0,'empty journal');
        checks.push('journal');
        click('mSandbox');$('sbWeather').value='storm';$('sbNeeds').value='normal';click('sbGo');tick(3);
        assert(g.mode==='sandbox'&&g.needs.on&&g.sandbox.weather==='storm','sandbox');
        checks.push('sandbox');
        go('mFree');tick(3);assert(!g.needs.on && !g.eco.forced.storm,'sandbox leak');
        click('bAuto');tick(20);assert(g.autopilot.on,'autopilot inactive');
        steer();assert(!g.autopilot.on,'failed manual takeover');checks.push('auto takeover');
      }
      if(task==='scenic'){
        go('mJourney');click('journeyGo');tick(60);
        const j=g.journey;assert(j.auto,'scenic autopilot');
        steer();assert(!j.auto,'manual takeover');
        checks.push('manual takeover');
        for(const w of j.wps){
          if(w.site)a.placeOnSite(w.site);
          else {a.state='fly';a.site=null;a.pos.copy(w.p);a.speed=9;a.vy=0}
          tick(2);
        }
        assert(!g.journey&&g.rec().records.journeys[j.def.id],'journey did not finish '+j.i);
        checks.push(j.wps.length+' waypoints');click('sumFree');
      }
      if(task==='lab'){
        go('mLab');tick(3);
        for(const r of g.lab.rings){
          a.state='fly';a.site=null;a.pos.copy(r.c).addScaledVector(r.n,-.1);
          a.yaw=Math.atan2(-r.n.x,-r.n.z);a.speed=12;a.vy=0;tick(2);
        }
        const s=g.branches.siblings({tree:g.lab.goalTree,id:-1}).find(s=>s.r>=.012);
        a.placeOnSite(s);tick(2);
        const r=g.lab.result;
        assert(r&&r.hits===r.of&&g.rec().records.lab,'missed ring or goal '+r?.hits);
        checks.push(r.hits+' rings');
        click('labAgain');tick(1);assert(g.lab.active&&!g.lab.result,'restart');checks.push('restart');
        go('mFree');
      }
      if(task==='generation'){
        const old=g.rec().life.gen;
        const result=chapter(sp,5);
        assert(result.passed,'parenting '+JSON.stringify(result));
        click('sumAgain');tick(3);
        const life=g.rec().life;
        assert(life.gen===old+1&&g.story?.def.id===(sp==='cockatoo'?'c1':'f1'),'handover');
        checks.push('generation '+life.gen,g.story.def.id);
        go('mFree');assert(g.rec().life.gen===old+1,'lost generation');
      }
      if(task==='daily'){
        // Pick a repeatable perches day for the chosen animal on the current roster.
        let def;
        for(let k=1;k<=31;k++){
          const key='2026-12-'+String(k).padStart(2,'0');
          const d=g.M.dailyDef(key,['cockatoo','flyingfox']);
          if(d.species===sp && d.task==='perches'){def=d;break}
        }
        assert(def,'no matching daily');
        g.setMode('daily',{def});tick(2);
        const route=g.run.cps.map(c=>c.p);
        for(const p of route){
          const tree=g.env.trees.findIndex(t=>t.x===p.x&&t.z===p.z);
          const site=g.branches.siblings({tree,id:-1}).find(s=>s.r>=.012);
          assert(site,'missing daily branch');a.placeOnSite(site);tick(4);
        }
        const r=g.save.daily?.[def.daily];
        assert(!g.run&&r?.medal,'no daily result');
        checks.push(def.daily,route.length+' trees');
        click('sumAgain');tick(3);
        assert(g.run.def.seed===def.seed,'daily changed');
        go('mFree');assert(g.save.daily[def.daily].medal===r.medal,'daily reward lost');
        checks.push('retry and leave');
      }
      assert(checks.length && !g.nanFixes,'incomplete or invalid positions');
      return {sp,task,checks,passed:true};
    }catch(e){return {sp,task,checks,passed:false,error:e.stack.slice(0,230)}}
  };
}
