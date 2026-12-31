// Run against a served checkout, once per revision. No debug hooks in the game.
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const fs = require('node:fs');
const [origin='http://127.0.0.1:8751', out='shots/new', only=''] = process.argv.slice(2);
const url=origin+'/through-wild-eyes-visual-overhaul/';
async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    fs.mkdirSync(out,{recursive:true});
    const page=await browser.newPage({serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if (m.type()==='error') errors.push(m.text())});
    await page.route(url,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Wildlife rig test</title>'}));
    await page.goto(url);
    await page.evaluate(async()=>{
      const {build}=await (await fetch('manifest.json')).json();
      const T=await import('../parramatta-park-v3/js/vendor/three-bundle.min.js');
      const {portrait,prepareSkins}=await import('./js/portrait.js?v='+build);
      const skins=await prepareSkins('./');
      if(!skins.flyingfox||!skins.cockatoo) throw Error('Missing skins');
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      const camera=new T.PerspectiveCamera(30,1,.003,12);
      const scene=new T.Scene();
      const branch=new T.Mesh(new T.CylinderGeometry(.036,.036,2,56),new T.MeshStandardMaterial({color:0x745c42}));
      branch.rotation.z=Math.PI/2;
      scene.add(branch,new T.HemisphereLight(0xffffff,0x9098aa,1.7));
      const light=new T.DirectionalLight(0xffedd4,2); light.position.set(2,4,-3); scene.add(light);
      const v=new T.Vector3();
      const make=(id,low=false)=>portrait(scene,{id},low?null:skins);
      const pose=(m,id,mode,i,extra={})=>{
        const rest=mode!=='fly';
        const s={dt:1/60,time:i/60,mode,rest,flapping:false,spread:rest?0:1,
          speed:rest?0:id==='cockatoo'?13.5:6.7,wind:1,roll:0,pitch:0,first:false,call:0,
          feed:0,chew:0,look:0,walk:0,flare:0,climb:0,crawl:0,position:v,yaw:0,eta:Infinity,flip:0,
          contact:mode==='perch'||mode==='hang'?{radius:.036,heading:0,slope:0}:null,...extra};
        m.pose(s);
      };
      const draw=({id,mode,eye,focus,extra={},night=0,frames=54,low=false,width=960,height=760})=>{
        const m=make(id,low);
        for(let i=1;i<=frames;i++)pose(m,id,mode,i,extra);
        branch.visible=mode==='perch'||mode==='hang';
        branch.position.y=id==='cockatoo'?-.036:.036;
        scene.userData.coat.uniforms.skyPhase.value=night;
        scene.background=new T.Color(night===2?0x192338:mode==='fly'?0x8bbada:0x455f58);
        camera.aspect=width/height; camera.updateProjectionMatrix();
        camera.position.set(...eye); camera.lookAt(...focus);
        renderer.setSize(width,height); renderer.render(scene,camera);
        const pixels=renderer.domElement.toDataURL('image/png').split(',')[1];
        const stats={...renderer.info.render,skinned:!!m.skin};
        scene.remove(m.root);
        m.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
        m.skin?.skeleton.dispose();
        return {pixels,stats};
      };
      // Standalone rig reel. Drive the real pose entry at 60 Hz, output
      // at 20 Hz. The rotating test camera and cylinder are fixtures only.
      let actor;
      const movie=(id,k)=>{
        const bat=id==='flyingfox', t=k/20, perch=bat?'hang':'perch';
        if(k===0){
          if(actor)scene.remove(actor.root);
          actor=make(id);
          renderer.setSize(640,512);
          camera.aspect=640/512; camera.updateProjectionMatrix();
          for(let i=0;i<18;i++)pose(actor,id,perch,i);
          scene.background=new T.Color(0x45605d);
        }
        const step=T.MathUtils.smoothstep;
        const air=step(t,.63,1.27)*(1-step(t,2.51,3.28));
        const far=step(t,.36,.98)*(1-step(t,2.84,3.51));
        for(let j=0;j<3;j++){
          const sec=t+j/60, flying=sec>=.84&&sec<2.94;
          pose(actor,id,flying?'fly':perch,18+3*k+j,{
            call:step(sec,.04,.26)*(1-step(sec,.51,.75)),roll:.29*air*Math.sin(sec*3.2),
            flapping:flying&&sec<2.27,flare:step(sec,2.51,2.94)*(+flying),
            eta:bat&&flying&&sec>2.46?2.94-sec:Infinity,pitch:.08*air*Math.sin(4*sec)
          });
        }
        const shift=step(t,.84,1.17)*(1-step(t,2.65,2.94));
        branch.position.y=(bat?1:-1)*(.036+shift*.81);
        branch.visible=shift<1;
        scene.background.set(0x45605d).lerp(new T.Color(0x94bcda),air);
        const centre=new T.Vector3(0,bat?-.15+.15*air:.183,.02);
        const origin=bat?new T.Vector3(.725,-.19,.64):new T.Vector3(.69,.14,-.621);
        // Approach the roost from below so the branch never occludes the face.
        const path=bat?new T.Vector3(.37,-1.05,-1.77):new T.Vector3(.42,1.58,1.16);
        const direction=origin.clone().normalize().lerp(path.clone().normalize(),far).normalize();
        camera.position.copy(centre).addScaledVector(direction,T.MathUtils.lerp(origin.length(),path.length(),far));
        camera.lookAt(centre);
        renderer.render(scene,camera);
        return renderer.domElement.toDataURL('image/png').split(',')[1];
      };
      window.lab={T,scene,make,draw,pose,renderer,build,movie};
    });
    const stats={build:await page.evaluate(()=>lab.build)};
    if(only==='held'){
      // Some catalogue animals paint a canvas at construction. Use a
      // browser without changing the selection menu or enabling new stages.
      const results=await page.evaluate(async()=>{
        const {SPECIES,PLAYABLE}=await import('./js/species.js?v='+lab.build);
        const {portrait}=await import('./js/portrait.js?v='+lab.build);
        const results={build:lab.build,PLAYABLE,meshes:{}};
        for(const id of ['duck','ibis','possum','waterdragon','kookaburra']){
          const m=portrait(lab.scene,SPECIES[id],null);
          for(let i=1;i<=60;i++)lab.pose(m,id,'ground',i,{paddle:0,walk:.2});
          m.root.updateMatrixWorld(true);
          let meshes=0;
          m.root.traverse(o=>{
            if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(id+' transform');
            if(o.isMesh){
              if(!o.geometry.getAttribute('position').array.every(Number.isFinite))throw Error(id+' vertices');
              meshes++;
            }
          });
          if(!meshes)throw Error(id+' empty');
          results.meshes[id]=meshes;
          lab.scene.remove(m.root);
        }
        return results;
      });
      if(errors.length)throw Error(errors.join('\n'));
      require('node:assert/strict').deepEqual(results.PLAYABLE,['cockatoo','flyingfox']);
      console.log(JSON.stringify(results,null,2));
      return;
    }
    if(['motion','motion-flyingfox','motion-cockatoo'].includes(only)){
      for(const id of ['cockatoo','flyingfox']){
        if(only!=='motion' && only!=='motion-'+id)continue;
        for(let k=0;k<76;k++){
          const pixels=await page.evaluate(([name,i])=>lab.movie(name,i),[id,k]);
          fs.writeFileSync(out+'/'+id+'-'+String(k).padStart(3,'0')+'.png',Buffer.from(pixels,'base64'));
          if(k%10===0)console.log(id,k,new Date().toISOString());
        }
      }
      if(errors.length)throw Error(errors.join('\n'));
      return;
    }
    if(only==='sleep'){
      const {pixels,stats:cost}=await page.evaluate(()=>lab.draw({
        id:'flyingfox',mode:'hang',eye:[.30,-.2,.92],focus:[0,-.16,0],
        extra:{dayRoost:true,resting:true},frames:255
      }));
      if(errors.length)throw Error(errors.join('\n'));
      fs.writeFileSync(out+'/flyingfox-sleep.png',Buffer.from(pixels,'base64'));
      fs.writeFileSync(out+'/sleep.json',JSON.stringify({build:stats.build,...cost},null,2));
      return;
    }
    for(const [id,views] of Object.entries({
      cockatoo:{
        perch:['perch',[.69,.33,-.57],[0,.186,.039]],
        display:['perch',[.52,.34,-.337],[0,.324,-.055],{call:1}],
        side:['perch',[.94,.25,.12],[0,.16,.049]],
        feed:['perch',[.67,.23,-.47],[0,.18,-.035],{feed:1,foodKind:'gumnut'}],
        walk:['ground',[.71,.17,-.51],[0,.136,.053],{walk:.8}],
        glide:['fly',[.26,1.51,1.12],[0,.16,.036]],
        bank:['fly',[.42,1.44,1.21],[0,.16,.04],{roll:-.46,flapping:true}],
        ventral:['fly',[.12,-.94,-1.33],[0,.16,.04],{flare:.9}],
        night:['perch',[.76,.36,-.42],[0,.17,.048],{},2],
      },
      flyingfox:{
        hang:['hang',[.79,-.29,.59],[0,-.158,.01]],
        front:['hang',[.18,-.24,.94],[0,-.158,0]],
        face:['hang',[.34,-.346,.246],[0,-.30,.02],{call:.63}],
        feed:['hang',[.44,-.37,.42],[0,-.255,.02],{chew:1,foodKind:'fig'}],
        night:['hang',[.53,-.27,.79],[0,-.16,0],{},2],
        glide:['fly',[.21,1.62,1.16],[0,0,-.04]],
        bank:['fly',[.5,1.61,1.21],[0,0,-.04],{roll:-.39,flapping:true}],
        ventral:['fly',[.18,-.85,-1.74],[0,0,-.04]],
        wrap:['hang',[.3,-.2,.92],[0,-.16,0],{dayRoost:true},0,630],
      }
    })){
      if(only&&!only.includes(id))continue;
      for(const [key,[mode,eye,focus,extra,night,frames]] of Object.entries(views)){
        const {pixels,stats:cost}=await page.evaluate(data=>lab.draw(data),{id,mode,eye,focus,extra,night,frames});
        fs.writeFileSync(out+'/'+id+'-'+key+'.png',Buffer.from(pixels,'base64'));
        stats[id+'-'+key]=cost;
      }
    }
    if(errors.length) throw Error(errors.join('\n'));
    fs.writeFileSync(out+'/portraits.json',JSON.stringify(stats,null,2));
    console.log(stats);
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1});
