from mesh import *
from skimage.measure import marching_cubes
from fast_simplification import simplify
m=Model()
m.bone('spine',(0,.45,0))
m.bone('belly',(0,.46,-.08),'spine')
m.bone('head',(0,.49,.29),'spine')
m.bone('tail',(0,.55,-.59),'spine')
for s in [-1,1]:
    m.bone('ear'+str(s),(.12*s,.655,.42),'head')
    for end in [-1,1]:
        k=str(s)+'_'+str(end)
        z=.267 if end==1 else -.383
        m.bone('leg'+k,(.142*s,.395,z),'spine')
        m.bone('knee'+k,(.142*s,.222,z+end*.042),'leg'+k)
        m.bone('foot'+k,(.142*s,.068,z),'knee'+k)

# Blend the ribcage, haunches, cheek, mandible and tapered legs into one skin.
step=.009
origin=[-.34,-.025,-.75]
x,y,z=np.ogrid[-.34:.34:step,-.025:.85:step,-.75:.91:step]
X=abs(x)
def form(a,b,c,w,h,d):
    return (np.sqrt(((X-a)/w)**2+((y-b)/h)**2+((z-c)/d)**2)-1)*min(w,h,d)
def join(a,b,k):
    return np.minimum(a,b)-np.maximum(0,k-abs(a-b))**2/(4*k)
f=form(0,.455,-.091,.244,.239,.493)
for part in [
    (0,.458,-.36,.235,.237,.272,.075),
    (0,.465,.2,.216,.225,.257,.09),
    (0,.53,.442,.222,.221,.239,.068),
    (.095,.427,.49,.115,.119,.146,.056),
    (0,.442,.613,.14,.119,.159,.05),
    (0,.385,.618,.113,.061,.129,.02),
    (.132,.389,-.386,.119,.181,.157,.052),
    (.135,.382,.242,.098,.165,.106,.045)]:
    f=join(f,form(*part[:-1]),part[-1])
for end in [-1,1]:
    mid=.267 if end==1 else -.383
    zz=np.interp(y,[.046,.115,.19,.26,.326],[mid,mid+.011*end,mid+.042*end,mid+.015*end,mid])
    width=np.interp(y,[.05,.11,.18,.235,.32],[.046,.041,.049,.057,.073])
    limb=np.sqrt((X-.142)**2+((z-zz)*.85)**2+np.maximum(0,abs(y-.188)-.1)**2)-width
    f=join(f,limb,.041)
f=-join(-f,form(.159,.54,.596,.043,.043,.047),.014)
v,f,*_=marching_cubes(f,0,gradient_direction='descent')
v,f=simplify(v*step+origin,f,target_count=10500)
def weights(x,y,z):
    if y<.411 and abs(z)>.11 and z<.465:
        k=str(1 if x>0 else -1)+'_'+str(1 if z>0 else -1)
        a=smooth((.41-y)/.156)*smooth((abs(z)-.11)/.089)*smooth((.465-z)/.081)
        b=smooth((.27-y)/.096)
        c=smooth((.12-y)/.057)
        return {'spine':1-a,'leg'+k:a*(1-b),'knee'+k:a*b*(1-c),'foot'+k:a*b*c}
    h=smooth((z-.27)/.146)
    b=smooth((.46-y)/.25)*smooth((.21-abs(z+.041))/.112)
    return {'head':h,'belly':b,'spine':1-h-b}
def skin(x,y,z):
    blush=np.exp(-((z-.55)**2+(y-.456)**2)*152)
    return rgb('ffb9a6')-np.array([.015,.155,.115])*blush+(.037*sin(z*9+y*12)*cos(x*22))-.14*smooth((.245-y)/.21)
m.add(v,f,skin,weights)
for s in [-1,1]:
    for end in [-1,1]:
        k=str(s)+'_'+str(end)
        z=.267 if end==1 else -.383
        for toe in [-1,1]:
            a=s*.142+toe*.024
            m.loft([(0,a,z+.02,.022,.055),(.014,a,z+.02,.024,.062),(.051,a,z,.024,.046),(.072,a,z-.006,.016,.032)],'684441','foot'+k,10,1)
    m.oval((s*.154,.54,.596),(.041,.043,.042),'311e21','head',.18,20)
    m.oval((s*.168,.555,.63),(.009,.01,.009),'fffbdd','head',.18)
    m.oval((s*.047,.449,.789),(.022,.032,.008),'762e39','head',.34)
    # Cupped pinna with rolled front lip and a drooping outer tip.
    def ear(t,a):
        w=.021*(1-t)+.092*sin(t*pi)**.67
        u=w*cos(a)
        return (s*(.107+.205*t+.32*u),.651+.16*sin(t*2.64)-.062*t-.89*u,.445+.045*t-u*.34+.024*sin(a)*s+.024*cos(a)**2)
    m.surface(ear,15,18,lambda x,y,z:rgb('ffae9d')-np.array([0,.206,.14])*smooth((z-.469)/.058),'ear'+str(s))
m.surface(lambda t,a:(cos(a)*.123*sin(t*pi)**.45,.45+sin(a)*.09*sin(t*pi)**.45,.709+.084*t),12,26,'f58286','head',.35)
m.tube(lambda t:(.096*sin((t-.5)*2.44),.374+.015*(2*t-1)**2,.752-.061*(2*t-1)**2),lambda t:.004,'9e4345','head')
m.tube(lambda t:(.066*sin(t*8.7)+.05*t,.603-.065*cos(t*8.7),-.57-.156*t**.64 if t>=0 else -.57),lambda t:.022-.011*t,'fca594','tail',10)
m.save('biik')
