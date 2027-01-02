import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {picnic} from './flight.js';
// Photograph the distant part of the same park from the picnic so close-up
// gameplay can use a shallow depth-of-field plate instead of rendering the
// city twice a frame. The flight goes back to the live map camera.
export function parkView(map){
 const {renderer:r,camera:cam}=map;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.04,140);
 const sun=new T.DirectionalLight(0xffecc7,2.32);
 sun.position.set(-7,12,6);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{top:10,bottom:-10,left:-10,right:10,near:.5,far:50});
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.023;sun.shadow.bias=-.0003;
 const hemi=new T.HemisphereLight(0xfffaff,0xffbea1,1.69),rim=new T.DirectionalLight(0xffebae,1.78);
 rim.position.set(5,7,-8);scene.add(hemi,sun,sun.target,rim);
 scene.fog=new T.FogExp2(0xfff3bd,.032);
 let sky;
 const {x,z}=picnic;
 function prepare(){
   map.resize();
   const aspect=innerWidth/innerHeight,land=map.heightAt(x,z);
   cam.near=.045;cam.fov=54;cam.updateProjectionMatrix();
   cam.position.set(x,land+.77,z);cam.lookAt(x+88,land+18,z-132);map.update(0);
   r.shadowMap.enabled=false;r.toneMappingExposure=.93;
   // Use an offscreen render target only for the distant landscape.
   const ctx=document.createElement('canvas');ctx.width=512;ctx.height=Math.max(200,Math.min(910,Math.round(512/aspect)));
   const g=ctx.getContext('2d');
   map.render(0);g.drawImage(r.domElement,0,0,ctx.width,ctx.height);
   sky?.dispose();sky=new T.CanvasTexture(ctx);sky.colorSpace=T.SRGBColorSpace;scene.background=sky;
   camera.aspect=aspect;camera.updateProjectionMatrix();
 }
 // Reduce GPU load when a sustained run of slow frames shows the device needs it.
 let reduced=navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=2,slow=0;
 function adapt(dt,air){
   if(reduced||dt>.8)return;
   slow=Math.max(0,slow+(dt>.047?1:-.5));
   if(slow>=21){reduced=true;resolution(air)}
 }
 function resolution(air){
   const count=innerWidth*innerHeight;
   r.setPixelRatio(Math.min(air?1.45:2,Math.max(1.55,devicePixelRatio),Math.sqrt((reduced?390000:air?770000:1240000)/count)));
   r.setSize(innerWidth,innerHeight,false);
   r.toneMappingExposure=air?.97:1;
   r.shadowMap.enabled=!air&&!reduced;r.shadowMap.type=T.PCFShadowMap;
 }
 function follow(s){
   let sy=Math.floor(s/3)*3;
   sun.position.set(-7,12,5-sy);sun.target.position.set(0,0,-sy-1);
 }
 prepare();resolution(false);
 return {scene,camera,resolution,follow,adapt,resize(air){if(!air)prepare();else map.resize();resolution(air)}}
}
