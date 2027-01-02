// Artistic night cues. All materials read the same fade, including the
// visitor's companions, the colony batches and the rippled reflection.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
export const foxSight = {value:0};

// Meter the rendered world before any HUD or scent guides. A pair of
// single texels carries the exposure between samples without reading back
// GPU pixels or keeping a second frame of the park. Occluded lights don't
// contribute. A bright area closes the exposure faster than shade opens it.
export class NightMeter {
  constructor() {
    this.front = new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false});
    this.back = this.front.clone();
    this.sample = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{frame:{value:null},last:{value:null},elapsed:{value:0},first:{value:true}},
      depthTest:false,depthWrite:false,toneMapped:false,
      vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
        uniform sampler2D frame,last;
        uniform float elapsed;
        uniform bool first;
        void main(){
          float total=0., lights=0.;
          for(int i=0;i<11;i++) for(int j=0;j<7;j++){
            vec2 uv=(vec2(float(i),float(j))+.5)/vec2(11.,7.);
            float y=dot(texture2D(frame,uv).rgb,vec3(.18,.65,.17));
            total+=y;
            lights+=smoothstep(.53,.96,y);
          }
          float target=clamp(smoothstep(.10,.49,total/77.)+.31*(1.-exp(-lights*.32)),0.,1.);
          float old=texture2D(last,vec2(.5)).r;
          float rate=target>old?3.1:.76;
          float exposure=first?target:mix(old,target,1.-exp(-rate*elapsed));
          gl_FragColor=vec4(exposure,0.,0.,1.);
        }`
    }));
    this.sample.frustumCulled=false;
    this.reset();
  }
  reset(){this.wait=0;this.fresh=true;}
  update(r,camera,frame,dt){
    this.wait+=Math.min(.1,Math.max(0,dt||0));
    if(!this.fresh && this.wait<.10)return this.front.texture;
    const u=this.sample.material.uniforms;
    u.frame.value=frame;
    u.last.value=this.front.texture;
    u.elapsed.value=this.wait;
    u.first.value=this.fresh;
    const prev=r.getRenderTarget();
    r.setRenderTarget(this.back);
    try {r.render(this.sample,camera);}
    finally {r.setRenderTarget(prev);}
    const old=this.front;this.front=this.back;this.back=old;
    this.wait=0;this.fresh=false;
    return this.front.texture;
  }
}
