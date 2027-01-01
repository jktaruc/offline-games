// One small, static, two-channel map of real banks and tree crowns. The
// river samples it for edge colour and a broken reflection of nearby trees.
// Computing it once also keeps polygon searches out of the audio loop.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const {min,max,round,floor,ceil,sqrt}=Math;
const {smoothstep}=T.MathUtils;
const reach=40;

export function riverField(rings,trees,coarse) {
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const ring of rings)for(const [x,z] of ring) {
    left=min(left,x);top=min(top,z);right=max(right,x);bottom=max(bottom,z);
  }
  const cell=coarse?3.2:1.8;
  const pad=reach+8;
  left-=pad;top-=pad;
  const width=ceil((right-left+pad)/cell),height=ceil((bottom-top+pad)/cell);
  const data=new Uint8Array(2*width*height);
  for(let i=0;i<data.length;i+=2)data[i]=255;
  const ix=x=>(x-left)/cell-.5,iz=z=>(z-top)/cell-.5;
  const radius=reach/cell;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const x=ix(ring[i][0]),z=iz(ring[i][1]),bx=ix(ring[j][0]),bz=iz(ring[j][1]);
    const dx=bx-x,dz=bz-z,d2=dx*dx+dz*dz || 1;
    const x0=ceil(min(x,bx)-radius), x1=floor(max(x,bx)+radius);
    const z0=ceil(min(z,bz)-radius), z1=floor(max(z,bz)+radius);
    for(let v=z0;v<=z1;v++)for(let u=x0;u<=x1;u++) {
      const t=min(1,max(0,((u-x)*dx+(v-z)*dz)/d2));
      const a=u-x-t*dx,b=v-z-t*dz,k=(v*width+u)*2;
      const value=round(255*sqrt(a*a+b*b)/radius);
      if(value<data[k])data[k]=value;
    }
  }
  for(const tree of trees) {
    const x=ix(tree.x),z=iz(tree.z),s=tree.s;
    const r=max(1,(tree.t===2?9:6)*s/cell);
    const c=Math.cos(tree.r||0),d=Math.sin(tree.r||0);
    const x0=max(0,ceil(x-r)),x1=min(width-1,floor(x+r));
    const z0=max(0,ceil(z-r)),z1=min(height-1,floor(z+r));
    for(let v=z0;v<=z1;v++)for(let u=x0;u<=x1;u++) {
      // Two unequal lobes give each reflected tree a forked crown.
      const a=((u-x)*c+(v-z)*d)/r,b=((v-z)*c-(u-x)*d)/r;
      const cap=max(1-1.48*(a-.16)**2-1.18*b*b,
        .76-2.56*(a+.41)**2-1.85*(b-.23)**2);
      if(cap<=0)continue;
      const k=2*(v*width+u)+1;
      data[k]=max(data[k],min(255,round(180*s*sqrt(cap))));
    }
  }
  const transform=new T.Vector4(left,top,1/(cell*width),1/(cell*height));
  function distance(x,z) {
    const u=round(ix(x)),v=round(iz(z));
    return u<0||u>=width||v<0||v>=height?reach:data[(v*width+u)*2]*reach/255;
  }
  return {data,width,height,transform,distance};
}

// The tallest riverfront buildings have a clear silhouette from the
// opposite bank. Project their plan extents on the water, without
// re-rendering the district or allocating a second view.
export function skyline(buildings,height,level) {
  const boxes=[];
  for(const [id,h,ring] of buildings) {
    if(h<100)continue;
    const bounds=new T.Box2();
    let floor=Infinity;
    for(const [x,z] of ring){
      bounds.expandByPoint(new T.Vector2(x,z));
      floor=min(floor,height(x,z));
    }
    boxes.push({id,h:h+floor-level,box:new T.Vector4(bounds.min.x,bounds.min.y,bounds.max.x,bounds.max.y)});
  }
  return boxes.sort((a,b)=>b.h-a.h).slice(0,3);
}

function river(W,field,parameters) {
  const blocks=skyline(W.scene.getObjectByName('riverfront')?.userData.data?.buildings||[],W.H,W.waterLevel);
  const mat=W.water.material;
  const texture=new T.DataTexture(field.data,field.width,field.height,T.RGFormat);
  texture.name='Riverbank distance and crown height';
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  mat.addEventListener('dispose',()=>texture.dispose());
  mat.envMapIntensity=.49;
  mat.roughness=.285;
  mat.color.set(0x234139);
  // The park's river is a flat polygon with a constant UV attribute.
  // Form the normal directly in world space so we don't need UV tangents.
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,parameters,{
      flowTime:W.water.userData.uniforms.time,
      riverMap:{value:texture},riverBox:{value:field.transform},
      skyTint:{value:W.scene.fog.color},sunAxis:{value:W.atmo.sky.material.uniforms.sunPosition.value},
      towerBounds:{value:blocks.map(b=>b.box)},towerHeights:{value:blocks.map(b=>b.h)},
      riverHeight:{value:W.waterLevel},
      // Height of the main gallery roof above the water, from the same
      // footprint and ground function that support the landmark.
      galleryTop:{value:75+Math.min(W.H(968.7,240.5),W.H(1003.6,251.3),
        W.H(1022.9,189.4),W.H(988.1,178.6))-W.waterLevel}
    });
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRiver;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRiver=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec2 vRiver;
        uniform sampler2D riverMap;
        uniform float flowTime,riverHeight,galleryTop;
        uniform vec3 skyTint,sunAxis;
        ${blocks.length===3 ? 'uniform vec4 towerBounds[3]; uniform float towerHeights[3];':''}
        uniform vec4 riverBox,weather;
        vec2 shoreline(vec2 p){return texture2D(riverMap,(p-riverBox.xy)*riverBox.zw).rg;}
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 riverEye=cameraPosition-vec3(vRiver.x,riverHeight,vRiver.y);
        float riverRange=length(riverEye);
        riverEye/=max(.001,riverRange);
        vec2 bank=shoreline(vRiver);
        float edge=1.-smoothstep(.01,.34,bank.x);
        float up=clamp(riverEye.y,0.,1.);
        float closeWater=1.-smoothstep(14.,115.,riverRange);
        vec2 drift=flowTime*vec2(.013,-.008);
        vec2 swell=texture2D(normalMap,vRiver*.085+drift).xy*2.-1.;
        vec2 chop=texture2D(normalMap,vRiver.yx*vec2(.51,.28)-drift*2.1+.055*swell).yx*2.-1.;
        // Longer wavelets run downriver. Fine cross ripples settle in
        // the lee of the bank, leaving a clearer reflection near shore.
        vec2 waves=swell+chop*(.65+.38*weather.z)* (1.-.51*edge);
        float windRough=.095+.035*weather.w+.035*weather.z;
        vec3 planeN=normalize(vec3(waves.x,0.,waves.y)*windRough*(1.-.48*edge)+vec3(0.,1.,0.));
        normal=mat3(viewMatrix)*planeN;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.108,.056),edge);
      `)
      .replace('#include <opaque_fragment>',`
        vec3 reflected=reflect(-riverEye,planeN);
        vec2 across=reflected.xz;
        // Project through the canopy field along the reflected ray.
        float tree=shoreline(vRiver+across*9.).y-.36*reflected.y;
        tree=max(tree,shoreline(vRiver+across*22.).y-.92*reflected.y);
        ${W.presetName==='low'?'':'tree=max(tree,shoreline(vRiver+across*39.).y-1.62*reflected.y);'}
        float cover=smoothstep(.025,.32,tree+.073*waves.x*closeWater)*.88;
        float grazing=1.-clamp(dot(planeN,riverEye),0.,1.);
        float sheen=grazing*grazing*grazing;
        vec3 sky=skyTint+vec3(.009,.043,.083);
        // The reflection shares the horizon's warm, sunward band.
        float sunset=max(0.,dot(reflected,sunAxis));
        sky+=vec3(.49,.134,.033)*sunset*sunset*weather.y;
        vec3 trees=mix(vec3(.008,.016,.031),vec3(.068,.102,.081),weather.x);
        sky=mix(sky,trees*(.91+.18*waves.y),cover);
        float waver=clamp(.72+.33*waves.y+.12*waves.x,.29,1.2);
        float glint=pow(max(0.,dot(reflected,sunAxis)),84.);
        float glimmer=smoothstep(.42,.84,waves.y+.26*waves.x)*closeWater;
        vec3 sparkle=mix(vec3(.09,.16,.23),vec3(.3,.31,.25),weather.x);
        ${blocks.length===3 && W.presetName!=='low' ? `
        if(vRiver.x>385. && vRiver.x<1140. && reflected.y>.001){
          vec2 line=across+vec2(.004,-.006)*waves;
          vec2 inv=sign(line)/max(abs(line),vec2(.0001));
          float nearest=500.;
          for(int i=0;i<3;i++){
            vec2 lo=(towerBounds[i].xy-vRiver)*inv;
            vec2 hi=(towerBounds[i].zw-vRiver)*inv;
            vec2 entry=min(lo,hi), exitSide=max(lo,hi);
            float t=max(entry.x,entry.y);
            if(t>0. && t<nearest && t<min(exitSide.x,exitSide.y) &&
               t*reflected.y<towerHeights[i])nearest=t;
          }
          if(nearest<500.){
            vec3 panes=mix(vec3(.007,.018,.035),vec3(.064,.113,.146),weather.x);
            float gold=smoothstep(.52,.83,waves.x+waves.y*.6);
            panes+=vec3(.42,.17,.038)*gold*weather.y;
            float haze=1.-smoothstep(120.,483.,nearest);
            sky=mix(sky,panes,(1.-cover)*.91*haze);
          }
        }`:''}
        // Ray against the Powerhouse footprint in its own rotated axes.
        // Break the reflected piers and lit floors up with the two wave
        // scales already fetched above. No second city render or map.
        if(vRiver.x>720. && vRiver.x<1200. && reflected.y>.001) {
          mat2 axes=mat2(.955,-.296,.296,.955);
          vec2 p=axes*(vRiver-vec2(995.8,214.95));
          vec2 ray=axes*across;
          vec2 inv=sign(ray)/max(abs(ray),vec2(.0001));
          vec2 mid=-p*inv, span=abs(inv)*vec2(18.25,32.45);
          vec2 nearSide=mid-span;
          float hit=max(nearSide.x,nearSide.y);
          float h=hit*reflected.y;
          if(hit>0. && hit<min(mid.x+span.x,mid.y+span.y) && h<galleryTop) {
            vec2 face=p+hit*ray;
            float bay=nearSide.x>nearSide.y ? face.y : face.x;
            float strut=1.-smoothstep(.02,.13,abs(fract(bay/12.)-.5));
            float lamps=1.-smoothstep(.05,.24,abs(fract((h-galleryTop)/13.8)-.05));
            vec3 glass=mix(vec3(.015,.034,.071),vec3(.107,.194,.234),weather.x);
            vec3 gold=vec3(.91,.36,.091)*(.21+.65*weather.y);
            sky=mix(sky,glass+strut*.077+lamps*gold,.79*(1.-cover));
          }
        }
        // Leave broken strips of colour in the mid-distance when
        // flying above the channel. A sheltered bank stays darker.
        float ribbon=(1.-edge)*(1.-cover)*weather.y;
        vec3 wash=sky*(.092+.53*sheen+.046*ribbon)*mix(.92,waver,.33+.67*closeWater);
        wash+=vec3(.037,.017,.008)*ribbon*glimmer*(1.-weather.z);
        wash+=sparkle*(.12*glimmer+1.7*glint)*(1.-.86*weather.z)*(1.-cover);
        float shade=1.-.38*cover-.22*edge-.16*bank.y;
        vec3 cool=mix(vec3(.58,.86,1.1),vec3(1.),weather.x);
        outgoingLight=(outgoingLight*shade+wash)*cool;
        #include <opaque_fragment>
      `);
  };
  mat.customProgramCacheKey=()=>'wild-river-4-'+W.presetName;
}

// The park already has modelled openings and sandstone mouldings. Retain
// that geometry and its collision footprint. Work in the authored local
// metres to keep soft shelter beneath the portico and eaves on Low as
// well as in the shadowed High view, with no extra maps or draw calls.
export function landmarkLight(W) {
  const house=W.ogh, gate=W.gate;
  const tones={
    render:0xf1dbbd, stone:0xd5b793, roof:0x84919a, column:0xf0e2cf,
    brick:0xe5a58e, dress:0xe9d9ba, iron:0x244638, plinth:0x474748,
  };
  for (const landmark of [house,gate]) {
    if (!landmark?.group) continue;
    const main=landmark===house;
    for (const {name,material:m,geometry} of landmark.group.children) {
      if (!m) continue;
      if (tones[name]) m.color.setHex(tones[name]);
      if (name==='glass') {
        m.roughness=.18;
        m.envMapIntensity=1.12;
      }
      if (name!==(main?'render':'brick')) continue;
      if (main) m.map.repeat.setScalar(1/2.25); // five scored courses per tile
      geometry.computeBoundingBox();
      const base=main?house.floor:geometry.boundingBox.min.y;
      const compile=m.onBeforeCompile, key=m.customProgramCacheKey();
      m.onBeforeCompile=(shader,renderer)=>{
        compile(shader,renderer);
        shader.uniforms.lodgeFloor={value:base};
        shader.vertexShader=shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vLodge;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLodge=position;');
        shader.fragmentShader=shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vLodge; uniform float lodgeFloor;')
          .replace('#include <color_fragment>', `#include <color_fragment>
            float hWall=vLodge.y-lodgeFloor;
            float sideWall=abs(vLodge.x);
            ${main ? `
              float eave=sideWall<10.51?7.4:4.1;
              float porch=(1.-smoothstep(2.65,3.42,sideWall))*
                (1.-smoothstep(3.48,4.32,hWall))*smoothstep(-.55,-.37,vLodge.z);
              float deep=1.-smoothstep(.02,.92,abs(hWall-eave));
              // Recessed openings beneath the five upper sashes. The
              // central sash sits over the larger arched front door.
              float bay=min(abs(sideWall-4.7),abs(sideWall-7.48));
              float opening=min(bay,hWall>4.35?abs(vLodge.x-.05):10.);
              float reveal=(1.-smoothstep(.53,.82,opening))*smoothstep(-.5,-.25,vLodge.z)*
                (1.-smoothstep(.96,1.36,min(abs(hWall-1.84),abs(hWall-5.35))));
              float occlusion=max(deep*.43,max(.42*porch,.27*reveal));
            ` : `
              float coping=1.-smoothstep(.04,.5,abs(hWall-7.2));
              float course=1.-smoothstep(.02,.29,abs(hWall-3.4));
              float arch=(1.-smoothstep(4.6,5.4,hWall))*smoothstep(.03,.89,-vLodge.z)*
                (1.-smoothstep(3.6,4.11,-vLodge.z))*smoothstep(.46,1.26,-vLodge.x);
              float occlusion=max(.43*arch,.23*max(coping,course));
            `}
            diffuseColor.rgb*=1.-vec3(1.,.94,.82)*occlusion;
            diffuseColor.rgb*=mix(vec3(.72,.68,.59),vec3(1.),smoothstep(.02,.69,hWall));
          `);
      };
      m.customProgramCacheKey=()=>key+'-lodge-'+name;
      m.needsUpdate=true;
    }
  }
}

// The daytime sky and the weather system still supply the main light.
// Extend the last band of sunset into twilight instead of a black horizon.
export function horizonLight(altitude) {
  return {
    glow:1-smoothstep(Math.abs(altitude+.025),.015,.2),
    night:1-smoothstep(altitude,-.14,.065),
    low:1-smoothstep(altitude,.08,.55)
  };
}

export class ParkLight {
  constructor(W) {
    this.W=W;
    landmarkLight(W);
    const sky=W.atmo.sky.material;
    const u=this.weather=new T.Vector4(1,0,0,.45);
    const bank=W.scene.getObjectByName('riverfront')?.userData;
    this.field=riverField(bank?.displayRings||W.data.F.river,W.trees.list.concat(bank?.groves||[]),W.presetName==='low');
    river(W,this.field,{weather:{value:u}});
    sky.uniforms.weather={value:u};
    // A tile of filtered noise for the high cloud layer. Use a private
    // seed so building the sky cannot change any wildlife behaviour.
    const grain=new Uint8Array(64*64);
    let r=53128;
    for(let i=0;i<grain.length;i++){
      r=(Math.imul(1664525,r)+1013904223)>>>0;
      grain[i]=r>>>24;
    }
    const noise=new T.DataTexture(grain,64,64,T.RedFormat);
    noise.wrapS=noise.wrapT=T.RepeatWrapping;
    noise.minFilter=T.LinearMipmapLinearFilter;
    noise.magFilter=T.LinearFilter;
    noise.generateMipmaps=noise.needsUpdate=true;
    sky.uniforms.upperCloud={value:noise};
    sky.uniforms.cloudTime=W.water.userData.uniforms.time;
    sky.uniforms.horizonTint={value:W.scene.fog.color};
    sky.addEventListener('dispose',()=>noise.dispose());
    sky.fragmentShader=`uniform vec4 weather;
      uniform sampler2D upperCloud;
      uniform float cloudTime;
      uniform vec3 horizonTint;
    `+sky.fragmentShader.replace(
      'gl_FragColor = vec4( texColor, 1.0 );',`
        float horizon=1.-smoothstep(-.04,.36,direction.y);
        float dusk=1.-smoothstep(-.14,.065,vSunDirection.y);
        float west=pow(max(0.,dot(vSunDirection,direction)),3.);
        vec3 afterglow=vec3(.25,.061,.018)*west+vec3(.037,.01,.022);
        vec3 twilight=mix(vec3(.0025,.006,.018),vec3(.012,.024,.052),horizon)
          +weather.y*horizon*(afterglow+vec3(.018,.013,.026));
        vec3 sky=mix(texColor,twilight,dusk);
        sky+=vec3(.15,.061,.025)*horizon*weather.y*(1.-dusk);
        sky+=vec3(.036,.022,.016)*horizon*horizon*weather.x;
        // A low sheet of cirrus, fragmented towards the edge. A
        // directional projection lets the player bank under it.
        float warm=horizon*weather.y;
        vec2 band=direction.xz*vec2(11.,16.);
        vec2 q=direction.xz*vec2(.058,.103)/max(.089,direction.y+.06);
        q+=cloudTime*vec2(.00016,-.00008);
        float mass=texture2D(upperCloud,q*.36).r;
        float veil=texture2D(upperCloud,q+mass*.012).r;
        float lace=texture2D(upperCloud,q*3.69-.18).r;
        float wisps=smoothstep(.48,.81,.5*mass+.34*veil+.16*lace)*smoothstep(.01,.105,direction.y);
        float rim=pow(max(0.,1.-abs(direction.y-.072)*4.8),2.);
        vec3 pearl=mix(vec3(.68,.31,.098),vec3(1.2,.6,.19),west);
        sky=mix(sky,vec3(.058,.112,.235),warm*(1.-west)*.44);
        sky+=warm*(pearl*(.115*wisps+.24*rim)+vec3(.027,.012,.018));
        // Alternate cooler cloud shadows and sunlit edges, using
        // the same cloud field so a gust never moves them apart.
        sky*=1.-.08*wisps*weather.x;
        sky+=weather.x*horizon*wisps*vec3(.052,.044,.035);
        sky+=warm*wisps*(1.-wisps)*vec3(.15,.073,.032);
        vec3 rain=mix(vec3(.026,.042,.062),vec3(.37,.44,.49),weather.x);
        sky=mix(sky,rain,weather.z*(.46+.28*horizon));
        // A low ridge and a nearer, broken treeline beyond the mapped
        // ground. The edge dissolves into haze rather than open sky.
        float hill=.008*sin(band.x*1.7)+.005*sin(band.y*3.+band.x*2.);
        float trees=hill+.0019*sin(band.x*31.+band.y*24.)+.0015*sin(band.x*73.);
        float ridge=1.-smoothstep(hill+.009,hill+.016,direction.y);
        float edge=1.-smoothstep(trees-.003,trees+.003,direction.y);
        vec3 air=mix(horizonTint,vec3(.051,.069,.118),.27);
        sky=mix(sky,air,.52*ridge+.43*edge);
        sky=mix(sky,horizonTint,1.-smoothstep(-.019,.009,direction.y));
        gl_FragColor=vec4(sky,1.);
      `);
    sky.needsUpdate=true;
  }
  relight(sun) {
    const {atmo:at,scene,P}=this.W;
    const {glow,night,low}=horizonLight(Math.sin(sun.alt));
    this.weather.x=sun.day;
    this.weather.y=glow;
    at.sky.visible=true;
    scene.background=null;
    const haze=new T.Color(0xc1d5da).lerp(new T.Color(0xe7bd9e),low);
    // Match the far silhouettes to the cooler horizon opposite sunset.
    haze.lerp(new T.Color(0x977d77),glow*.91);
    haze.lerp(new T.Color(0x233a56),night);
    if(night>0)haze.lerp(new T.Color(0x765971),glow*night*.26);
    scene.fog.color.copy(haze);
    scene.fog.density=P.fog*(1.09+low*.3+.23*glow);
    // Warm leaf and soil bounce at first light, cooler in the roost.
    at.hemi.groundColor.set(0x78704c).lerp(new T.Color(0x34394a),night);
    at.hemi.color.lerp(new T.Color(0x789cd4),night*.18);
    at.sun.color.lerp(new T.Color(0xffcf99),sun.day*low*.23);
    at.hemi.intensity+=.065*sun.day+.038*glow;
    if(at.clouds) {
      const c=at.clouds.material.uniforms;
      c.sunCol.value.lerp(new T.Color(0x334869),night);
      c.shade.value.lerp(new T.Color(0x13233e),night);
    }
  }
  update(g) {
    const u=this.weather;
    u.z=g.eco?.weather?.storm||0;
    u.w=Math.min(1,g.windStrength??.6);
    const t=g.tour?.replay?.frameTime ?? (g.tour && g.autopilot.on?g.tour.time:g.t);
    this.W.water.userData.uniforms.time.value=t;
    this.time=t;
  }
}
