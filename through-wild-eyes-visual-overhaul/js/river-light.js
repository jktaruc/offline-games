// Reflect the animated animal, without drawing the park a second time.
// The eye-to-mirror ray hits the actual water plane. The original shoreline
// still writes depth, and small travelling waves break up the silhouette.
import { Group, Mesh, ShaderMaterial, DoubleSide } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export class RiverLight {
  constructor(g) {
    this.g=g;
    this.image=new Group();
    this.image.name='River · rippled reflection';
    this.image.visible=false;
    g.scene.add(this.image);
    this.material=new ShaderMaterial({
      transparent:true,depthWrite:false,side:DoubleSide,toneMapped:false,
      uniforms:{level:{value:g.env.waterLevel},time:{value:0},weight:{value:1}},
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
        uniform float time,weight;
        varying vec2 surface;
        varying float height;
        void main(){
          if(height<-.001)discard;
          float ripple=sin(dot(surface,vec2(58.,164.))+time*8.)+.48*cos(surface.y*219.-time*6.);
          float light=smoothstep(.28,1.44,ripple);
          gl_FragColor=vec4(mix(vec3(.003,.009,.024),vec3(.055,.11,.15),light),
                            weight*(.44-.28*light));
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
    if(g.mode!=='free' || g.bench || camera.position.y<=level ||
       (lens?.active && lens.shot!==foxLife?.river?.focus))return;
    const player=!lens?.active && a.state==='fly' && a.species.id==='flyingfox' &&
      a.pos.y<level+2 && env.overWater(a.pos.x,a.pos.z);
    const root=player?a.model.root:foxLife?.reflection;
    if(!root?.visible)return;
    root.updateWorldMatrix(true,true);
    const p=root.matrixWorld.elements,h=p[13]-level;
    if(h>=2 || (p[12]-camera.position.x)**2+(p[14]-camera.position.z)**2>32*32)return;
    if(this.actor!==root)this.bind(root);
    const u=this.material.uniforms;
    u.time.value=g.t;
    u.weight.value=Math.min(1,1.25*(2-h));
    for(let i=0;i<this.parts.length;i++) {
      const copy=image.children[i];
      copy.matrix.copy(this.parts[i].matrixWorld);
      copy.matrixWorldNeedsUpdate=true;
    }
    image.visible=!!this.parts.length;
  }
}
