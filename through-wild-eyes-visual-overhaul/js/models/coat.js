import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {foxSight} from '../fox-light.js?v=4830a810e6';
import { cockatooUV } from '../cockatoo-uv.js?v=4830a810e6';
// Wildlife UVs are authored in pixels on the original 1254 square atlas.
// Ship a 1024 square WebP for mipmapping on WebGL 1. A failed texture must
// never interrupt a flight. The vertex colours double as a fallback palette.
const wildlifeSkin = typeof Image === "undefined" ? null : new Image();
if (wildlifeSkin) wildlifeSkin.src = new URL("wildlife.webp", location.href).href;

function animalMaterial(scene) {
  if (scene.userData.coat) return scene.userData.coat;
  const T = THREE;
  const flat = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  flat.needsUpdate = true;
  const uniforms = {
    cockatooUV, foxSight,
    atlas: { value: flat },
    ready: { value: 0 },
    furDrift: { value: 0 },
    rainFilm: { value: 0 },
    moonRim: { value: 0 },
    pin: { value: 0 },
    colonyTime: { value: 0 },
    sunDirection: { value: new T.Vector3(63, 78, -40) },
    directLight: { value: 1 },
    skyPhase: { value: scene.userData.skyPhase || 0 },
  };
  function install() {
    if (!wildlifeSkin.naturalWidth) return;
    const tex = new T.Texture(wildlifeSkin);
    tex.anisotropy = 2;
    tex.needsUpdate = true;
    uniforms.atlas.value = tex;
    uniforms.ready.value = 1;
    flat.dispose();
  }
  if (wildlifeSkin) {
    if (wildlifeSkin.complete) install();
    else wildlifeSkin.addEventListener("load", install, { once: true });
  }
  // Coordinates on the texture follow each joint. Luminance variation is
  // retained in shadow. A thin backlit membrane transmits the sun differently
  // from feathers or guard hairs. The eye glint follows the camera.
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexColors: true,
    vertexShader: `
    #include <morphtarget_pars_vertex>
    #include <skinning_pars_vertex>
    attribute vec3 surface;
    uniform float furDrift, colonyTime, rainFilm;
    varying vec3 n,v,paint,info,crown,localPoint;
    varying vec2 coord;
    void main(){
      vec3 transformed=position;
      #include <morphtarget_vertex>
      vec3 objectNormal=normal;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      vec4 local=vec4(transformed,1.);
      // Only the fox guard hairs carry tag 1.25. The gradient in
      // vertex tint keeps their roots buried in the mantle.
      if(surface.z==1.25){
        float tip=smoothstep(.64,1.,surface.y);
        local.xz+=tip*furDrift*vec2(.0014,.003);
        // The roots remain seated as wet tips lie in the coat direction.
        local.xy-=tip*rainFilm*position.xy*.039;
        local.z+=tip*rainFilm*.0024;
      }
      vec3 direction=objectNormal;
      #ifdef USE_INSTANCING
        // A resting cluster breathes and sways independently below fixed toes.
        float phase=dot(instanceMatrix[3].xz,vec2(.81,2.3));
        float lower=smoothstep(.05,.31,-local.y);
        local.xz*=1.+.012*lower*sin(phase+2.4*colonyTime);
        local.x+=.006*lower*sin(phase+colonyTime*1.12);
        local=instanceMatrix*local;
        direction=mat3(instanceMatrix)*direction;
      #endif
      n=normalMatrix*direction;
      vec4 point=modelViewMatrix*local;
      v=-point.xyz;
      paint=color;
      localPoint=position;
      // Preserve the round cornea while the eyelid moves over it. The
      // existing scale track drives aperture and survives tour playback.
      if(surface.z>4.05){
        float gap=length(modelViewMatrix[1].xyz)/max(.001,length(modelViewMatrix[0].xyz));
        localPoint.x=clamp(gap,0.,1.);
        local.y/=max(.015,gap);
        point=modelViewMatrix*local;
        v=-point.xyz;
      }
      info=surface;
      coord=uv;
      // A second UV projection on the skull avoids stretching the profile
      // across the brow. Stay clear of the painted pupil and ear.
      crown=vec3((962.+position.z*2010.+position.x*460.)/1254.,1.-(272.+position.x*844.+position.z*320.)/1254.,
        surface.z==1.125 ? smoothstep(.003,.021,position.y+max(0.,-position.z-.023)*.88) : 0.);
      // Project the dorsal muzzle along the hair direction. The profile
      // projection alone reflects the two cheeks across the nasal ridge.
      if(surface.z==1.125 && position.z<-.013){
        vec2 bridge=vec2(970.+position.z*3200., 980.+position.x*2190.+position.z*590.)/1254.;
        crown.xy=mix(crown.xy,bridge,smoothstep(.013,.042,-position.z));
        crown.z*=1.-smoothstep(.053,.067,-position.z);
      }
      gl_Position=projectionMatrix*point;
    }`,
    fragmentShader: `
    varying vec3 n,v,paint,info,crown,localPoint;
    varying vec2 coord;
    uniform float skyPhase,ready,directLight,rainFilm,pin,moonRim,cockatooUV,foxSight;
    uniform vec3 sunDirection;
    uniform sampler2D atlas;
    // A small, stable colour variation along a hair or a feather barb.
    // Attenuate the fine layer once it would be smaller than a pixel.
    float grain(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
      a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z);
    }
    float fibres(vec2 p){
      vec2 q=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(grain(q),grain(q+vec2(1.,0.)),f.x),
                 mix(grain(q+vec2(0.,1.)),grain(q+1.),f.x),f.y)-.5;
    }
    // Illustrative false colour, not a measured reflectance map. The
    // markings live on the rest pose and individual vanes, so even a
    // folded, flexing or replayed wing carries its own pattern.
    vec3 plumeTint(float kind,vec3 p,float mm){
      vec3 pearl=vec3(.89,.91,1.08);
      vec3 lilac=vec3(.60,.46,1.17);
      vec3 ice=vec3(.44,.96,1.19);
      if(kind<.1){
        // A soft arc behind each cheek, fading towards the bill.
        vec2 ear=(p.yz-vec2(-.019,.013))/vec2(.029,.037);
        float cheekMask=1.-smoothstep(.42,1.35,dot(ear,ear));
        return mix(pearl,mix(ice,lilac,cheekMask),cheekMask*smoothstep(.012,.039,abs(p.x)));
      }
      if(kind<.15) return mix(pearl,ice,.57*smoothstep(-.04,.084,p.y));
      if(kind<.34){
        // Short upper coverts meet the inner fan in a blue shoulder.
        vec2 d=vec2(coord.x,1.-coord.y)*1254.-vec2(55.,736.);
        float along=d.y-d.x*(117./220.);
        return mix(pearl,ice,smoothstep(-29.,49.,along));
      }
      if(kind<.41){
        // Reconstruct the long and transverse axes of each flight or
        // tail feather. A curved lilac band gives way to pale tips.
        vec2 d=vec2(coord.x,1.-coord.y)*1254.-vec2(387.,987.);
        float across=abs(dot(d,vec2(195.,-184.))/5317.);
        float along=dot(d,vec2(13.,15.))/5317.+.115*across*across;
        float band=1.-smoothstep(.06,.23,abs(along-.76));
        float shaft=1.-smoothstep(.02,.14,across);
        vec3 vane=mix(pearl,ice,smoothstep(.14,.61,along));
        return mix(mix(vane,lilac,band),vec3(1.),.55*shaft*(1.-smoothstep(1.,4.,mm)));
      }
      // Folded coverts fall in overlapping arcs from the shoulder.
      float sweep=p.z-.61*p.y+2.8*p.y*p.y;
      float ripple=.5+.5*cos(117.*sweep);
      float scallop=ripple*(1.-smoothstep(4.,17.,mm));
      vec3 mantle=mix(ice,lilac,.26+.65*smoothstep(-.08,.16,sweep));
      return mix(mantle,pearl,.09+.43*scallop);
    }
    void main(){
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
      vec3 V=normalize(v);
      vec3 L=normalize(mat3(viewMatrix)*sunDirection);
      vec3 U=mat3(viewMatrix)*vec3(0.,1.,0.);
      float sky=.5+.5*dot(N,U), light=dot(N,L);
      float grazing=1.-abs(dot(N,V));
      float edge=grazing*grazing;
      float dusk=1.-abs(skyPhase-1.);
      float night=max(skyPhase-1.,0.);
      vec3 ambient=mix(vec3(.35,.32,.31),vec3(.75,.82,.93),sky);
      ambient*=mix(vec3(1.),vec3(.77,.76,.98),dusk);
      ambient*=mix(vec3(1.),vec3(.30,.41,.65),night);
      vec3 sun=mix(vec3(.58,.53,.42),vec3(.74,.37,.19),dusk);
      sun*=directLight*mix(vec3(1.),vec3(.33,.45,.74),night);
      vec3 tint=ambient+sun*smoothstep(-.20,1.,light);
      // Keep the atlas pupil only on the moving eye dome. Use blue-grey
      // orbital skin underneath so a closed lid hides the pupil completely.
      vec2 st=coord;
      if(info.z<.5){
        vec2 eye=coord*1254.-vec2(260.,1032.);
        if(dot(eye,eye)<625.) st.y=(1064.+.28*eye.y+.004*eye.x*eye.x)/1254.;
      }
      // Hide the atlas pupil underneath the fox's blinking cornea.
      if(abs(info.z-1.125)<.03){
        vec2 d=coord*1254.-vec2(875.,1047.);
        st.y=mix((1008.+.22*d.y)/1254.,st.y,smoothstep(520.,1050.,dot(d,d)));
      }
      // Unmapped parts (e.g. claws) have no valid texture coordinates.
      // Sampling them can turn even a zero-weight mix black in WebKit.
      vec3 photo=info.x > 0. ? texture2D(atlas,st).rgb : paint;
      if(crown.z>0.) photo=mix(photo,texture2D(atlas,crown.xy).rgb,crown.z*.91);
      float useMap=ready*min(1.,info.x);
      vec3 base=mix(paint,photo*photo, useMap)*info.y;
      float kind=info.z;
      vec3 P=localPoint;
      float mm=length(fwidth(P))*1000.;
      float fine=1.-smoothstep(.22,1.15,mm);
      // White contour feathers wrap around the head and breast. Project
      // the front onto a clean patch so both sides meet without a hard
      // mirror line, repeated bill or stretched crest at the nape.
      if(abs(kind-.0625)<.018 || abs(kind-.125)<.018){
        bool face=kind<.1;
        float mid=1.-smoothstep(.011,.046,abs(P.x));
        float back=smoothstep(.001,.037,P.z);
        vec2 headPatch=vec2(418.+P.x*1340.+P.z*440.,370.-P.y*1860.+P.z*300.);
        vec2 bib=vec2(374.+P.x*1670.,423.+P.z*826.+P.y*432.);
        vec2 tile=face ? headPatch : bib;
        vec3 feather=texture2D(atlas,vec2(tile.x,1254.-tile.y)/1254.).rgb;
        float mask=face ? max(mid*.93,back*.75) : .66+.18*mid;
        base=mix(base,feather*feather*info.y,mask*ready);
        if(face){
          // The short cream malar feathers shade the sides of the beak.
          float cheek=smoothstep(.01,.045,abs(P.x))*(1.-smoothstep(-.014,.0,P.y));
          base*=mix(vec3(1.),vec3(1.03,1.,.9),cheek*.6);
          float cere=1.-smoothstep(.022,.051,length(vec3(P.x, P.y*1.7, P.z+.063)));
          base*=1.-.38*cere;
        }
        if(fine>.0){
          float tufts=fibres(vec2((P.z-.61*P.y)*208.,(P.x+.63*P.y+.28*P.z)*2470.));
          base*=1.+.147*tufts*fine;
        }
      }
      if(abs(kind-3.0625)<.015){
        // Longitudinal growth lines in the horn follow the hooked tip.
        base=mix(base,vec3(.041,.039,.043)*info.y,.91*(1.-smoothstep(.003,.024,abs(P.x))));
        if(fine>0.){
          float ridge=abs(P.x)*1780.+P.y*P.x*7800.;
          float grooves=fibres(vec2(ridge*1.6,P.y*160.));
          float seams=fibres(vec2(ridge*.32,P.y*42.));
          base*=1.+fine*(.38*grooves+.37*seams);
        }
      }
      if(abs(kind-.1875)<.02){
        vec2 feather=vec2(coord.x,1.-coord.y)*1254.;
        float t=(feather.x-402.)/141.;
        float e=(feather.y-75.-47.*t-15.*sin(3.14159*t))/5.;
        float shaft=1.-smoothstep(.015,.115,abs(e));
        base=mix(base,vec3(1.,.847,.026)*info.y,.61);
        base*=.81+.21*shaft+.18*t+.061*fibres(vec2(t*92.-abs(e)*3.,e*4.));
      }
      if(abs(kind-.375)<.02){
        // Recover the vane coordinates from the existing atlas mapping.
        // Both half-webs run diagonally outwards from a bright, fine shaft.
        vec2 d=vec2(coord.x,1.-coord.y)*1254.-vec2(387.,987.);
        float e=dot(d,vec2(195.,-184.))/5317.;
        float coverage=.93-.073*abs(e);
        // A vane spans only a few pixels in flight. Stop sampling its
        // individual barbs once the screen-space fade reaches zero.
        if(mm<3.){
          float t=dot(d,vec2(13.,15.))/5317.;
          float line=1.-smoothstep(.016,.067,abs(e));
          float barb=fibres(vec2(145.*t-11.*abs(e),1.85*e));
          float nearVane=1.-smoothstep(.5,3.,mm);
          // Short irregular splits at the edge of each outer web.
          float split=smoothstep(.58,.94,abs(e))*smoothstep(.18,.91,t)
            *smoothstep(.89,.99,sin(t*158.-abs(e)*8.+barb));
          coverage*=1.+nearVane*(.163*line+.128*barb-.24*split);
        }
        base*=coverage;
      }
      if(abs(kind-.4375)<.025 && fine>0.){
        float down=fibres(vec2((P.y*2.2+P.z)*845.,P.z*142.));
        float breakUp=fibres(vec2((P.z-.62*P.y)*489.,P.y*96.));
        base*=1.+fine*(.14*down+.075*breakUp);
      }
      // Grizzled grey face, retaining the dark eye mask and nasal leather.
      if(abs(kind-1.125)<.03){
        float silver=dot(base,vec3(.299,.587,.114));
        base=mix(base,vec3(1.03,1.045,1.07)*silver,.68);
        // Keep the full patch behind the ear, free from atlas edge streaks.
        vec2 nape=vec2(957.+P.z*1740.+P.x*680.,287.-P.y*1650.+P.z*680.);
        vec3 fluff=texture2D(atlas,vec2(nape.x,1254.-nape.y)/1254.).rgb;
        float brow=smoothstep(.004,.018,P.y)*smoothstep(-.05,-.02,P.z);
        float rear=max(.74*brow,smoothstep(-.003,.014,P.z));
        base=mix(base,vec3(dot(fluff*fluff,vec3(.3,.57,.13)))*vec3(1.04,1.015,1.)*info.y,ready*rear);
        float frost=smoothstep(-.042,-.01,P.z);
        base=base*(.69+.61*frost)+vec3(.031,.032,.034)*frost;
        float malar=smoothstep(-.042,-.018,P.z)*(1.-smoothstep(-.019,.002,P.y));
        base+=vec3(.029,.027,.026)*malar;
        // A dark band of short hair frames the exposed orbital rim.
        vec2 socket=(P.yz-vec2(.004,-.0195))/vec2(.014,.016);
        base*=.38+.62*smoothstep(.42,1.69,dot(socket,socket));
        float ruff=smoothstep(.002,.041,P.z-P.y*.68);
        base*=mix(vec3(1.),vec3(1.14,.87,.73),ruff);
        // The side photograph has no coverage below the chin or across
        // the nasal bridge. Turn the hair around the muzzle in local space.
        float muzzle=1.-smoothstep(-.053,-.027,P.z);
        float under=(1.-smoothstep(-.03,-.013,P.y))*(1.-smoothstep(.006,.019,abs(P.x)));
        vec3 shortCoat=mix(vec3(.137,.137,.14),vec3(.026,.021,.022),muzzle);
        base=mix(base,shortCoat*info.y,max(.79*muzzle,.93*under));
        float grey=smoothstep(.001,.025,P.z);
        base=mix(base,vec3(.205,.201,.196)*info.y,.57*grey);
      }
      if(abs(kind-1.)<.025 || abs(kind-1.25)<.025){
        // The front of the mantle turns towards the jaw. Dark underfur
        // shows between the brighter, longer hairs on the shoulder.
        float throat=1.-smoothstep(-.297,-.248,P.z);
        vec2 collar=vec2(1081.+P.x*1860.+P.y*560.,388.+(P.z+.26)*1600.+P.y*420.);
        vec3 fur=texture2D(atlas,vec2(collar.x,1254.-collar.y)/1254.).rgb;
        base=mix(base,fur*fur*info.y,.63*throat*ready);
        base=mix(base,vec3(dot(base,vec3(.3,.6,.1))),.64*throat);
        base*=1.-.23*throat;
        // A second projection follows the sweep of the collar where the
        // mirrored UVs pinch together. Use coat colours when the atlas fails.
        float centre=1.-smoothstep(.002,.042,abs(P.x));
        vec2 brush=vec2(1088.+P.x*1690.+P.y*260.,400.+(P.z+.234)*1480.+P.y*437.);
        vec3 ruff=texture2D(atlas,vec2(brush.x,1254.-brush.y)/1254.).rgb;
        float band=smoothstep(-.302,-.264,P.z)*(1.-smoothstep(-.221,-.169,P.z+.013*sin(P.x*71.)));
        vec3 chest=mix(vec3(.04,.031,.028),vec3(.36,.11,.038),band);
        vec3 mantle=mix(chest,ruff*ruff,.53*ready*band);
        base=mix(base,mantle*info.y,.28+.55*centre);
      }
      if(abs(kind-1.375)<.02){
        // Ankle fur is combed along the shank's UVs, even when inverted.
        vec2 leg=vec2(coord.x,1.-coord.y)*1254.-vec2(935.,531.);
        base=mix(paint,photo*photo,.28*ready)*info.y;
        if(mm<1.8) base*=1.+.59*fibres(vec2(leg.x*.82,leg.y*.11))*(1.-smoothstep(.4,1.8,mm));
      }
      if(kind>.95 && kind<1.32 && info.x>.5 && fine>.0){
        float skull=1.-step(.04,abs(kind-1.125));
        float r=length(P.xy);
        float direction=atan(P.y,abs(P.x)+.0001);
        vec2 strand=vec2(direction*mix(98.,71.,skull)+P.z*82.,P.z*147.+r*61.);
        strand.x+=2.1*sin(7.*direction+P.z*71.)+1.6*sin(strand.y*.87+direction*9.);
        float snout=skull*(1.-smoothstep(-.056,-.027,P.z));
        vec2 velvet=vec2(P.x*1520.+P.y*745.+P.z*270.,P.z*480.-P.y*290.);
        strand=mix(strand,velvet,snout);
        float tuft=fibres(strand*vec2(.38,.74));
        float hair=fibres(vec2(strand.x*2.13+2.7*tuft,strand.y*1.17));
        base*=1.+fine*(.47*tuft+.79*hair);
        base+=fine*(1.-.86*snout)*max(.0,hair-.19)*mix(vec3(.14,.061,.018),vec3(.29,.296,.31),skull);
      }
      if(abs(kind-3.125)<.025 && fine>0.){
        base*=1.+fine*.48*fibres(P.xy*4800.);

      }
      // Height from the painted fur and vein luminance. Screen derivatives
      // give the tangent directions without storing a second atlas.
      float height=dot(photo,vec3(.299,.587,.114));
      vec3 dx=dFdx(v),dy=dFdy(v);
      vec3 gradient=normalize(dx)*dFdx(height)+normalize(dy)*dFdy(height);
      if(kind>.5 && kind<2.5){
        N=normalize(N+.76*gradient);
        tint*=1.+clamp(dot(gradient,L),-.14,.14);
      }
      float gloss=max(dot(normalize(L+V),N),0.);
      vec3 result=base*tint;
      // Sulphur wash on the ventral flight vanes, brightest against sun.
      // Cockatoo vanes have consistent dorsal winding on both mirrored
      // wings. Use the anatomical underside even in a steep bank.
      if(kind>.28 && kind<.4 && !gl_FrontFacing){
        float tip=kind>.34 ? smoothstep(487.,563.,coord.x*1254.) : .48;
        float wash=(1.-.90*tip)*(.94+.06*smoothstep(.01,.09,abs(P.z)));
        result*=mix(vec3(1.),vec3(1.13,1.08,.43),wash);
        result+=vec3(.135,.128,.034)*(.65*ambient+sun*(.38+.62*max(-dot(L,V),0.)))*wash;
      }
      if(kind==.25){
        float below=smoothstep(.02,.87,-dot(N,mat3(viewMatrix)*vec3(0.,1.,0.)));
        result*=mix(vec3(1.),vec3(1.,.964,.694),below);
        result+=below*sun*max(-dot(L,V),0.)*vec3(.125,.099,.033);
      }
      if(kind<1.5){
        result+=base*edge*(.14+sky*.16)*tint;
        if(kind>.5) result+=sun*edge*vec3(.11,.076,.05)*max(.05,-dot(L,V));
      }else if(kind<2.5){
        float back=max(-dot(L,V),0.);
        // Dark skin over the digits, warmer transmitted light between them.
        float web=smoothstep(.17,.39,info.y);
        base=mix(base,vec3(dot(base,vec3(.3,.5,.2))),.86-.32*back*web);
        base*=vec3(.91,.95,1.01)*(1.-.28*back);
        result=base*(.72*ambient+sun*(.22+back*1.56+max(light,0.)*.43))+
               sun*(.033*pow(gloss,18.)+.015*edge);
        float through=web*back*(.08+.92*abs(light));
        result+=sun*through*vec3(.26,.098,.046)*smoothstep(.14,.54,height);
        // Indirect sky light catches the folds even when the sun is behind
        // cloud. Keep dense finger margins dark and avoid a night glow.
        result+=ambient*web*(.012+.026*edge)*vec3(1.,.84,.82);
        // In the open-wing atlas the long axis runs from root to wrist.
        // Subdividing tributaries and flexion creases follow the UVs into
        // the folded pleats and fade with pixel size on thin silhouettes.
        if(web>0. && mm<2.7){
          vec2 stWeb=vec2(coord.x,1.-coord.y)*1254.-vec2(651.,657.);
          float across=stWeb.x+.24*stWeb.y;
          float vein=across*.025+.21*sin(stWeb.y*.032+across*.02);
          float stem=abs(fract(vein)-.5);
          float fineLine=abs(fract(vein*3.+.52*sin(stWeb.y*.045))-.5);
          float vessels=(1.-smoothstep(.008,.038,stem))+
              .52*(1.-smoothstep(.005,.062,fineLine))*(1.-smoothstep(.12,.43,stem));
          float crease=sin(across*.61+.52*sin(stWeb.y*.095));
          result*=1.+web*(1.-smoothstep(.55,2.7,mm))*(.051*crease-.26*vessels);
        }

      }else if(abs(kind-3.375)<.018){
        // Tarsal scales use distance along the undeformed digit. Their
        // repeated bands remain attached through flexion and grip replay.
        float scales=.76;
        if(mm<3.2){
          float scute=fract((info.y-.75)*30.);
          float band=smoothstep(.0,.15,scute)*(1.-smoothstep(.62,1.,scute));
          float fleck=fibres(P.xz*912.+P.y*821.);
          scales+=(1.-smoothstep(.9,3.2,mm))*(.61*band+.72*fleck);
        }
        result*=scales;
        result+=sun*(.046*pow(gloss,17.)+.017*edge);
      }else if(kind<3.5){
        result+=sun*(.17*pow(gloss,32.)+.06*edge);
      }else if(kind>4.05){
        // Dark limbal ring, warm iris and moving reflection on the cornea.
        // The eye dome has its own local coordinates and no baked glint.
        bool bat=kind>4.2;
        vec2 p=P.zy/(bat?vec2(.00695,.0072):vec2(.0061,.0058));
        float r=length(p);
        float angle=atan(p.y,p.x+.0001);
        float fibre=fine>0. ? fibres(vec2(angle*39.,r*3.)) : 0.;
        float size=.575+.16*night-(bat?0.:.23*pin);
        float pupil=smoothstep(size,size+.085,r);
        float iris=pupil*(1.-smoothstep(.76,.98,r));
        vec3 irisTint=bat?vec3(.088,.032,.009):vec3(.046,.025,.016);
        vec3 pigment=vec3(.0035,.0028,.003)+irisTint*iris*(1.+fine*fibre*.97);
        vec3 mirror=reflect(-V,N);
        float horizon=dot(mirror,U);
        vec3 reflection=ambient*(.004+.036*smoothstep(.04,.62,horizon));
        float glint=pow(max(0.,dot(mirror,normalize(U+.76*V+.3*L))),150.);
        // Preserve the irregular iris markings of the painted eye beneath
        // the reflection. Suppress the bright highlight baked into the atlas.
        pigment+=ready*iris*min(vec3(.021),photo*photo*.17);
        result=pigment*tint+reflection+ambient*.045*edge+
          sun*1.7*pow(gloss,168.)+(.76*ambient+.68*sun)*glint;
        // A broad upper-lid shadow seats the cornea in the socket.
        result*=1.-.27*smoothstep(.26,.9,p.y);
        result*=1.-.5*smoothstep(.79,1.,r);
        if(P.x<.995){
          float edgeY=sqrt(max(0.,1.-p.x*p.x));
          float seam=(bat?-.14:.14)*(1.-P.x)*edgeY;
          float opening=abs(p.y-seam)-(1.12*P.x-.078)*edgeY;
          vec3 lid=bat?vec3(.046,.026,.019):vec3(.32,.365,.414);
          lid*=tint*(.77+.18*edgeY)*(.52+.48*smoothstep(.012,.115,abs(opening)));
          result=mix(result,lid,smoothstep(-.045,.035,opening));
        }
      }else{
        result+=sun*1.65*pow(gloss,130.)+ambient*(.095*edge+.047*pow(sky,7.));
      }
      // Broad reflected sky and transmitted sunset on guard hair and webbing.
      // Preserve the eye and dark claws. There is no outline pass.
      if(kind>.5 && kind<2.5){
        float skyLight=smoothstep(.02,.91,sky);
        float membrane=step(1.5,kind);
        // A backlit wing reads as a silhouette against the reflected sky.
        result*=1.-.26*dusk*membrane;
        result+=mix(vec3(.054,.075,.135)*night,vec3(.084,.041,.019),dusk)
          *(.24+.76*skyLight)*(.05+.95*edge)*(1.-.84*membrane);
        // Keep reflected moonlight on the flying player. Normal incidence
        // alone loses the outline of a stretched, nearly planar membrane.
        // A broad, cool sky bounce close to the lens. Keep warm ruff
        // pigment, deep folds and a dark muzzle. Ambient colony sprites
        // and distant silhouettes do not get the close-up exposure.
        float local=(1.-smoothstep(1.35,4.5,length(v)))*smoothstep(.72,1.65,skyPhase);
        float facing=max(0.,dot(N,normalize(vec3(-.44,.54,.8))));
        result+=local*(.21+.79*facing)*(base*vec3(.20,.207,.231)+vec3(.009,.012,.019))*(1.-.65*membrane);
        float moon=max(moonRim,.53*local)*smoothstep(.28,1.55,skyPhase);
        if(moon>0.){
          float rim=.024+.017*facing+edge*edge*(.38+.62*skyLight);
          if(membrane>.5){
            float chord=info.x-1.;
            float lead=1.-smoothstep(.0,.22,chord);
            float hem=smoothstep(.82,1.,chord);
            float panel=smoothstep(.18,.37,info.y);
            rim=.016+.056*skyLight*panel+.053*edge+.54*lead+.26*hem;
          }
          result+=vec3(.20,.345,.515)*moon*rim;
        }
      }
      // A muted reflection on the forearm and long digits joins the web
      // highlight as the wrist rolls over. The toes and muzzle stay dark.
      if(abs(kind-3.)<.01 && moonRim>0. && abs(P.x)>.055){
        result+=vec3(.16,.25,.38)*moonRim*smoothstep(.28,1.55,skyPhase)*(.16+.58*sky*sky);
      }
      if(abs(kind-3.125)<.02){
        // The pad retains a narrow moist highlight between nostrils.
        result+=sun*(.23*pow(gloss,69.)+.032*edge);
      }
      if(abs(kind-.1875)<.02){
        result+=vec3(.131,.107,.004)*(.54+.46*max(0.,-light))*(1.-.76*night);
      }
      if(abs(kind-3.25)<.02){
        result*=.81;
        result+=sun*vec3(.119,.035,.014)*max(0.,-dot(L,V))*(.32+.68*edge);
      }
      if(kind<2.5 && rainFilm>.002){
        float film=rainFilm*(.63+.37*sky);
        // Wet fibres darken in clumps. Keep pale feathers less absorbent.
        float clump=1.+.24*sin(coord.x*731.+3.*sin(coord.y*222.));
        result*=1.-(kind<.5?.12:.24)*film*clump;
        result+=film*(.20*sun*pow(gloss,44.)+.10*ambient*edge);
      }
      // Roll off the highlights on white plumage. Preserve the shaft
      // texture in afternoon sun and the existing palette at night.
      if(kind>.04 && kind<.47 && abs(kind-.25)>.02){
        vec3 over=max(result-.57,vec3(0.));
        result=result-over+over/(1.+over*1.65);
        // Only cockatoo feather tags enter this block. Keep the yellow
        // crest and the sulphur wash beneath the flight feathers.
        if(cockatooUV>0. && abs(kind-.1875)>.02){
          float strength=cockatooUV*(kind>.28 && kind<.4 && !gl_FrontFacing ? .38 : 1.);
          result*=mix(vec3(1.),plumeTint(kind,P,mm),strength);
        }
      }
      // Catch the sky on the curve of the mantle and on turning wing
      // membranes. These are depth-tested surfaces, including nearby
      // sleepers. The bright edge moves with the wing, never the camera HUD.
      if(foxSight>0. && kind>.5 && kind<3.2){
        float membrane=step(1.5,kind)*(1.-step(2.5,kind));
        float wing=membrane*smoothstep(.10,.42,abs(P.x));
        float rim=edge*(.32+.68*sky);
        result+=vec3(.48,.71,1.)*foxSight*(.006+.046*rim+.035*wing*(.3+sky));
      }
      gl_FragColor=vec4(result,1.);
      #include <colorspace_fragment>
    }`,
  });
  return (scene.userData.coat = m);
}

// A single indexed mesh for all the surfaces moving with the same bone.
// Each sample is x,y,z, atlas u,v (or null), ambient occlusion / tint.
export function wildlifeMesh(scene) {
  const T = THREE,
    V = T.Vector3,
    material = animalMaterial(scene);
  const { sin, cos, PI } = Math,
    parts = new Map();
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function grid(bone, rows, cols, tint, kind, at) {
    if (!parts.has(bone)) parts.set(bone, { xyz: [], uv: [], tint: [], info: [], index: [] });
    const a = parts.get(bone),
      start = a.xyz.length / 3,
      rgb = new T.Color(tint);
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const [x, y, z, u, v, shade = 1] = at(i / rows, j / cols, i, j);
        a.xyz.push(x, y, z);
        a.uv.push((u || 0) / 1254, 1 - (v || 0) / 1254);
        // The web is fully mapped. Pack its leading-to-trailing coordinate
        // above the atlas flag so the highlight follows the deforming skin.
        a.info.push(u == null ? 0 : kind === 2 ? 1 + j / cols : 1, shade, kind);
        a.tint.push(rgb.r, rgb.g, rgb.b);
        const k = start + i * (cols + 1) + j;
        if (i && j) a.index.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
      }
  }
  function build(bone) {
    const a = parts.get(bone),
      g = new T.BufferGeometry();
    const attr = (key, v, stride = 3) =>
      g.setAttribute(key, new T.Float32BufferAttribute(v, stride));
    attr("position", a.xyz);
    attr("uv", a.uv, 2);
    attr("color", a.tint);
    attr("surface", a.info);
    g.setIndex(a.index);
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    parts.delete(bone);
    return m;
  }
  function finish() {
    for (const bone of parts.keys()) bone.add(build(bone));
  }
  // Parallel transport along a tapering toe, digit, whisker or talon.
  function line(bone, path, tint, sides = 5, kind = 3) {
    let axis;
    const pts = path.map((a) => new V(...a));
    grid(bone, path.length - 1, sides, tint, kind, (t, u, i) => {
      const d = pts[Math.min(pts.length - 1, i + 1)]
        .clone()
        .sub(pts[Math.max(0, i - 1)])
        .normalize();
      if (!axis) axis = Math.abs(d.x) < 0.8 ? new V(1, 0, 0) : new V(0, 0, 1);
      const b = d.clone().cross(axis).normalize();
      axis = b.clone().cross(d);
      const r = path[i][3];
      const p = pts[i]
        .clone()
        .addScaledVector(axis, r * cos(2 * PI * u))
        .addScaledVector(b, r * sin(2 * PI * u));
      return [p.x, p.y, p.z, null, null, 0.75 + 0.25 * t];
    });
  }
  // Cubic contour interpolation. Endpoints and anatomical landmarks are exact.
  function section(points, t) {
    const f = t * (points.length - 1),
      i = Math.min(points.length - 2, Math.floor(f)),
      x = f - i;
    const a = points[Math.max(i - 1, 0)],
      b = points[i],
      c = points[i + 1],
      d = points[Math.min(i + 2, points.length - 1)];
    return b.map(
      (v, k) =>
        v +
        0.5 *
          x *
          (c[k] -
            a[k] +
            x * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + x * (3 * (v - c[k]) + d[k] - a[k]))),
    );
  }
  // Raised, domed corneas over the orbital area, with independent eyelids.
  function eyes(head, centre, radii, uv, tilt, fox) {
    const pair = group(head, 0, centre[1], centre[2]);
    for (const side of [-1, 1]) {
      grid(pair, 7, 22, 0x211714, fox ? 4.25 : 4.125, (t, u) => {
        const a = 2 * PI * u,
          y = sin(a) * t,
          z = cos(a) * t;
        return [
          side * (centre[0] + radii[0] * (1 - t * t) + z * tilt),
          y * radii[1],
          z * radii[2],
          uv[0] + uv[2] * z,
          uv[1] - uv[3] * y,
          fox ? 0.79 : 0.93,
        ];
      });
    }
    if (!fox) {
      pair.name = "Pip eyes";
      return pair;
    }
    return (open) => { pair.scale.y = Math.max(.035, open); };
  }
  return { T, V, group, grid, build, finish, line, section, eyes, material };
}
