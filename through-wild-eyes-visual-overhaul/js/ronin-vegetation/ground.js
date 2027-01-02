import { random } from './field.js?v=7f26312366';
import { texture, leaflet } from './foliage.js?v=7f26312366';
import { cockatooUV } from '../cockatoo-uv.js?v=7f26312366';

// Seamless, fine-scale dry stems and leaf fragments. Modulate the existing
// soils with this detail instead of replacing the park's terrain blend.
function thatch(c) {
  const r = random(3707);
  c.fillStyle = '#888774';
  c.fillRect(0, 0, 512, 512);
  // Pool dry and fresh growth in soft, seamless patches. These survive
  // minification so scale and parallax remain readable above the grass.
  for (let i = 0; i < 110; i++) {
    const x = r() * 512, y = r() * 512, radius = 18 + 43 * r();
    const tint = r() < .47 ? '#b9aa75' : '#546e46';
    for (const u of [x - 512, x, x + 512]) for (const v of [y - 512, y, y + 512]) {
      if (u < -radius || u > 512 + radius || v < -radius || v > 512 + radius) continue;
      const spot = c.createRadialGradient(u, v, 0, u, v, radius);
      spot.addColorStop(0, tint + 'a8');
      spot.addColorStop(1, tint + '00');
      c.fillStyle = spot;
      c.fillRect(u - radius, v - radius, radius * 2, radius * 2);
    }
  }
  // Fine ground cover with occasional bent stems growing from the
  // same base. Repeat a whole stroke, including its width, at tile edges.
  for (let i = 0; i < 8300; i++) {
    const x = r() * 512,
      y = r() * 512,
      a = 6.283 * r(),
      l = r() * 16 + 2,
      dx = l * Math.cos(a),
      dy = l * Math.sin(a);
    const colour = 'hsl(' + (39 + 43 * r()) + ',22%,' + (25 + 42 * r()) + '%)';
    const width = .45 + 1.36*r();
    for (const u of x < 20 ? [x, x + 512] : x > 492 ? [x, x - 512] : [x])
      for (const v of y < 20 ? [y, y + 512] : y > 492 ? [y, y - 512] : [y]) {
        if (i % 9 === 0) {
          leaflet(c, u, v, dx, dy, 2.5, 3, colour);
          leaflet(c, u, v, .67*dx - .42*dy, .67*dy + .42*dx, 2, -1, colour);
        } else {
          c.strokeStyle = colour;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(u, v);
          c.quadraticCurveTo(u + dx * 0.5 - 3, v + dy * 0.4, u + dx, v + dy);
          c.stroke();
        }
      }
  }
  // Pack a carpet of curved gum leaves into the existing grass alpha.
  // The shader can vary their amount with shade without another sampler.
  for (let i = 0; i < 65; i++) {
    const x = r()*512, y = r()*512;
    const dir = 6.283*r(), len = 11 + 26*r();
    const dx = Math.cos(dir)*len, dy = Math.sin(dir)*len;
    const w = len*(.094 + .089*r()), curl = len*(r()-.5)*.72;
    const opacity = .38 + .39*r();
    for (const u of [x - 512, x, x + 512]) for (const v of [y - 512, y, y + 512]) {
      if (u < -48 || u > 560 || v < -48 || v > 560) continue;
      leaflet(c,u+1,v+1.5,dx,dy,w,curl,'#49311e9c');
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = opacity;
      leaflet(c,u,v,dx,dy,w,curl,'#fff',true);
      c.restore();
    }
  }
}

// The detailed park used 17 fragment samplers with lighting and shadows.
// WebGL 2 guarantees 16. These four linear normal maps have identical sizes
// and filters, so independent array layers can share a single sampler.
const soilNormals = ['nGravel', 'nAsphalt', 'nMud', 'nLitter'];

function normalLayers(T, uniforms) {
  const maps = soilNormals.map(name => uniforms[name]?.value);
  const first = maps[0], { width, height } = first?.image ?? {};
  if (!width || !height || !maps.every(m => m?.image?.width === width && m.image.height === height)) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const stride = width * height * 4;
    const pixels = new Uint8Array(stride * maps.length);
    // WebGL cannot flip rows during a 3D upload. Match the original 2D maps.
    maps.forEach(({ image, flipY }, layer) => {
      ctx.setTransform(1, 0, 0, flipY ? -1 : 1, 0, flipY ? height : 0);
      ctx.drawImage(image, 0, 0);
      pixels.set(ctx.getImageData(0, 0, width, height).data, layer * stride);
    });
    const layers = new T.DataArrayTexture(pixels, width, height, maps.length);
    for (const key of ['wrapS', 'wrapT', 'minFilter', 'magFilter', 'anisotropy', 'generateMipmaps'])
      layers[key] = first[key];
    layers.needsUpdate = true;
    return layers;
  } catch {
    // Canvas readback can be unavailable in a restricted browser.
    return null;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export function groundLight(T, map, materials, profile, wind) {
  // Reuse the habitat buffer and one sampler for both shade and paths.
  const shade = new T.DataTexture(map.ground, map.width, map.height, T.RGFormat);
  shade.magFilter = T.LinearFilter;
  shade.minFilter = T.LinearMipmapLinearFilter;
  shade.generateMipmaps = true;
  shade.needsUpdate = true;
  const det = texture(T, profile.card, thatch);
  det.wrapS = det.wrapT = T.RepeatWrapping;
  // Two small analytic shadows for the foraging pair, even on Low.
  // The active count avoids paying for them in the air and in the films.
  const pair = { value: [new T.Vector4(), new T.Vector4()] };
  const count = { value: 0 };
  wind.shadeBirds = (actors) => {
    let n = 0;
    for (let i = 0; i < 2; i++) {
      const bird = actors?.[i], body = bird?.model?.root;
      if (!body?.parent || !body.visible || bird.state !== 'ground') continue;
      const dx = Math.sin(bird.yaw), dz = Math.cos(bird.yaw);
      pair.value[n++].set(bird.pos.x - .025*dx,bird.pos.z - .025*dz,dx,dz);
    }
    count.value = n;
  };
  let normals;
  const restore = [];
  for (const [material, fine] of materials) {
    const compile = material.onBeforeCompile,
      previousKey = material.customProgramCacheKey;
    restore.push(() => {
      material.onBeforeCompile = compile;
      material.customProgramCacheKey = previousKey;
      material.needsUpdate = true;
    });
    material.onBeforeCompile = (shader) => {
      compile(shader);
      if (fine && material.normalMap) {
        if (normals === undefined) normals = normalLayers(T, shader.uniforms);
        if (normals) shader.uniforms.rvNormals = { value: normals };
        // If the browser blocks packing, reuse the grass normal at the
        // original soil scales. Keep all colour, path and shadow layers.
        shader.fragmentShader = shader.fragmentShader.replace(
          'uniform sampler2D ' + soilNormals.join(', ') + ';',
          normals ? 'uniform highp sampler2DArray rvNormals;' : '',
        );
        soilNormals.forEach((name, layer) => {
          delete shader.uniforms[name];
          shader.fragmentShader = shader.fragmentShader.replace(
            new RegExp('texture2D[(]' + name + ', *([^)]+)[)]', 'g'),
            normals ? `texture(rvNormals, vec3($1, ${layer}.0))` : 'texture2D(normalMap, $1)',
          );
        });
      }
      shader.uniforms.rvShade = { value: shade };
      shader.uniforms.rvArea = { value: new T.Vector4(map.x0, map.z0, 1 / map.width, 1 / map.height) };
      shader.uniforms.rvSun = wind.sun;
      shader.uniforms.rvUV = cockatooUV;
      shader.uniforms.rvShadow = wind.shadow;
      shader.uniforms.rvForagers = pair;
      shader.uniforms.rvFeeding = count;
      shader.uniforms.rvAxis = wind.axis;
      // Preserve the sampler budget of the full PBR terrain. Its second
      // albedo slot can carry near-field detail as well as meadow colour.
      if (fine) shader.uniforms.tGrass2 = { value: det };
      else shader.uniforms.det = { value: det };
      const coord = fine ? 'vWP.xz' : 'vW',
        tex = fine ? 'tGrass2' : 'det';
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
        uniform vec4 rvShadow; uniform vec2 rvAxis; uniform float rvUV;
        uniform vec4 rvForagers[2]; uniform int rvFeeding;
        uniform sampler2D rvShade; uniform vec4 rvArea; uniform vec3 rvSun;`,
        )
        // Let the turf colour change gradually over tens of metres.
        // The park's narrow grass blend produced repeating bright islands.
        .replace('smoothstep(0.42, 0.68, MAC)', '.76*smoothstep(.28,.79,MAC)')
        .replace(
          'col = mix(col, texture2D(tLitter',
          `
          col *= vec3(.98,1.055,.923);
          col = mix(col, texture2D(tLitter`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 localGround=${coord};
          // Soft contact on both terrain grids, including Low without PCF.
          vec2 dAnimal=(localGround-rvShadow.xy)*rvShadow.z;
          float across=dot(dAnimal,vec2(rvAxis.y,-rvAxis.x));
          float falloff=clamp(1.-dot(dAnimal,dAnimal)-1.6*across*across,0.,1.);
          diffuseColor.rgb*=1.-rvShadow.w*falloff*falloff;
          vec2 shadeUV=(localGround-rvArea.xy)*rvArea.zw;
          vec2 habitat=texture2D(rvShade,shadeUV).rg;
          float cover=habitat.r;
          vec4 turf=texture2D(${tex},localGround*.32);
          vec3 stems=turf.rgb;
          float patchTone=${fine ? 'MAC' : 'texture2D(det,localGround.yx*.024).r*2.'};
          // Erode the verges, preserving the mapped centre and both banks.
          float verge=habitat.g*(1.-habitat.g);
          float wear=smoothstep(.31,.69,patchTone);
          float chips=clamp(2.6*(stems.r-.22)+.62*(wear-.5),-.61,.61);
          float path=(habitat.g+chips*verge)*${fine ? '(1.-max(SPL.g,SPL.b))' : '1.'};
          float meadow=(${fine ? '1.-max(SPL.r,max(SPL.g,SPL.b))' : '.65'})*(1.-path);
          float sunGap=smoothstep(.15,.33,stems.g+.17*(patchTone-.46));
          // Blend from fine straw at foot height into broad, muted
          // sweeps of dry turf and blue-green grass across the lawn.
          float wide=smoothstep(5.,31.,vViewPosition.z);
          vec3 grain=mix(vec3(.41)+stems*2.6,vec3(.83)+stems*.79,wide);
          diffuseColor.rgb*=mix(vec3(1.),grain,meadow);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.22,1.04,.78),vec3(.69,1.11,1.16),wear),meadow*(1.-.55*cover));
          float fallen=(1.-turf.a)*meadow*(.72+.28*cover)*(.5+.5*sunGap);
          vec3 rust=mix(vec3(.29,.115,.037),vec3(.64,.453,.19),wear);
          diffuseColor.rgb=mix(diffuseColor.rgb,rust,fallen);
          // Muted sandstone and warm scuffed verges on both terrain grids.
          float centre=smoothstep(.23,.79,path);
          vec3 gravel=mix(vec3(.29,.181,.088),vec3(.52,.391,.238),centre)*(.68+.94*stems.g+.21*patchTone);
          diffuseColor.rgb=mix(diffuseColor.rgb,gravel,path*(.33+.33*centre));
          // Pale worn centres and a seed-strewn shoulder. All the
          // variation comes from the existing two-channel habitat map.
          vec3 shoulder=mix(vec3(.14,.125,.059),vec3(.26,.19,.08),wear);
          diffuseColor.rgb=mix(diffuseColor.rgb,shoulder,verge*(.12+.38*sunGap)*(1.-cover));
          diffuseColor.rgb*=1.-.25*path*(1.-centre);
          diffuseColor.rgb+=meadow*wide*(1.-cover)*vec3(.009,.013,.006)*sunGap;
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,.78,.67),cover*meadow);
          // Carry the blade colours into the mapped lawn between tufts.
          // Keep the paths, exposed soil and fallen leaves as landmarks.
          if(rvUV>0.){
            float lawn=meadow*(1.-fallen)*smoothstep(-.02,.045,diffuseColor.g-.87*diffuseColor.r);
            vec3 turfColour=diffuseColor.rgb*vec3(.43,.94,.9);
            turfColour.b+=.54*diffuseColor.g;
            diffuseColor.rgb=mix(diffuseColor.rgb,turfColour,rvUV*lawn);
          }
          // Soft cast shade from the habitat map extends beyond the real
          // shadow camera. Reuse the former wide turf sample on High.
          ${profile.simple ? '' : `
          vec2 castUV=rvSun.xz*(9./max(.42,rvSun.y))*rvArea.zw;
          float castShade=texture2D(rvShade,shadeUV+castUV).r;
          float farLawn=smoothstep(18.,75.,vViewPosition.z);
          diffuseColor.rgb*=1.-vec3(.49,.41,.26)*castShade*(.26+.74*farLawn)*(1.-.42*sunGap);`}
          diffuseColor.rgb*=1.-cover*(.59-.35*sunGap);
          diffuseColor.rgb*=1.-.33*smoothstep(.78,1.,cover);
          for(int i=0; i<rvFeeding; ++i) {
            vec4 bird=rvForagers[i];
            vec2 offset=localGround-bird.xy;
            float side=dot(offset,vec2(bird.w,-bird.z));
            float contact=clamp(1.-12.*dot(offset,offset)-23.*side*side,0.,1.);
            diffuseColor.rgb*=1.-${profile.simple ? '.72' : '.56'}*contact*contact;
          }
        `,
        );
    };
    material.customProgramCacheKey = () => 'ronin-ground-uv-' + fine;
    material.needsUpdate = true;
  }
  return () => {
    for (const fn of restore) fn();
    delete wind.shadeBirds;
    shade.dispose();
    normals?.dispose();
    det.dispose();
  };
}
