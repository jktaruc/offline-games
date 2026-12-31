"""Build the skinned mantle and fit the rest of the animal in Blender 4.3.
Run with blender -b --factory-startup -P sculpt.py -- flyingfox /tmp/studio
The exported skin stays separate from the procedural hands, head and feet.
"""
import bpy
import json
import math
import random
import subprocess
import sys
from math import cos, sin, exp, pi, tau
from pathlib import Path

id, folder = sys.argv[sys.argv.index('--')+1:]
folder = Path(folder).resolve()
folder.mkdir(parents=True, exist_ok=True)
tools = Path(__file__).resolve().parent
game = tools.parents[3] / 'through-wild-eyes-definitive'
bat = id == 'flyingfox'
assert bat or id == 'cockatoo'
rng = random.Random(848 if bat else 221)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
# Park axes are +Y up, -Z forward. Blender uses +Z up.
def blender(p):
    x,y,z = p
    return x,-z,y

def gauss(x, centre, radius):
    return exp(-((x-centre)/radius)**2)

def contour(keys, t):
    f = t*(len(keys)-1)
    i = min(len(keys)-2, max(0, int(f)))
    u = f-i
    return [b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)))
            for a,b,c,d in zip(keys[max(i-1,0)], keys[i], keys[i+1], keys[min(i+2,len(keys)-1)])]

def body_mesh(name, positions, faces, uv):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([blender(p) for p in positions],[],faces)
    mesh.update()
    layer=mesh.uv_layers.new(name="Paint")
    for f in mesh.polygons:
        f.use_smooth=True
        for k in f.loop_indices:
            layer.data[k].uv=uv[mesh.loops[k].vertex_index]
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    return ob

positions, uvs, faces, coat, pigments = [],[],[],[],[]
def patch(rows,cols,point):
    for r in range(rows+1):
        for c in range(cols+1):
            k=len(positions)
            p,u,v,shade,kind,tint=point(r/rows,c/cols)
            positions.append(p)
            uvs.append((u/1254,1-v/1254))
            coat.append((1,shade,kind))
            pigments.append(tint)
            if c and r:
                faces.append((k-cols-2,k-1,k,k-cols-1))

def flying_fox():
    # Noseward end, neck insertion, scapular spine, thoracic barrel,
    # abdominal tuck and the shallow pelvis between the hind legs.
    rings=[(-.300,-.005,.009,.010,290),(-.277,-.005,.033,.034,335),
           (-.257,-.002,.046,.045,375),(-.239,.002,.054,.050,416),
           (-.211,.003,.058,.054,489),(-.180,.004,.054,.052,540),
           (-.148,.004,.049,.045,563),(-.096,.002,.042,.037,585),
           (-.060,.001,.034,.030,597),(-.029,.001,.031,.026,607),
           (.004,.000,.016,.020,610),(.019,0,.0006,.001,614)]
    def skin(t, a):
        z, axis, w, h, v=contour(rings,t)
        side,up=cos(a),sin(a)
        # Paired shoulder relief, a furrow either side of the vertebrae,
        # the hanging lower rib cage and a smaller gluteal bulge.
        scap=gauss(z,-.220+.026*up,.038)*gauss(up,.52,.43)
        chest=gauss(z,-.208,.055)*gauss(up,-.73,.36)
        hip=gauss(z,-.045,.030)*side**2
        hollow=gauss(z,-.103,.048)*gauss(up,.21,.38)
        ridge=.0023*gauss(side,0,.27)*max(0,up)*gauss(z,-.15,.087)
        hood=gauss(z,-.274,.034)*max(0,up)
        x=side*(w+.009*scap+.005*chest+.004*hip-.003*hollow)
        y=axis+up*(h+.004*scap+.012*chest)+ridge-.007*hood
        p=(x,y,z+.013*hood)
        return p,1102+114*up-85*t+9*sin(a*3+9*t),v+8*sin(3*a),.91-.29*t+.03*side,1,(.16,.048,.016)
    patch(42,42,lambda t,u:skin(t,u*tau))
    # Each lock is anchored beneath the skin and combed in two directions
    # along the change in growth at the mantle. Broader undercoat below it.
    for i in range(1250):
        a=i*2.399963
        long=i<385
        t0=rng.uniform(.165,.315) if long else rng.uniform(.087,.75)
        span=rng.uniform(.035,.081)*(-1 if long else 1)
        rise=rng.uniform(.004,.0095) if long else rng.uniform(.002,.006)
        width=rng.uniform(.014,.039)
        bend=rng.uniform(-.114,.114)
        value=rng.uniform(.78,1.16)
        def lock(t,u):
            phi=a+(u*2-1)*width*(1-t*.98)+t*bend
            (x,y,z),U,V,k,_,_=skin(t0+span*t,phi)
            length=-.0012+rise*t*(1.38-.38*t)
            p=(x+length*cos(phi),y+length*sin(phi),z-.006*t*long)
            return p,U,V,(.56+.47*t)*value*(1-.21*t0),1.25,(.31,.086,.021)
        patch(2,1,lock)

if bat:
    flying_fox()
else:
    exec((tools/'cockatoo.py').read_text())

body=body_mesh('Rufous mantle' if bat else 'Contour plumage',positions,faces,uvs)
for name,values in [('_COAT',coat),('_TINT',pigments)]:
    attr=body.data.attributes.new(name,'FLOAT_VECTOR','POINT')
    for elem,value in zip(attr.data,values):
        elem.vector=value

rig=bpy.data.armatures.new('Flight anatomy')
arm=bpy.data.objects.new('Pteropus' if bat else 'Cacatua',rig)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm
arm.show_in_front=True
rig.display_type='STICK'
bpy.ops.object.mode_set(mode='EDIT')
base,thorax,collar,sternum,hips=(-.093,-.188,-.249,-.219,-.04) if bat else (.061,-.021,-.108,-.064,.105)
def bone(name,a,b,parent=None):
    j=rig.edit_bones.new(name)
    j.head=blender(a)
    j.tail=blender(b)
    if parent:
        j.parent=rig.edit_bones[parent]
bone('Trunk',(0,0,base),(0,0,thorax))
bone('Ribs',(0,0,thorax),(0,0,collar),'Trunk')
bone('Throat',(0,0,collar),(0,.003,collar-.042),'Ribs')
bone('Pelvis',(0,0,base),(0,0,hips+.02),'Trunk')
for suffix,s in [('L',-1),('R',1)]:
    bone('Scapula'+suffix,(s*.012,.008,thorax),(s*(.061 if bat else .084),.024,sternum),'Ribs')
    bone('Pectoral'+suffix,(s*.007,-.008,sternum),(s*.032,-.058,thorax),'Ribs')
bpy.ops.object.mode_set(mode='OBJECT')
groups={b.name:body.vertex_groups.new(name=b.name) for b in rig.bones}
for i,(x,y,z) in enumerate(positions):
    side='L' if x<0 else 'R'
    k=.055 if bat else .074
    # The keel remains central. Limit asymmetric flex at the midline.
    pull=min(1,abs(x)/.034)
    weights={'Trunk':gauss(z,base,.062),'Ribs':gauss(z,thorax,k)*.86,
             'Throat':2*gauss(z,collar-.019,.039 if bat else .049),
             'Pelvis':2*gauss(z,hips+.021,.056 if bat else .085),
             'Scapula'+side:2.7*gauss(z,sternum,k)*gauss(y,.027,.039)*pull,
             'Pectoral'+side:2.1*gauss(z,sternum,k)*gauss(y,-.04,.038)*pull}
    strongest=sorted(weights,key=weights.get,reverse=True)[:4]
    total=sum(weights[name] for name in strongest)
    for name in strongest:
        groups[name].add([i],weights[name]/total,'REPLACE')
body.parent=arm
body.modifiers.new('Muscle weights','ARMATURE').object=arm
bpy.ops.export_scene.gltf(filepath=str(game/'wildlife'/f'{id}.glb'),export_attributes=True,
                         export_animations=False,export_skins=True,export_materials='NONE',
                         export_yup=True,export_texcoords=True,export_normals=True)
# The .blend retains the whole character silhouette, editable UVs, a
# packed paint atlas and the animated skin. Guides stay out of the game GLB.
atlas=bpy.data.images.load(str(game/'wildlife.webp'))
atlas.pack()
mat=bpy.data.materials.new('Ronin paint')
mat.use_nodes=True
tree=mat.node_tree
tex=tree.nodes.new('ShaderNodeTexImage')
tex.image=atlas
shader=tree.nodes.get('Principled BSDF')
tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.76
body.data.materials.append(mat)
guide=folder/f'{id}-guide.json'
subprocess.run(['node',tools/'guide.mjs',id,guide],check=True)
guide_mat=mat.copy()
guide_mat.name="Atlas and painted details"
nt=guide_mat.node_tree
vertex=nt.nodes.new("ShaderNodeVertexColor")
vertex.layer_name="Guide"
blend=nt.nodes.new("ShaderNodeMixRGB")
nt.links.new(vertex.outputs["Alpha"],blend.inputs[0])
nt.links.new(vertex.outputs["Color"],blend.inputs[1])
nt.links.new(nt.nodes.get("Image Texture").outputs["Color"],blend.inputs[2])
nt.links.new(blend.outputs[0],nt.nodes.get("Principled BSDF").inputs["Base Color"])
collection=bpy.data.collections.new('Fitting guides • runtime pose')
scene.collection.children.link(collection)
for item in json.loads(guide.read_text()):
    ix=item['triangles']
    ob=body_mesh(item['name'],item['pos'],[ix[i:i+3] for i in range(0,len(ix),3)],item['uv'])
    scene.collection.objects.unlink(ob)
    collection.objects.link(ob)
    ob.data.materials.append(guide_mat)
    colours=ob.data.color_attributes.new(name='Guide',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(colours.data,item['colour']):
        v.color=c
    ob.hide_select=True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_distance=1.38
        area.spaces.active.clip_start=.001
        area.spaces.active.shading.color_type='TEXTURE'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/f'{id}.blend'),compress=True)
