import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {meadow,blob,makeHalo} from './meadow.js';
const P=Math.PI,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s);
function feather(scene,x,s,y){
 const g=new T.Group();scene.add(g);
 const shape=new T.Shape();
 shape.moveTo(0,-.35);shape.bezierCurveTo(-.36,-.1,-.18,.32,.15,.53);shape.quadraticCurveTo(.31,.34,.18,.09);
 shape.lineTo(.06,.043);shape.lineTo(.17,.03);shape.quadraticCurveTo(.17,-.21,0,-.35);
 const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.027,bevelThickness:.02,bevelSize:.018,bevelSegments:3}),new T.MeshStandardMaterial({color:0xffb300,emissive:0xbe5000,emissiveIntensity:.7}));
 g.add(m);const shaft=new T.Mesh(new T.CylinderGeometry(.008,.025,.72,8),new T.MeshBasicMaterial({color:0xffffcc}));shaft.position.set(.038,-.086,.052);shaft.rotation.z=-.23;g.add(shaft);m.rotation.z=-.06;
 makeHalo(g,0,.1,0,1.46,'#ffd739');
 g.position.set(x,y,-s);
 return {g,x,s,y}
}
function sparks(scene){
 const points=[],geometry=new T.OctahedronGeometry(.076),material=new T.MeshBasicMaterial({color:0xffef87});
 const obj=new T.InstancedMesh(geometry,material,30);scene.add(obj);obj.frustumCulled=false;obj.visible=false;
 const marker=new T.Object3D();
 let time=1;
 return {
   fire(x,y,s,water=false){
     material.color.set(water?0xb4faff:0xffef87);time=0;points.length=0;
     for(let i=0;i<30;i++){const a=i*2.4;points.push([x,y,s,Math.cos(a)*(1+Math.random()*2),Math.random()*4+1,Math.sin(a)*2])}
   },
   update(dt){
     time+=dt;obj.visible=time<.78;if(!obj.visible)return;
     points.forEach(([x,y,s,dx,dy,dz],i)=>{
       marker.position.set(x+dx*time,y+dy*time-5*time*time,-s+dz*time);
       marker.scale.setScalar((1-time/.78)*(1+i%2)*.8);marker.rotation.set(i,time*7,i*.55);marker.updateMatrix();obj.setMatrixAt(i,marker.matrix)
     });obj.instanceMatrix.needsUpdate=true;
   }
 }
}
const homePose=()=>({x:0,s:0,y:.02,facing:P,vx:0,vs:0,vy:0,onground:true,speed:0});
export function groundGame(view,bird,kids,emit){
 const {scene,camera}=view;
 const env=meadow(scene),fx=sparks(scene),shadow=kids.map(()=>blob(scene,0,0,.83,.51,.02,.6)),birdShadow=blob(scene,0,0,3.2,2,.01,.42);
 const ladyShadow=blob(scene,1.45,-21.75,3.3,3.3,0,.39);
 const feathers=[feather(scene,0,3.23,.62),feather(scene,1.46,6.85,1.58),feather(scene,-1.66,10.72,.6)];
 const marker=new T.Mesh(new T.RingGeometry(.336,.38,40),new T.MeshBasicMaterial({color:0xffec7d,transparent:true,opacity:.92,depthWrite:false,side:T.DoubleSide}));
 marker.rotation.x=-P/2;scene.add(marker);
 const pip={x:0,s:31.38,y:3.01};
 let p,trail,who,stage,found,turn,auto,buffer,coyote,rideTime,call,defeat,camX=0,camS=0,camY=0;
 function attach(){
   for(const {root} of [...kids,bird]){scene.add(root);root.scale.setScalar(1);root.rotation.set(0,0,0)}
 }
 function start(){
  attach();p=homePose();who=0;stage='gather';found=0;turn=0;buffer=0;coyote=0;rideTime=0;call=0;defeat=0;auto=0;
  trail=[{...p,x:-.65,s:-.41}];camX=camY=camS=0;
  for(let f of feathers)f.g.visible=true;
  bird.root.position.set(pip.x,pip.y,-pip.s);bird.root.rotation.y=.06;
  birdShadow.position.set(0,3.023,-pip.s);
  env.bug.bug.position.set(1.45,0,-21.75);
  for(let k of shadow)k.visible=true;
  env.hinge.rotation.y=-P/2;marker.visible=true;
  env.bug.bug.rotation.y=-.32;ladyShadow.visible=true
 }
 function home(dt,t,end=false){
   const a=camera.aspect,wide=a>1,scale=wide?1:.86;
   camera.fov=wide?43:49;camera.updateProjectionMatrix();
   const dist=wide?Math.max(3.1,4.13/a):Math.max(3.42,1.93/a);
   const shift=wide?-dist*.16*a:0;
   camera.position.set(shift+.045*Math.sin(.51*t),1.02+.055*Math.sin(t*.4),dist);
   camera.lookAt(shift,wide?.7:.82,0);
   bird.root.position.set(wide?.12:.035,0,wide?-2.92:-2.77);bird.root.rotation.y=-.42;bird.root.scale.setScalar(wide?.563:.428);
   bird.update(dt,t,0,Math.sin(t*.74)>.69);birdShadow.position.set(bird.root.position.x,.02,bird.root.position.z);
   kids.forEach((k,i)=>{
     const x=(i?.41:-.4)*scale,z=i?.06:.015;
     k.root.position.set(x,.024,z);k.root.rotation.y=(i?-.26:.19)+(wide?-.15:0);
     k.update(dt,t,0,false,end?'cheer':Math.sin(t*1.75+i*2.6)>.3?'wave':'idle');
     shadow[i].position.set(x,.019,z)
   });
   marker.visible=false;feathers.forEach(f=>f.g.visible=false);env.clearView();env.update(t,false);view.follow(0)
 }
 function swap(){
   if(['ride','call','turn'].includes(stage))return;
   who=1-who;fx.fire(p.x,p.y+.5,p.s);emit('swap',who);
 }
 function height(x,s){
   if(s>24.95)return 3.012;
   for(const [cx,cs,r,h] of env.cookies)if(Math.hypot(x-cx,s-cs)<r+.115)return h+.024;
   if(s>13.58&&s<18.54)return (turn>=1&&Math.abs(x+1.3)<.85)?.18:-1;
   if(turn>=1&&s>12.3&&s<19.26&&Math.abs(x+1.3)<.8)return .18;
   if(turn<1&&s>12.34&&s<13.85&&x>-2.12&&x<5.1)return .18;
   return s<=9.4?.016:0
 }
 function blocked(x,s){
   if(Math.abs(x)>4.95||s< -1.68||s>32.95)return true;
   if(s>24.69&&stage!=='bird')return true;
   if(stage==='bird')return s<25.35||Math.hypot(x-pip.x,s-pip.s)<1.81;
   if(turn<1&&s>13.5)return true;
   for(const [ox,os,r,d,a] of env.objects){
     const u=x-ox,v=s-os;
     if(d){
       if(Math.abs(u*Math.cos(a)+v*Math.sin(a))<r+.21&&Math.abs(-u*Math.sin(a)+v*Math.cos(a))<d+.21)return true
     }else if(u*u+v*v<(r+.205)**2)return true
   }
   return height(x,s)>p.y+.235;
 }
 function describe(){
   const choice=who?'Ella':'Mia';
   let tag=choice+'  •  '+found+' / 3 feathers',goal='Find Pip’s golden feathers',label='Jump',icon='jump',target,near=false;
   if(stage==='gather'){
     target=feathers.filter(f=>f.g.visible).sort((a,b)=>distance(a,p)-distance(b,p))[0];
     if(target===feathers[1]&&distance(p,target)<3.3)goal='Jump onto the biscuit';
     if(target)target={x:target.x,y:target.y,s:target.s};
   }
   if(stage==='bridge'||stage==='turn'){
     target={x:-1.3,s:13.1,y:.55};
     goal=stage==='turn'?'Turning the bridge…':who?'Switch to Mia to move the stick':'Turn the ice block stick';
     near=distance(p,target)<1.85;
     if(near){label=who?'Switch':'Push';icon=who?'swap':'wish'}
   }
   if(stage==='cross'){
     if(p.s<18.5) {
       goal='Cross the puddle';
       target={x:-1.3,s:Math.max(p.s+1.65,13),y:.48};
       if(p.s>12.5)target.s=18.89;
     }else{
       goal=who?'Ask Dot for a lift':'Switch to Ella to talk to Dot';
       target={x:1.45,s:21.74,y:1.72};
       if(Math.hypot(p.x-1.45,p.s-21.74)<2.68){near=true;label=who?'Talk':'Switch';icon=who?'wish':'swap'}
     }
   }
   if(stage==='ride'){goal='Hold on to Dot!'}
   if(stage==='bird'||stage==='call'){
     target={x:pip.x,s:pip.s-1.5,y:3.33};
     goal='Meet Pip on the biscuit tin';
     near=distance(p,pip)<3.3;
     if(near){label='Fly';icon='leaf';goal='Take flight with Pip'}
   }
   return {stage,who,found,tag,goal,near,icon,label,target,choice}
 }
 function act(){
   if(['turn','ride','call'].includes(stage))return;
   const {near,icon}=describe();
   if(near&&icon==='swap')return swap();
   if(stage==='bridge'&&near){
     stage='turn';p.vx=p.vs=0;p.facing=P;emit('push');return
   }
   if(stage==='cross'&&near){
     stage='ride';rideTime=0;p.vx=p.vs=0;emit('lift');return
   }
   if(stage==='bird'&&near){stage='call';call=0;emit('pip');return}
   buffer=.2;
 }
 function move(dt,dx,ds){
   coyote=p.onground?.11:Math.max(0,coyote-dt);
   if(coyote>0&&buffer>0){
      p.vy=6.5;p.onground=false;buffer=0;coyote=0;emit('jump')
   }
   buffer-=dt;
   const k=1-Math.exp(-dt*(p.onground?22:15));
   p.vx=lerp(p.vx,dx*3.47,k);p.vs=lerp(p.vs,ds*3.47,k);
   if(stage==='cross'&&p.s>12.99&&p.s<19.2&&Math.abs(p.x+1.3)<.85&&Math.abs(dx)<.26)p.vx+=(-1.3-p.x)*dt*38;
   p.vy-=18.5*dt;p.y+=p.vy*dt;
   const oldX=p.x,oldS=p.s;
   const x=p.x+p.vx*dt,s=p.s+p.vs*dt;
   if(!blocked(x,p.s))p.x=x;
   if(!blocked(p.x,s))p.s=s;
   let floor=height(p.x,p.s);
   if(p.y<=floor&&p.vy<=0){p.y=floor;p.onground=true;p.vy=0}else p.onground=false;
   if(p.y<-.24){
     fx.fire(p.x,0,p.s,true);emit('splash');defeat=.3;
     const past=p.s>16.15&&p.vs<0;
     p={...homePose(),x:-1.3,s:past?19.49:12.16};trail=[{...p,s:p.s-.69}];return;
   }
   p.speed=clamp(Math.hypot(p.x-oldX,p.s-oldS)/dt/3.47,0,1);
   if(p.speed>.06){
     const ang=Math.atan2(p.x-oldX,-(p.s-oldS))-p.facing;
     p.facing+=Math.atan2(Math.sin(ang),Math.cos(ang))*(1-Math.exp(-dt*20));
   }
   if(distance(trail[0],p)>.045||Math.abs(p.y-trail[0].y)>.045)trail.unshift({...p});
   if(trail.length>72)trail.pop();
   if(stage==='gather')for(const f of feathers){
     if(f.g.visible&&distance(p,f)<.64&&Math.abs(f.y-p.y-.52)<.77){
       f.g.visible=false;fx.fire(f.x,f.y,f.s);emit('collect',++found);if(found===3)stage='bridge'
     }
   }
 }
 function place(i,a,dt,t,action){
   let k=kids[i];
   k.root.position.set(a.x,a.y,-a.s);k.root.rotation.y=a.facing;
   k.update(dt,t,a.speed||0,!a.onground,action);
   let h=Math.max(height(a.x,a.s),-.22);shadow[i].position.set(a.x,h+.023,-a.s);shadow[i].visible=action!=='ride';
   shadow[i].material.opacity=.58-Math.max(0,a.y-h)*.24
 }
 function tick(dt,t,dx,ds){
   if(stage==='turn'){
     turn=Math.min(1,turn+dt*.79);env.hinge.rotation.y=lerp(-P/2,0,smooth(turn,0,1));
     if(turn===1){stage='cross';emit('opened')}
   }
   if(stage==='call'){
     call+=dt;if(call>1.1){stage='done';emit('fly');return}
   }
   if(stage==='ride'){
     rideTime+=dt;
     const f=smooth(rideTime,.5,3.4),u=smooth(rideTime,0,.6),off=smooth(rideTime,3.4,4.2);
     const {bug}=env.bug;bug.rotation.y=lerp(-.32,-P,u);
     bug.position.set(lerp(1.45,0,f),3.2*f+1.45*Math.sin(P*f),-21.75-4.1*f);
     ladyShadow.visible=false;
     kids.forEach((_,i)=>{
        const x=lerp(p.x,bug.position.x+(i?.28:-.28),u),s=lerp(p.s,-bug.position.z+off*1.12,u);
        const y=lerp(p.y,bug.position.y+.896,u)*(1-off)+3.012*off+.54*Math.sin(u*P)+.47*Math.sin(off*P);
        place(i,{x,y,s,facing:P,onground:true},dt,t,'ride');
     });
     camX=bug.position.x;camS=-bug.position.z;camY=bug.position.y+.4;
     if(rideTime>=4.21){
        stage='bird';p={...homePose(),x:.16,y:3.012,s:27.1};trail=[{...p,x:-.54}];emit('arrived')
     }
   }else{
     if(stage==='bird'||stage==='call'){env.bug.bug.position.x-=dt*5.7;env.bug.bug.position.z-=dt*2.6;env.bug.bug.position.y+=dt*3.7;env.bug.bug.rotation.y=-1.12}
     if(stage!=='turn'&&stage!=='call'&&defeat<=0){
       let n=Math.ceil(dt*120)||1;for(let i=0;i<n;i++)move(dt/n,dx,ds)
     }
     defeat-=dt;
     let companion=trail[trail.length-1];
     for(const a of trail)if(distance(a,p)>.715){companion=a;break}
     const other={...companion,speed:p.speed};
     if(distance(other,p)<.48){
       other.x=clamp(p.x+(p.x<0?.61:-.61),-4.9,4.9);other.s=p.s;
       other.y=Math.max(p.y,height(other.x,other.s));
     }
     place(who,p,dt,t,stage==='turn'?'push':stage==='call'?'wave':'idle');
     place(1-who,other,dt,t,stage==='call'?'wave':'idle');
     const k=1-Math.exp(-dt*9);
     camX=lerp(camX,p.x,k);camS=lerp(camS,p.s,k);camY=lerp(camY,p.y*.38+(stage==='bird'||stage==='call'?1.873:0),k);
   }
   marker.position.set(p.x,Math.max(-.21,height(p.x,p.s))+.039,-p.s);marker.visible=stage!=='ride';
   env.update(t,rideTime>.42);fx.update(dt);
   feathers.forEach((f,i)=>{f.g.position.y=f.y+.11*Math.sin(3*t+i);f.g.rotation.y=.65*Math.sin(t*2+i);f.g.rotation.z=-.22+.11*Math.sin(t*3)});
   bird.update(dt,t,0,stage==='call'||stage==='bird');
   view.follow(camS);
   const narrow=camera.aspect<1,ride=stage==='ride';
   const high=smooth(camS,9,12)*(1-smooth(camS,18.8,21));
   const watching=stage==='bird'||stage==='call'?1:(ride?smooth(rideTime,1.2,3.65):0);
   const movingBack=ds<-.15?1:0;
   auto=lerp(auto,movingBack,1-Math.exp(-dt*4));
   const range=narrow?Math.min(1.42,Math.max(1,.73/camera.aspect)):1;
   const z=camS,look=ride?-.4:1.33-1.49*auto;
   camera.fov=lerp(narrow?57:49,60,watching);camera.updateProjectionMatrix();
   camera.position.set(camX*(narrow?.94:.78),camY+range*(3.57+1.65*high),-z+range*(4.56-.58*high+1.35*watching));
   camera.lookAt(camX*(narrow?.97:.84),camY+lerp(.28+(ride?.88:0),1.42,watching),-z-lerp(look,1.95,watching));
   camera.updateMatrixWorld();env.clearView(camera,p)
 }
 start();
 return {start,home,act,swap,tick,describe,position:()=>({...p})}
}
