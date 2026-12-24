"""Small GLB skin writer. Y up, +Z forward. All dimensions in arena units."""
import sys
low="--low" in sys.argv
import struct,json
import numpy as np
from math import sin,cos,pi,sqrt
from scipy.interpolate import PchipInterpolator

def rgb(h):
    return np.array(list(bytes.fromhex(h)))/255

def smooth(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)

class Model:
    def __init__(self):
        self.bones={}
        self.parts={}

    def bone(self,name,pos,parent=None):
        self.bones[name]=(np.array(pos,dtype=float),parent)

    def add(self,v,f,color,skin,rough=.66):
        v=np.array(v,float)
        c=np.array([color(*p) for p in v]) if callable(color) else np.tile(rgb(color),(len(v),1))
        j=np.zeros((len(v),4),np.uint8)
        w=np.zeros((len(v),4))
        names=list(self.bones)
        for i,p in enumerate(v):
            weights=skin(*p) if callable(skin) else {skin:1}
            for k,(bone,a) in enumerate(weights.items()):
                j[i,k]=names.index(bone)
                w[i,k]=a
        self.parts.setdefault(rough,[]).append((v,np.array(f),c,j,w))

    def surface(self,fn,rows,n,col,bone,rough=.66,closed=True):
        if low:rows,n=max(1,rows//2),max(4,n//2)
        v=[fn(i/rows,j*2*pi/n) for i in range(rows+1) for j in range(n)]
        f=[]
        for i in range(rows):
            for j in range(n):
                a=i*n+j
                b=i*n+(j+1)%n
                f.extend(((a,b,a+n),(b,b+n,a+n)))
        if closed:
            for j in range(1,n-1):
                f.extend(((0,j+1,j),(rows*n,rows*n+j,rows*n+j+1)))
        self.add(v,f,col,bone,rough)

    def oval(self,p,r,col,bone,rough=.66,n=12):
        def fn(t,a):
            b=(t-.5)*3.14
            return p+np.array(r)*[cos(a)*cos(b),sin(b),-sin(a)*cos(b)]
        self.surface(fn,n//2,n,col,bone,rough)

    def loft(self,profile,col,bone,n=14,steps=2,warp=None):
        # height, x,z, width, depth
        interp=PchipInterpolator(np.arange(len(profile)),profile)
        def fn(t,a):
            y,x,z,w,d=interp(t*(len(profile)-1))
            p=(x+w*cos(a),y,z-d*sin(a))
            return warp(*p,a) if warp else p
        self.surface(fn,(len(profile)-1)*steps,n,col,bone)

    def tube(self,path,r,col,bone,n=7):
        def fn(t,a):
            tangent=np.subtract(path(t+.0001),path(t-.0001))
            u=np.cross(tangent,[0,0,1])
            if np.linalg.norm(u)<1e-9:u=np.cross(tangent,[0,1,0])
            u/=np.linalg.norm(u)
            b=np.cross(tangent,u)/np.linalg.norm(tangent)
            return path(t)+r(t)*(u*cos(a)+b*sin(a))
        self.surface(fn,16,n,col,bone)

    def save(self,name):
        nodes=[]
        names=list(self.bones)
        inv=[]
        for b,(p,parent) in self.bones.items():
            d=p-self.bones[parent][0] if parent else p
            nodes.append(dict(name=b,translation=d.tolist()))
            if parent:nodes[names.index(parent)].setdefault('children',[]).append(names.index(b))
            a=np.eye(4)
            a[3,:3]=-p
            inv.append(a.flatten())
        nodes.append(dict(name=name,mesh=0,skin=0))
        buf=bytearray()
        views=[]
        acc=[]
        prim=[]
        mats=[]
        def attr(a,dtype,norm=False,bounds=False):
            a=np.array(a,dtype=dtype)
            views.append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes))
            buf.extend(a.tobytes())
            buf.extend(bytes(-len(buf)%4))
            desc=dict(bufferView=len(views)-1,componentType={'B':5121,'H':5123,'f':5126}[dtype],count=len(a),type={1:'SCALAR',3:'VEC3',4:'VEC4',16:'MAT4'}[a.shape[1]])
            if bounds:desc.update(min=a.min(0).tolist(),max=a.max(0).tolist())
            if norm:desc['normalized']=True
            acc.append(desc)
            return len(acc)-1
        for rough,parts in self.parts.items():
            v,f,c,j,w=zip(*parts)
            f=np.vstack([a+o for a,o in zip(f,np.cumsum([0]+list(map(len,v))))])
            v,c,j,w=map(np.vstack,(v,c,j,w))
            assert len(v)<65536 and np.allclose(w.sum(1),1)
            normal=np.zeros_like(v)
            a,b,d=v[f].transpose(1,0,2)
            face=np.cross(b-a,d-a)
            for k in range(3):np.add.at(normal,f[:,k],face)
            normal/=np.maximum(1e-12,np.linalg.norm(normal,axis=1,keepdims=True))
            colors=np.round(np.clip(c,0,1)**2.2*255)
            attrs=dict(POSITION=attr(v,'f',bounds=True),NORMAL=attr(normal,'f'),COLOR_0=attr(np.c_[colors,np.full(len(v),255)],'B',True),JOINTS_0=attr(j,'B'),WEIGHTS_0=attr(w,'f'))
            prim.append(dict(attributes=attrs,indices=attr(f.reshape(-1,1),'H'),material=len(mats)))
            mats.append(dict(pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=rough)))
            print(name,len(f),'triangles')
        skin=dict(joints=list(range(len(names))),inverseBindMatrices=attr(inv,'f'))
        data=dict(asset=dict(version='2.0',generator='Ronin Lab'),nodes=nodes,scene=0,scenes=[dict(nodes=[0,len(names)])],skins=[skin],buffers=[dict(byteLength=len(buf))],bufferViews=views,accessors=acc,meshes=[dict(primitives=prim)],materials=mats)
        s=json.dumps(data,separators=(',',':')).encode()
        s+=b' '*(-len(s)%4)
        with open('assets/'+name+'.glb','wb') as out:
            out.write(struct.pack('<4sIII4s',b'glTF',2,28+len(s)+len(buf),len(s),b'JSON')+s+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
