() => {
 const g=window.__twe, $=id=>document.getElementById(id);
 const results=[];
 const press=id=>$(id).click();
 const normal=()=>{g.hud.closeMenu();for(const sheet of document.querySelectorAll('.sheet.on'))sheet.classList.remove('on');if(g.photo)g.setPhoto(false);g.setMode('free')};
 for (const sp of ['cockatoo','flyingfox']) {
   normal();g.setSpecies(sp);g.save.settings.tips=false;
   const menu=(button,btn)=>{
      if(!g.paused)press('bMenu');press(button);if(btn)document.querySelector(btn).click();
   };
   const trial=(expect,f)=>{
    try{
     normal(); f();tick(7);
     const ok=expect===g.mode&&!g.paused&&Number.isFinite(g.animal.pos.x)&&!g.nanFixes;
     results.push([sp,expect,ok,ok?(g.run?.def.id||g.story?.def.id||g.animal.state):[g.mode,g.paused]]);
    }catch(e){results.push([sp,expect,false,e.stack.slice(0,220)])}
   };
   for(const [m,control] of Object.entries({free:'mFree',story:'mStory',survival:'mSurv',life:'mLife',lab:'mLab',discovery:'mDisc',journey:'mJourney',sandbox:'mSandbox'}))
     trial(m,()=>menu(control,({journey:'#journeyGo',sandbox:'#sbGo'})[m]));
   for(let i=0;i<3;i++)trial('career',()=>{menu('mCareer');document.querySelectorAll('[data-go]')[i].click()});
   if(sp==='flyingfox'){
    trial('daily',()=>menu('mDaily','#dailyGo'));
    trial('river',()=>menu('mRiver'));
   }
   trial('tour',()=>menu('mTour'));
   normal();
 }
 return results;
}
