window.STYLE=(()=>{const E={value:[0,1,2,3].map(()=>new THREE.Vector4(0,-999,0,0))},g={t:0,i:1},v={value:.15},c={t:-1,next:4,dur:2,peak:1},h={value:0};THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
    float fogF = smoothstep( fogNear, fogFar, vFogDepth ); fogF = fogF * fogF * ( 3.0 - 2.0 * fogF ) * 0.5 + fogF * 0.5;
    vec3 fogC = mix( fogColor * vec3( 1.05, 1.0, 0.95 ), fogColor * vec3( 0.9, 0.96, 1.08 ), fogF );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogF );
  #endif`;let m;function y(e,o={}){if(!m){const t=new Uint8Array([88,88,88,255,150,150,150,255,214,214,214,255,255,255,255,255]);m=new THREE.DataTexture(t,4,1,THREE.RGBAFormat),m.minFilter=m.magFilter=THREE.NearestFilter,m.needsUpdate=!0}return new THREE.MeshToonMaterial(Object.assign({color:e,gradientMap:m},o))}function C(e,o=.35,t=.2){return e.onBeforeCompile=r=>{r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vWP;`).replace("#include <project_vertex>",`#include <project_vertex>
vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
        varying vec3 vWP;
        float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`).replace("#include <color_fragment>",`#include <color_fragment>
        float pn = vn(vWP * ${o.toFixed(3)}) * 0.55 + vn(vWP * ${(o*2.7).toFixed(3)}) * 0.25 + vn(vec3(vWP.x * ${(o*1.2).toFixed(3)}, vWP.y * ${(o*7).toFixed(3)}, vWP.z * ${(o*1.2).toFixed(3)})) * 0.2;
        diffuseColor.rgb *= 1.0 + (pn - 0.5) * ${(t*2).toFixed(3)};
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 0.97, 0.9), smoothstep(0.5, 0.8, pn) * 0.5);`)},e.customProgramCacheKey=()=>"paint"+o+t,e}const F=(e,o,t)=>(e.onBeforeCompile=r=>{r.uniforms.uT=h,r.vertexShader=`uniform float uT;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3]);
        float swy = max(transformed.y, 0.0) * ${o};
        float gu = sin(uT * 2.1 + ip.x * 0.35 + ip.z * 0.22) + 0.5 * sin(uT * 3.7 + ip.x * 0.8 - ip.z * 0.6) + 0.6 * sin(uT * 0.5 + ip.x * 0.05);
        transformed.x += gu * 0.07 * swy; transformed.z += cos(uT * 1.7 + ip.z * 0.3) * 0.045 * swy;
        #endif`)},e.customProgramCacheKey=()=>"sway"+t,e),H=(e,o)=>(e.onBeforeCompile=t=>{t.uniforms.uT=h,t.uniforms.uG=v,t.uniforms.uPush=E,t.vertexShader=`uniform float uT; uniform float uG; uniform vec4 uPush[4]; varying float vGust;
        #ifndef FLOWER
        attribute float aR;
        #endif
        float gh(vec2 p){ p = fract(p * vec2(0.3183, 0.3678)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gh(i), gh(i + vec2(1,0)), f.x), mix(gh(i + vec2(0,1)), gh(i + vec2(1,1)), f.x), f.y); }
        `+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        vGust = 0.0;
        #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3]);
        float cd = distance(ip, cameraPosition);
        float keepF = mix(1.0, 0.2, smoothstep(24.0, 72.0, cd));          // fraction of tufts kept at this distance
        #ifdef FLOWER
        float kp = 1.0;
        #else
        float kp = 1.0 - smoothstep(keepF - 0.12, keepF, aR);
        #endif             // soft per-tuft fade: no visible density band
        float dfade = (1.0 - smoothstep(70.0, 100.0, cd)) * kp; transformed *= mix(0.0, 1.0, dfade);
        float hh = max(transformed.y, 0.0), bend = hh * hh * 3.2;
        float g1 = gn(ip.xz * 0.06 + vec2(uT * 0.9, uT * 0.35)), g2 = gn(ip.xz * 0.23 - vec2(uT * 1.8, -uT * 0.7));
        float g = g1 * 0.75 + g2 * 0.25; vGust = g;
        vec2 wd = vec2(0.85, 0.5);
        float fl = sin(uT * 4.2 + ip.x * 1.7 + ip.z * 1.3) * 0.22;
        vec2 off = wd * (g - 0.3) * 1.5 * bend + vec2(fl * 0.8, -fl * 0.5) * bend;
        off *= uG;
        for (int j = 0; j < 4; j++) {   // blades lean away from the player and flatten, then spring back as the footprint fades
          vec2 dd = ip.xz - uPush[j].xz; float dl = length(dd), f = (1.0 - smoothstep(0.2, 1.7, dl)) * uPush[j].w;
          off += dd / max(dl, 0.05) * f * 0.55 * hh * 2.2; transformed.y *= 1.0 - 0.45 * f;
        }
        transformed.x += off.x; transformed.z += off.y; transformed.y -= length(off) * 0.35 * hh;
        #endif`),t.fragmentShader=`varying float vGust;
`+t.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        diffuseColor.rgb *= 0.88 + vGust * 0.34; diffuseColor.rgb += vec3(0.05, 0.07, 0.0) * smoothstep(0.55, 0.85, vGust);`)},o&&(e.defines={FLOWER:1}),e.customProgramCacheKey=()=>"sway-botw"+(o?"F":""),e);function M(e){const o=[],t=[],r=[],n=new THREE.Vector3;for(const[f,x,u]of e){const p=f.index?f.toNonIndexed():f.clone();p.applyMatrix4(x);const l=p.attributes.position,d=p.attributes.normal;for(let a=0;a<l.count;a++){const s=u(l.getX(a),l.getY(a),l.getZ(a),d.getX(a),d.getY(a),d.getZ(a));o.push(l.getX(a),l.getY(a),l.getZ(a)),t.push(d.getX(a),d.getY(a),d.getZ(a)),r.push(s.r,s.g,s.b)}}const i=new THREE.BufferGeometry;return i.setAttribute("position",new THREE.Float32BufferAttribute(o,3)),i.setAttribute("normal",new THREE.Float32BufferAttribute(t,3)),i.setAttribute("color",new THREE.Float32BufferAttribute(r,3)),i}const G=new THREE.Matrix4,P=new THREE.Quaternion,k=new THREE.Euler,_=new THREE.Vector3,W=new THREE.Vector3,z=(e,o,t,r=0,n=0,i=0,f=1,x=f,u=f)=>G.clone().compose(W.set(e,o,t),P.setFromEuler(k.set(r,n,i)),_.set(f,x,u)),B=(e,o,t,r)=>n=>new THREE.Color().copy(e).lerp(o,Math.max(0,Math.min(1,(n-t)/(r-t))));function N(){const e=document.createElement("canvas");e.width=e.height=128;const o=e.getContext("2d");o.fillStyle="#d9cdb8",o.fillRect(0,0,128,128);for(let r=0;r<8;r++)for(let n=0;n<5;n++){const i=r%2*13,f=26;o.fillStyle=["#e9e0cf","#d8ccb6","#e1d5c0","#cdbfa8","#ded2d0"][(r*3+n*5)%5],o.fillRect(n*f+i-f+2,r*16+2,f-3,13),o.fillRect(n*f+i+2+104,r*16+2,f-3,13)}const t=new THREE.CanvasTexture(e);return t.wrapS=t.wrapT=THREE.RepeatWrapping,t.colorSpace=THREE.SRGBColorSpace,t.anisotropy=4,t}function A(e="rgba(255,255,255,1)",o="rgba(255,255,255,0)"){const t=document.createElement("canvas");t.width=t.height=64;const r=t.getContext("2d"),n=r.createRadialGradient(32,32,2,32,32,31);return n.addColorStop(0,e),n.addColorStop(1,o),r.fillStyle=n,r.fillRect(0,0,64,64),new THREE.CanvasTexture(t)}function $(e,o=11){const r=document.createElement("canvas");r.width=r.height=256;const n=r.getContext("2d");e||(n.fillStyle="#e6e8f8",n.fillRect(0,0,256,256));let i=o;const f=()=>(i=i*16807%2147483647,i/2147483647),x=e?70:220;for(let p=0;p<(e?2:1);p++){i=o;for(let l=0;l<x;l++){const d=f()*256,a=f()*256+(e&&p===0?5:0),s=e?10+f()*30:8+f()*34,U=e?.5:.05+f()*.12,R=f();for(const[T,S]of[[0,0],[256,0],[-256,0],[0,256],[0,-256]]){const w=n.createRadialGradient(d+T,a+S,0,d+T,a+S,s),b=e?p===0?"178,172,222":R<.3?"255,246,236":"255,255,255":R<.5?"255,255,255":"201,196,236";w.addColorStop(0,`rgba(${b},${U})`),w.addColorStop(1,`rgba(${b},0)`),n.fillStyle=w,n.fillRect(d+T-s,a+S-s,s*2,s*2)}}}const u=new THREE.CanvasTexture(r);return u.wrapS=u.wrapT=THREE.RepeatWrapping,u.colorSpace=THREE.SRGBColorSpace,u}function j(e,o=1.05){const t=new THREE.Mesh(e.geometry,new THREE.MeshBasicMaterial({color:2892608,side:THREE.BackSide}));return t.scale.setScalar(o),e.add(t),t}function I(e,o,t,r){const n=E.value;n[0].set(e,o,t,1),g.t+=r;for(let i=1;i<4;i++)n[i].w=Math.max(0,n[i].w-r*.9);g.t>.28&&(g.t=0,n[g.i].set(e,o,t,.85),g.i=g.i%3+1)}return{WINDT:h,WINDG:v,PUSH:E,toon:y,paint:C,sway:F,botw:H,bake:M,mat4:z,grad:B,brickTex:N,softTex:A,cloudTex:$,outline:j,push:I,tick:e=>{h.value+=e*.6,c.t<0&&(c.next-=e,c.next<=0&&(c.t=0,c.dur=1.5+Math.random()*3,c.peak=.6+Math.random()*.8));let o=.15;if(c.t>=0){c.t+=e;const t=Math.sin(Math.PI*Math.min(1,c.t/c.dur));o+=c.peak*t*t,c.t>c.dur&&(c.t=-1,c.next=3+Math.pow(Math.random(),1.6)*27)}v.value+=(o-v.value)*Math.min(1,e*3)}}})();
