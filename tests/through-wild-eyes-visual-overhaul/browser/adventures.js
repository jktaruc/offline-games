() => {
  const g=window.__twe, $=id=>document.getElementById(id);
  const click=id=>$(id).click();
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const start=(sp,id)=>{
    g.setMode('free');
    g.setSpecies(sp);
    g.save.settings.tips=false;
    g.hud.openMenu();
    click(id);
    tick(3);
  };
  window.tourCheck=sp=>{
    const phases=[];
    // The simulation-only tick skips camera recording and subtitle updates.
    // Use the actual playback loop for these assertions.
    const frame=()=>g.advance(1/30);
    try {
      start(sp,'mTour');
      frame();
      const tour=g.tour;
      assert(tour&&g.autopilot.on,'tour pilot');
      assert(tour.duration===360 && tour.facts.day.length===12,'six minute tour');
      assert(tour.flock.members.every(m=>m.a.model.root.parent===g.scene),'missing companions');
      assert(document.body.classList.contains('film') && $('tChapter').textContent===tour.film.title,'film opening');
      assert(['obj','prompt','mapWrap','acts','toast','tip'].every(id=>!$(id).getClientRects().length),'gameplay overlays in film');
      assert($('tNote').textContent===tour.note && tour.note,'opening narration');
      const time=tour.time, vision=g.vision.active();
      click('tPause');click('bVision');g.advance(1/30);
      assert(tour.hold && tour.time===time && g.vision.active()!==vision && $('bCam').disabled,'paused vision');
      click('bVision');click('tPause');g.advance(1/30);
      assert(tour.time>time && g.vision.active()===vision && !$('bCam').disabled,'resume with original vision');
      click('tPilot');tick(2);assert(!g.autopilot.on,'manual');
      assert(tour.flock.members.every(m=>!m.a.model.root.parent),'tour companions retained');
      click('tPilot');tick(2);assert(g.autopilot.on,'resume');
      const chapters=$('tScenes');
      assert(chapters.options.length===12 && !chapters.hidden,'chapter picker');
      function jump(part,kind) {
        chapters.value=String(part);
        chapters.dispatchEvent(new Event('change'));
        frame();
        assert(tour.chapter===part && tour.displayed===tour.film.day[part][0],'seek to '+part);
        assert(!tour.ready && $('tReplay').disabled,'replay crossed a jump');
        const before=g.camera.position.clone(), shot=tour.scenes.begin();
        assert(shot?.kind===kind,'expected shot '+kind);
        assert(shot.stage.root.parent===g.scene && !g.animal.model.root.visible,'on-screen cast');
        shot.end();
        assert(g.camera.position.equals(before) && g.animal.model.root.visible,'restore flight');
      }
      if(sp==='cockatoo') { jump(2,'graze'); jump(6,'preen'); jump(9,'nest'); }
      else { jump(4,'skim'); jump(9,'pup'); jump(10,'reunion'); }
      chapters.value='0'; chapters.dispatchEvent(new Event('change')); frame();
      assert(tour.chapter===0 && tour.opening>11 && !tour.scenes.begin(),'restart opening');
      // Skip the long waits between notes, retaining each chapter transition.
      for(let i=0;i<tour.facts.day.length;i++){
        tour.time=i*30;tick(3);
        assert(tour.chapter===i&&tour.note,'missing note '+i);
        phases.push(tour.chapter);
      }
      tour.time=tour.duration-.01;tick(1);
      assert(tour.ended&&$('summary').classList.contains('on'),'tour result');
      click('sumAgain');tick(3);assert(g.tour!==tour&&g.autopilot.on,'repeat');
      click('tExit');tick(2);assert(g.mode==='free'&&!g.autopilot.on,'exit');
      start(sp,'mTour');
      g.tour.time=g.tour.duration-.01;tick(1);
      $('sumBody').querySelector('.nextFilm').click();frame();
      assert(g.tour && g.autopilot.on && g.animal.species.id!==sp && g.tour.species===g.animal.species.id,'next film');
      assert($('tNote').textContent===g.tour.film.day[0][0] && document.querySelectorAll('#tCompany').length===1,'next narration');
      g.tour.time=g.tour.duration-.01;tick(1);
      $('sumBody').querySelector('.followAnimal').click();tick(3);
      assert(!g.tour&&g.mode==='free'&&g.autopilot.on&&!$('summary').classList.contains('on'),'continue');
      g.setAutopilot(false);
      return {sp,phases,retry:true,exit:true,continue:true,passed:true};
    }catch(e){return {sp,phases,passed:false,error:e.stack.slice(0,180)}}
  };
  window.riverCheck=()=>{
    const states=[];
    try {
      start('flyingfox','mRiver');
      const a=g.animal,d=g.dusk;
      const check=id=>{states.push(d.step);assert(d.step===id,'expected '+id)};
      check('leave');g.onAction('primary-down');tick(30);check('scent');
      click('bSense');tick(4);
      for(const step of ['nectar','carry']){
        check(step);a.placeOnSite(d.site);tick(4);click('bLand');tick(96);
      }
      const through=p=>{
        a.state='fly';a.site=null;a.pos.set(p.x,Math.max(p.y,g.env.waterLevel+30),p.z);
        a.speed=10;a.vy=0;tick(3);
      };
      check('bend');
      for(let i=0;i<14&&d.step==='bend';i++)through(d.point());
      check('city');through(d.city);check('home');
      for(let i=0;i<8&&d.back.length;i++)through(d.point());
      a.placeOnSite(d.home);tick(5);
      assert(!g.story&&g.rec().story.dusk?.done,'river result');
      const summary=$('sumBody').querySelector('h2').innerText;
      click('sumAgain');tick(2);assert(g.dusk&&g.dusk!==d,'retry');
      g.hud.openMenu();click('mFree');tick(3);
      assert(g.mode==='free'&&!g.dusk&&g.rec().story.dusk.done,'exit');
      return {states,summary,passed:true};
    }catch(e){return {states,passed:false,error:e.stack.slice(0,180)}}
  };
}
