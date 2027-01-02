// Reflect the animated animal, without drawing the park a second time.
// The eye-to-mirror ray hits the actual water plane. The original shoreline
// still writes depth, and small travelling waves break up the silhouette.
import { Frustum, Sphere, Matrix4, Group, Mesh, ShaderMaterial, DoubleSide } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

import {foxSight} from './fox-light.js?v=962e692c3f';

export class RiverLight {
  constructor(g) {
    this.g=g;
    this.clip=new Matrix4();
    this.frustum=new Frustum();
    this.bounds=new Sphere();
    this.image=new Group();
    this.image.name='River · rippled reflection';
    this.image.visible=false;
    g.scene.add(this.image);
    this.material=new ShaderMaterial({
      transparent:true,depthWrite:false,side:DoubleSide,toneMapped:false,
      uniforms:{foxSight,level:{value:g.env.waterLevel},time:{value:0},weight:{value:1}},
      vertexShader:`
        uniform float level, time;
        varying vec2 surface;
        varying float height;
        void main() {
          vec3 p=(modelMatrix*vec4(position,1.)).xyz;
          height=p.y-level;
          float eye=max(.01,cameraPosition.y-level);
          surface=mix(cameraPosition.xz,p.xz,eye/(eye+max(0.,height)));
          vec2 q=surface;
          float wave=sin(dot(q,vec2(11.,52.))+time*6.)+.62*sin(q.y*90.-time*4.);
          q+=vec2(.007,.003)*wave;
          gl_Position=projectionMatrix*viewMatrix*vec4(q.x,level+.001,q.y,1.);
        }`,
      fragmentShader:`
        uniform float time,weight,foxSight;
        varying vec2 surface;
        varying float height;
        void main(){
          if(height<-.001)discard;
          // Crossing wavelets bend each crest. Fade fine ripples below
          // one pixel so the reflection doesn't shimmer on smaller screens.
          vec2 p=surface;
          float bend=1.9*sin(dot(p,vec2(22.,14.))+time*2.1)+.73*cos(p.x*61.-time*3.);
          float crest=sin(dot(p,vec2(31.,106.))+bend+time*5.1);
          float crossWave=cos(dot(p,vec2(-44.,81.))-bend*.66-time*4.2);
          float sharp=1.-smoothstep(.011,.037,length(fwidth(p)));
          float light=mix(.28,smoothstep(-.28,1.59,crest+.74*crossWave),sharp);
          gl_FragColor=vec4(mix(vec3(.003,.009,.024),vec3(.033,.076,.104),light),
                            weight*(.4-.23*light));
          gl_FragColor.rgb+=vec3(.10,.16,.23)*light*light*foxSight;
          gl_FragColor.a*=1.+.32*foxSight;
          #include <colorspace_fragment>
        }`
    });
    this.material.forceSinglePass=true;
    this.parts=[];
  }
  bind(root) {
    this.actor=root;
    this.parts.length=0;
    // Both the player's and the river bat's paint rigs use one live mesh
    // per wing, a mantle and a head. Share those changing vertex buffers.
    root.traverseVisible(part=>{
      if(!part.isMesh || !['Thorax','Skull'].includes(part.parent.name) || this.parts.length===4)return;
      const i=this.parts.length;
      let copy=this.image.children[i];
      if(!copy) {
        copy=new Mesh(part.geometry,this.material);
        copy.matrixAutoUpdate=copy.frustumCulled=false;
        copy.renderOrder=-1;
        this.image.add(copy);
      }
      copy.geometry=part.geometry;
      this.parts.push(part);
    });
    this.image.children.forEach((part,i)=>part.visible=i<this.parts.length);
  }
  update() {
    const {g,image}=this,{animal:a,env,camera,foxLife,lens}=g;
    image.visible=false;
    const level=env.waterLevel;
    const film=g.tour?.scenes;
    const dip=film?.kind==='skim' && film.stage?.bat?.root;
    if((!dip && g.mode!=='free') || g.bench || camera.position.y<=level ||
       (lens?.active && lens.shot!==foxLife?.river?.focus))return;
    const player=!lens?.active && a.state==='fly' && a.species.id==='flyingfox' &&
      a.pos.y<level+2 && env.overWater(a.pos.x,a.pos.z);
    const root=dip || (player?a.model.root:foxLife?.reflection);
    if(!root?.visible)return;
    root.updateWorldMatrix(true,true);
    const p=root.matrixWorld.elements,h=p[13]-level;
    const range2=(p[12]-camera.position.x)**2+(p[14]-camera.position.z)**2;
    if(h>=2 || range2>=32*32)return;
    // Test the virtual image below the surface, never the actual bat.
    // Both project to the same pixels as the water intersection. Leave
    // space for a full wingbeat, the largest adult and wave distortion.
    if(camera.isPerspectiveCamera){
      this.bounds.center.set(p[12],level-h,p[14]);
      this.bounds.radius=1.75;
      this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!this.frustum.setFromProjectionMatrix(this.clip).intersectsSphere(this.bounds))return;
    }
    if(this.actor!==root)this.bind(root);
    const u=this.material.uniforms;
    u.time.value=g.W?.water?.userData?.uniforms.time.value ?? g.t;
    // Lose the silhouette in the ripples before its last draw.
    const fade=Math.min(1,(32*32-range2)/(32*32-24*24));
    u.weight.value=Math.min(1,1.25*(2-h))*fade*fade*(3-2*fade);
    for(let i=0;i<this.parts.length;i++) {
      const copy=image.children[i];
      copy.matrix.copy(this.parts[i].matrixWorld);
      copy.matrixWorldNeedsUpdate=true;
    }
    image.visible=!!this.parts.length;
  }
}
