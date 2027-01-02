// Each character owns its skeleton. The cached GLBs are templates, never
// mutated by the player, its family, a replay or a second Lab turntable.
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const names = ['Trunk','Ribs','Pelvis','Throat','ScapulaL','ScapulaR','PectoralL','PectoralR'];
const ids = ['flyingfox','cockatoo'];

export async function readSkin(bytes) {
  const {scene} = await new T.GLTFLoader().parseAsync(bytes, '');
  let mesh;
  scene.traverse(o=>{ if(o.isSkinnedMesh) mesh=o; });
  if (!mesh || !names.every(n=>mesh.skeleton.getBoneByName(n))) throw Error('Incomplete flight rig');
  const g=mesh.geometry;
  for(const [key,source] of [['color','_tint'],['surface','_coat']]) {
    if(!g.attributes[source]) throw Error('Missing paint channel');
    g.setAttribute(key,g.attributes[source]);
    g.deleteAttribute(source);
  }
  // glTF stores texture coordinates from the top edge, the park uses bottom-up UVs.
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setY(i,1-uv.getY(i));
  mesh.material.dispose();
  return {scene,mesh};
}

export async function prepareSkins(directory, embedded) {
  const ready={};
  await Promise.all(ids.map(async id=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),10000);
    try {
      let bytes;
      if (embedded) bytes=Uint8Array.from(atob(embedded[id]),c=>c.charCodeAt(0)).buffer;
      else {
        const response=await fetch(directory+'wildlife/'+id+'.glb',{signal:controller.signal});
        if (!response.ok) throw Error(response.statusText);
        bytes=await response.arrayBuffer();
      }
      ready[id]=await readSkin(bytes);
    } catch (e) {
      console.warn('Using painted '+id+' body',e.message);
    } finally { clearTimeout(timer); }
  }));
  return ready;
}

export function fitSkin(model, asset) {
  const bat=!!model.spine;
  const body=model.spine || model.root.getObjectByName('Pip chest');
  const old=body.children.find(o=>o.isMesh && o.name!=='patagium');
  const skin=asset.scene.clone(true);
  const mesh=skin.getObjectByName(asset.mesh.name);
  const source=asset.mesh.skeleton;
  const joints=source.bones.map(b=>skin.getObjectByName(b.name));
  const rig=new T.Skeleton(joints,source.boneInverses.map(m=>m.clone()));
  mesh.bind(rig,asset.mesh.bindMatrix);
  mesh.geometry=asset.mesh.geometry.clone();
  mesh.material=old.material;
  // Match the painted fallback's proportions without moving the wing
  // joints or modifying the shared glTF template.
  skin.scale.copy(old.scale);
  old.removeFromParent();
  old.geometry.dispose();
  body.add(skin);
  model.skin=mesh;

  // Translate muscle insertions in metres in thorax coordinates, preserving
  // the Blender rest frames and the four painted influences per vertex.
  skin.updateMatrixWorld(true);
  const muscle = name=>{
    const bone=rig.getBoneByName(name);
    const rest=bone.position.clone(), offset=new T.Vector3();
    const parentInverse=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();
    return (x,y,z)=>bone.position.copy(rest).add(offset.set(x,y,z).applyQuaternion(parentInverse));
  };
  const ribs=muscle('Ribs'), throat=muscle('Throat'), pelvis=muscle('Pelvis');
  const shoulders=[muscle('ScapulaL'),muscle('ScapulaR')];
  const chest=[muscle('PectoralL'),muscle('PectoralR')];
  const draw=model.pose;
  model.pose=(...args)=>{
    const stroke=draw(...args);
    const state=bat ? args[0] : args[10] || {};
    const t=bat ? state.time : args[1];
    const bank=(bat ? state.roll : args[5])||0;
    const y=bat ? model.head.position.z+.30 : model.head.position.y-.298;
    // The skull, hide and skeleton use the same breath at rest.
    const settled=!state.reduced && (bat ? state.mode==='hang' : state.mode==='perch');
    const breath=settled ? model.respiration() : Math.sin(t*(bat ? 2.63 : 2.74));
    const nod=T.MathUtils.clamp(y,-.05,.05);
    const drive=stroke||0;
    if (bat) skin.scale.copy(old.scale);
    const expansion=settled ? .00155*breath : 0;
    ribs(0,.0013*breath+.44*expansion-.0012*drive,0);
    throat(model.head.position.x*.23, bat ? .002*breath : .21*nod,bat ? nod*.21 : nod*.1);
    pelvis(-.004*bank,-.002*drive,0);
    for(let i=0;i<2;i++){
      const side=i*2-1;
      const effort=drive+.26*side*bank;
      shoulders[i](.0015*side*effort,.008*effort,-.0035*effort);
      chest[i](side*(expansion-.002*effort),-.0018*breath-.6*expansion+.004*effort,.0018*effort);
    }
    return stroke;
  };
  // Base skin precedes the outer layers in the export. Drop only the
  // outermost locks and contour feathers under sustained frame pressure.
  const full=mesh.geometry.index.count;
  const lighter=6*Math.floor(full*.78/6);
  let debt=0;
  model.detail=(fps,fullQuality)=>{
    debt=fullQuality || fps>38 ? 0 : fps<24 ? Math.min(2,debt+1) : debt;
    mesh.geometry.setDrawRange(0,debt===2 ? lighter : full);
  };
}
