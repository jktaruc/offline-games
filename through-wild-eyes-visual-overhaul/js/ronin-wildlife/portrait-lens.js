// Use the park render's depth for wildlife shots on High. The normal
// flight path needs no lens pass. Photo can also use the AO depth on Ultra.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

function createLens() {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const u={frame:{value:null},depthMap:{value:null},texel:{value:new T.Vector2()},
    clip:{value:new T.Vector2()},plane:{value:1},aperture:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
    vertexShader:`
      varying vec2 coords;
      void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 coords;
      uniform sampler2D frame,depthMap;
      uniform vec2 texel,clip;
      uniform float plane,aperture;
      float metres(vec2 p){
        float d=texture2D(depthMap,p).r;
        return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
      }
      void main(){
        vec4 source=texture2D(frame,coords);
        float z=metres(coords);
        // A forgiving depth range keeps the bill, ears and crest in focus.
        float coc=aperture*smoothstep(.10,.65,(z-plane)/max(z,.35));
        if(coc<.32){gl_FragColor=source;return;}
        vec3 sum=source.rgb;
        float weight=1.;
        vec2 offset=vec2(1.,0.);
        for(int i=0;i<16;i++){
          vec2 p=coords+offset*texel*coc*sqrt((float(i)+.5)/16.);
          // Reject foreground samples to keep bright feathers from bleeding
          // into the foliage just outside the silhouette.
          float w=smoothstep(plane+.035,plane+.16,metres(p));
          sum+=texture2D(frame,p).rgb*w;
          weight+=w;
          offset=mat2(-.737369,.675490,-.675490,-.737369)*offset;
        }
        gl_FragColor=vec4(sum/weight,source.a);
      }
    `
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
  mesh.frustumCulled=false;
  scene.add(mesh);
  return {
    enabled:true,needsSwap:true,setSize(){},
    focus(depth,cam,target,strength) {
      u.clip.value.set(cam.near,cam.far);
      u.plane.value=cam.position.distanceTo(target);
      u.depthMap.value=depth;
      u.aperture.value=strength;
    },
    render(renderer,write,read) {
      u.frame.value=read.texture;
      u.texel.value.set(1/read.width,1/read.height);
      const strength=u.aperture.value;
      u.aperture.value*=Math.min(7,Math.min(read.width,read.height)*.009);
      renderer.setRenderTarget(write);
      renderer.render(scene,camera);
      u.aperture.value=strength;
    },
    dispose(){material.dispose();mesh.geometry.dispose();}
  };
}

// The compositor alternates its read and write targets. Attach sampleable
// depth in place of the default depth renderbuffer before the first render.
export function prepareLensDepth(world) {
  const c=world.composer;
  if(!c || world.presetName!=='high')return;
  for(const target of [c.readBuffer,c.writeBuffer]){
    target.depthTexture ??= new T.DepthTexture(target.width,target.height);
  }
}

// Install before output conversion for this exposure only. Returning to
// full view, exiting Photo or capturing a different species leaves no pass.
export function renderPortrait(world,rig,dt,shot=null) {
  const composer=world.composer, ao=world.aoPass;
  const live=shot && world.presetName==='high' && !ao?.enabled;
  const subject=live ? shot.focus : rig.mode==='photo' && rig.headPoint;
  const depth=live ? composer?.readBuffer.depthTexture : ao?.enabled && ao.depthTexture;
  const strength=live ? 1-T.MathUtils.smoothstep(world.camera.position.distanceTo(subject),1.8,4.2)
    : T.MathUtils.smoothstep(rig.closeUp||0,.18,.96);
  if (!strength || !subject || !composer || !depth?.isDepthTexture) return world.render(dt);
  const lens=rig.portraitLens ||= createLens();
  lens.focus(depth,world.camera,subject,strength);
  composer.insertPass(lens,composer.passes.length-1);
  try {world.render(dt);}
  finally {composer.removePass(lens);}
}
