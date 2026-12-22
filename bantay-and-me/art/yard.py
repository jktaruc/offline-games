from draw import *
from random import random,randint as n,choice as pick,seed
seed(79)
W,H=704,416
im=canvas(W,H)
def scatter(x,y,a,b):return (x+n(-a,a),y+n(-b,b))
def streak(x,y,k,w):l(k,x,y,x+w,y)
def rect(x,y,w,h,*cols):
    for j,k in enumerate(cols):r(k,x+j,y+j,x+w-j,y+h-j)
def gradient(y,h,k1,k2):
    for t in range(h):
        col=tuple(int(int(k1[i:i+2],16)*(1-t/h)+int(k2[i:i+2],16)*t/h) for i in (0,2,4))
        streak(0,y+t,col,W)
ink='48334a'
wood='783e38'
cream='ffe4a1'
light='fff3c8'
mud='bf764b'
sea='207375'
green=['183e48','225755','287056','41894d','6da742','a4cb4a','d6e768']
far=['65978a','70ab8c','8dc392','abd684','c5e885']
def tuft(x,y,k):
    p(k,x-3,y-2,x,y,x+3,y-4,x+2,y,x+5,y-2,x+2,y+2,x-2,y+1)
def foliage(x,y,w,h,colors=green):
    # uneven tiers of overlapping leaf clusters
    for j in range(35):
        t=random()*pi*2
        q=random()**.45
        u=int(x+cos(t)*q*w*.81);v=int(y+sin(t)*q*h*.75)
        a=n(max(2,w//6),max(3,w//3));b=n(max(2,h//6),max(3,h//3))
        e(colors[0],u,v,a,b)
    for j in range(4):
        for m in range(16):
            u,v=scatter(x,y-j*h//6,w*4//5,h//3)
            a=n(3,max(4,w//3));b=n(2,max(3,h//3))
            k=colors[min(len(colors)-2,j+1)]
            e(k,u,v,a,b)
            for _ in range(a):
                tx,ty=scatter(u,v,a,b)
                tuft(tx,ty,pick([k,k,colors[min(len(colors)-1,j+2)]]))
def tree(x,y,s):
    e('527748',x+8,y,s,7)
    p(ink,x-11,y,x-6,y-11,x-7,y-s*2,x+8,y-s*2,x+5,y-18,x+8,y-6,x+17,y)
    p('804437',x-9,y-2,x-5,y-14,x-6,y-s*2,x+2,y-s*2,x+2,y-12,x+8,y-2,x,y-5,x-2,y)
    for j in range(4):
        u=x+n(-4,3)
        l(pick([ink,'a7613c']),u,y-n(3,12),u-1,y-n(19,30))
    for j in (-1,1):
        l(ink,x,y-s,x+j*s//2,y-s*2,w=7)
        l(wood,x-1,y-s,x+j*s//2,y-s*2,w=3)
    for u,v in [(0,-3),(-1,-2),(1,-2),(0,-2)]:
        foliage(x+u*s,y+v*s,s+6,s)
    for _ in range(18):
        u,v=scatter(x,y-2*s,s*2,4*s//5)
        e('974937',u,v,2,3);e('f6a32a',u,v,1,3);dot('ffe783',u-1,v-1)
def palm(x,y,s):
    l('5a7062',x-7,y+80,x,y,w=4)
    for j in range(9):
        t=2*pi*j/9
        u,v=int(s*cos(t)),int(s*sin(t)*.55)
        k=pick(['397869','418879','478f67','64a066'])
        for z in range(0,100,5):
            a=x+u*z//100;b=y+v*z//100-int(s*.3*sin(pi*z/100))
            l(k,a,b,a-2,b+n(2,8),w=2)
            dot('aed055',a,b)
def flowers(x,y,w,h,amount):
    for _ in range(amount):
        a,b=scatter(x,y,w,h)
        k=pick(['f34636','fff4ca','ff9145','ff5762'])
        e('ae4842',a,b+1,2,1)
        l(k,a-2,b,a+2,b,w=2);l(k,a,b-1,a,b+1,w=2);dot('fff092',a,b)
def plant(x,y,s,flower=False):
    for j in range(17):
        u,v=n(-s,s),n(s//2,s*3//2)
        if j%3==0:u//=2
        k=pick(green[1:5]);a=x+u//2;b=y-v*3//4
        p(k,x,y,a-3,b,x+u,y-v,a+3,b+2)
        l(pick(green[4:6]),x,y,a,b,x+u,y-v)
    if flower:flowers(x,y-s,s-1,4,10)
def pot(x,y,s=8,fl=False):
    e('865043',x+3,y,s+3,2)
    p(ink,x-s,y-s-3,x+s,y-s-3,x+s-2,y,x-s+2,y)
    p('b85536',x-s+1,y-s-2,x+s-1,y-s-2,x+s-3,y-1,x-s+3,y-1)
    p('ed8447',x-s+1,y-s,x+1,y-s,x,y-1,x-s+3,y-1)
    rect(x-s-1,y-s-5,2*s+2,5,wood,'e36d3e')
    streak(x-s,y-s-4,'ffb458',s+1)
    plant(x,y-s-5,s+3,fl)
def stone(x,y,w,h):
    r('987064',x,y,x+w,y+h)
    for z in range(y,y+h-4,7):
        for u in range(x-(z-y)%2*8,x+w,17):
            r(pick(['cb9a77','dcae82','e6b482']),max(x,u),z,min(x+w,u+15),z+5)
    rect(x-1,y-4,w+2,7,'805243','dfa175','f3c583')
    streak(x,y-3,'fff2b4',w)
def fence(x,y,w,k='459795'):
    for z in (y-24,y-9):rect(x,z,w,4,ink,sea)
    for u in range(x,x+w-5,8):
        rect(u,y-29,6,29,ink,k)
        l('97d7a1',u+1,y-2,u+1,y-28,u+5,y-28)
        dot(cream,u+3,y-22)
def wall(x,y,w):
    fence(x,y-10,w)
    stone(x,y-11,w,11)
    for u in [x,x+w-9]:
        rect(u,y-44,10,44,wood,'d89b68',cream)
        rect(u-2,y-46,14,5,wood,'c85a37','ff9250')
def roof(x,y,w,h):
    p('80323a',x+18,y,x+w-18,y,x+w,y+h,x,y+h)
    for j in range(19,w-18,4):
        u=x+j;v=u+round(34*(j/w-.5))
        l(pick(['e36237','c64832','d55530']),u,y+1,v,y+h-2,w=5)
        l('ff9853',u,y+1,v,y+h-2)
        l('ac3733',u+2,y+1,v+2,y+h-2)
    rect(x-2,y+h-3,w+4,7,ink,'943735','e05b35')
    streak(x,y+h-2,'ffa25c',w)
    rect(x+15,y-2,w-30,4,wood,'ec693c','ffad58')
def window(x,y,w,h):
    rect(x-3,y-3,w+6,h+6,wood,'ffe2a0',ink)
    for u in range(x,x+w,7):
        for v in range(y,y+h,8):
            r(pick(['416277','3b5467','54838c']),u,v,u+5,v+6)
            l('80aeab',u,v+3,u+3,v)
    for u in range(x,x+w+1,w//2):rect(u-1,y-1,2,h+2,wood,'e08a50')
    rect(x-6,y+h+2,w+12,5,wood,'be6840','f3a85b')
def house(x,y,w,wallcolor,highlight):
    rect(x,y-94,w,94,ink,wallcolor)
    for v in range(y-89,y-4,6):
        streak(x+2,v,highlight,w-4)
    for u in (x+2,x+w-9):
        rect(u,y-86,7,86,wood,'da925e',cream)
    rect(x-1,y-9,w+2,9,wood,'e5a068')
    r('926045',x,y-94,x+w,y-78)
    roof(x-12,y-119,w+24,34)
    for u in [x+24,x+w-66]:
        window(u,y-63,42,40)
        for a in [u-12,u+46]:
            rect(a,y-66,9,43,wood,'874136')
            for j in range(9):streak(a+1,y-64+4*j,'d87845',7)
    u=x+w//2
    rect(u-21,y-72,42,70,wood,cream,mud,ink)
    rect(u-15,y-64,30,62,wood,'a5482c','d76731')
    for v in [y-56,y-29]:
        for a in (u-11,u+2):rect(a,v,9,22,'ffac5a',wood,'bc532b')
    e(wood,u+10,y-30,2,2);e('ffcc41',u+9,y-31,1,1)
    # projecting gable
    p(ink,u-54,y-74,u,y-116,u+54,y-74)
    p(wallcolor,u-49,y-76,u,y-112,u+49,y-76)
    for a in range(-36,37,6):l(highlight,u+a,y-77,u+a,y-111+abs(a)*4//5)
    for j,k in enumerate([ink,wood,cream,'c74429','ff8a46']):
        l(k,u-53,y-71-j*2,u,y-113-j*2,u+53,y-71-j*2,w=3)
    e(wood,u,y-91,10,10);e(cream,u,y-91,9,9);e(sea,u,y-91,7,7)
    for a in range(-4,5,4):streak(u-4,y-91+a,cream,8)
    rect(u-43,y-78,86,6,wood,'efac67',cream)
    for j in (-34,34):
        rect(u+j-3,y-72,6,72,wood,'ffba72',cream)
        rect(u+j-5,y-18,10,18,wood,'d28451',cream)
        l(wood,u+j,y-60,u+j-j//3,y-71,w=3)
    for j in range(3):rect(u-42-j*3,y-3+j*5,84+j*6,6,'8e5848','db9764','ffda94')
    for a in (-76,76):
        rect(u+a-23,y-22,46,11,wood,'b95735')
        foliage(u+a,y-24,20,5);flowers(u+a,y-26,18,4,14)
    pot(u-31,y+3,7,True);pot(u+30,y+3,6)
def grass(x,y,w,h,count):
    for _ in range(count):
        a,b=n(x,x+w),n(y,y+h)
        k=pick(['74a643','93b83f','bee053','d5df63'])
        streak(a,b,k,n(1,6))
        if n(0,2)==1:tuft(a,b,k)
gradient(0,112,'9fe4ec','ffefbb')
for j in range(30):
    x,y=n(0,W),n(14,79)
    for _ in range(8):e('fff8d9',x+n(-28,28),y-n(0,4),n(6,23),n(3,10))
for j in range(16):foliage(j*48,n(86,110),36,32,far)
for x in [43,163,211,447,471,640]:palm(x,n(36,60),n(33,54))
r('a4c449',0,129,W,H)
grass(0,133,W,281,3200)
house(-37,151,177,'efac53','f9bf62')
house(517,151,218,'f49b72','ffbc83')
house(244,148,196,'3fa799','6dc397')
for x in (145,444):wall(x,154,87)
for x in [130,208,481,598]:tree(x,156,38 if x<300 else 34)
for x in range(0,W,13):
    if 301<x<392:continue
    plant(x,161,n(8,19),n(0,3)==1)
for x in [285,399]:pot(x,166,10,True)
# Sunlit concrete lane
gradient(192,112,'efb97c','f9d090')
for x in range(0,W,98):
    l('d59766',x,192,x+(x-350)//14,303)
    l('ffe09a',x+1,192,x+(x-350)//14+1,303)
for x in range(0,W,31):
    for y in (184,300):
        rect(x,y,31,9,'bc805e','edb878','ffdc93')
for j in range(14):
    x,y=n(0,W),n(193,296)
    l('ce945e',x,y,x+4,y-2,x+6,y,x+12,y-1,x+17,y+1)
for j in range(1700):
    x,y=n(0,W),n(194,298)
    streak(x,y,pick(['ffdb96','f6c588','ecb371','ffe4a4']),n(0,4))
for y in [161,173,185]:
    for x in [305,343]:rect(x,y,37,11,'c78b5e','ecb97b','ffda93')
for x,w in [(0,140),(163,115),(411,90),(537,170)]:wall(x,182,w)
for x in [17,90,167,203,249,437,488,540,675]:
    pot(x,188,n(6,10),True)
    pot(x+14,189,5)
for x in range(0,W,10):
    if x<289 or x>399:
        tuft(x,n(181,189),pick(green[3:6]))
    tuft(x,n(302,313),pick(green[3:6]))
for x in [110,545]:tree(x,207,37)
# Dappled shadows
shade=canvas(W,H)
for x,y,w,h in [(84,217,121,76),(195,205,95,30),(542,199,109,44),(675,231,110,82),(202,313,140,50),(472,330,120,51)]:
    for j in range(300):
        a=random()*pi*2;q=random()**.62
        u=x+int(w*q*sin(a));v=y+int(h*q*cos(a))
        e((75,48,93,54),u,v,n(2,14),n(1,6))
for _ in range(700):
    x,y=n(0,W),n(178,336)
    e((0,0,0,0),x,y,n(1,9),n(1,3))
im.alpha_composite(shade)
import draw
draw.d=ImageDraw.Draw(im)
for _ in range(96):
    x,y=n(0,W),n(199,296)
    if abs(x-340)<70:continue
    l(pick(['e88b32','aaba34','fcc445']),x,y,x+3,y-2,w=2)
    streak(x+1,y+1,'cf955d',3)
# overhead cables and fiesta bunting
for off in []:
    for x in range(W):
        y=8+off+int(18*sin(x*.014))
        dot(ink,x,y)
        if not off and x%16==0:
            p(pick(['fa4a32','ffcb25','00a99c','fa6343','3789ae']),x,y+1,x+12,y+1,x+7,y+14)
for x in range(0,W,34):
    if abs(x-340)>55:
        foliage(x,346,31,18);flowers(x,335,24,8,10)
for x in (35,654):tree(x,423,34)
for x in range(0,W,20):plant(x,418,n(17,43),True)
im.save('public/yard.png')
scene=canvas(W,H+64)
gradient(0,68,'53b5e5','9fe4ec')
for j in range(22):
    x,y=n(0,W),n(3,42)
    for _ in range(10):e('fff8d9',x+n(-28,28),y-n(0,4),n(6,23),n(3,10))
scene.alpha_composite(im,(0,64))
for off in [0,6]:
    for x in range(W):
        y=63+off+int(22*sin((x-150)*.009))
        dot(ink,x,y)
        if not off and x%18==0:
            p(pick(['fa4a32','ffcb25','00a99c','fa6343','3789ae']),x,y+1,x+13,y+1,x+7,y+15)
scene.save('public/yard.png')
def bench():
    i=canvas(96,80)
    for u in (15,74):
        rect(u,41,5,25,ink,'325053')
        rect(u+4,26,4,34,ink,'325053')
    for t in (25,34,43,49,55):
        x=11 if t<43 else 11-(t-43)//2
        rect(x,t,72,7 if t<43 else 5,ink,wood,'cf6834')
        streak(x+1,t+1,'ffb455',70)
        for u in [x+6,x+66]:dot(ink,u,t+3)
    for u in [12,76]:
        l(ink,u,55,u,48,u+4,42,u+4,38,w=3)
        l('689494',u,55,u,48,u+4,42,u+4,38)
    i.save('public/bench.png')
bench()
i=canvas(96,80)
stone(7,48,81,18)
for x in range(17,84,14):plant(x,46,n(9,16),True)
i.save('public/bed.png')
for j in (0,1):
    seed(938+j)
    i=canvas(160,168)
    tree(80,157,35)
    i.save('public/tree%d.png'%j)
