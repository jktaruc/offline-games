"""Original community art. Run python -B art/barrio.py after build.py."""
import build as art
from build import (Image, ROOT, frames, json, stamp, pole, bloom, start, box, oval, poly,
                   line, ink, leaf, clay, teal, cream, bark, rand)

base=set(frames)
# The rain hood follows the same lean as the gardener's head.
for i,(u,v) in enumerate([(7,-11),(12,-12),(16,-9),(16,-5),(15,-4),(12,-7),(9,-12)]):
    lean=min(i,6-i)
    art.mika('rain'+str(i),'plant' if i<4 else 'joy',lean,lean,book='closed',hand=(u,v))
    x,y=26+lean,11+lean
    poly(ink,(x-12,y+5),(x-6,y-2),(x+1,y-4),(x+10,y),(x+12,y+5))
    poly('1d7966',(x-10,y+4),(x-5,y-1),(x+1,y-3),(x+9,y),(x+10,y+4))
    line(x-8,y+2,x+1,y-3,'6bd699');line(x+1,y-3,x+9,y+2,'399e71')
    box(x-11,y+3,23,2,ink);box(x-10,y+3,21,1,'ffce59')
    if 1<=i<=5:
        line(26+u-2,44+v-4,26+u+5,44+v+4,ink,3)
        line(26+u-2,44+v-4,26+u+5,44+v+4,'ffc553')
        oval(26+u+5,44+v+4,2,1,'a3d9cf')
        oval(26+u,44+v,1,1,'ffbe68')
start('leafFly',72,31,24,26)
for x in (7,63):pole(x,9,20,True,2)
for x in range(6,67,9):
    poly(leaf[0],x-6,13,x,2,x+8,3,x+6,15,x+2,18)
    poly(leaf[2],x-5,12,x,3,x+7,4,x+4,15,x+2,16)
    line(x+2,4,x+2,15,leaf[4])
    for y in (6,9,12):line(x+2,y,x-2,y+2,leaf[3])
pole(7,1,57,False,2)
start('furrow',39,12,14,4)
for i in range(3):
    line(0,3+i,26,4+i,'673b36');line(26,4+i,36,7+i,'673b36')
line(1,4,26,5,'368fa0');line(26,5,36,8,'6fcbca')
for x in (1,9,17,29):oval(x,2+x//10,2,1,'a56a43')
start('pool',33,9,14,5)
oval(16,4,15,4,teal[0]);oval(16,4,14,3,'469fac')
box(5,4,8,1,'b7ebce');box(24,5,4,1,'b7ebce')


# Nestor's raised cottage, open saw bench and pair of capiz shutters.
start('cottage',118,108,59,70)
box(17,39,85,51,ink)
for j in range(9):
    for i in range(20):
        x,y=19+i*4,43+j*4
        box(x,y,4,4,bark[2+(i+j)%2])
        line(x,y,x+3,y+3,bark[4-(i+j)%2])
for x in (17,46,69,96):
    pole(x,42,53,True,4)
    box(x-1,92,7,5,'4f3940')
for x in (26,76):
    box(x-2,52,20,22,ink)
    for j in range(3):
        for i in range(3):
            box(x+i*5,54+j*5,4,4,teal[1+i%2])
            line(x+i*5,54+j*5,x+i*5+3,54+j*5,teal[4])
    pole(x-3,71,22,False,3)
box(52,50,16,34,ink);box(53,52,12,32,bark[1])
for x in (53,56,59):box(x,53,2,30,bark[2])
box(62,66,2,2,cream)
pole(15,84,87)
for i in range(4):pole(48-i,89+i*4,22+i*2,False,3)
for x in (19,76):
    for u in range(x,x+22,5):pole(u,78,7,True,2)
    pole(x-1,76,24,False,2)
box(15,35,88,14,'59313a')
art.thatch(59,11,52,31)
art.pot(25,96)
for i in range(3):pole(77+i,93-i*4,34,False,3)


# Derive walk layers from each resident's own portrait, with side profiles,
# back of head, sleeves and two arm swings over the shared 32-step gait.
for who,hair,shirt,skin,accent in [
    ('lola','9a8b80','a64e79','efac72','f9cd7e'),
    ('nestor','614040','d68f36','cf8155','8e563c'),
    ('cora','502e35','bb3740','ffa86e','ffc353'),
    ('lila','523139','ffa84f','ce7144','ea6531'),
    ('jun','23424e','34758d','d7774a','66bdad'),
    ('mika','71352f','236568','ffbc70','ffc844'),
    ('tomas','493543','eddaab','b36b3e','943749'),
    ('bea','412e44','6676b8','e58e55','f44559')]:
    src,a,b=frames[who+'_listen']
    for face in ('front','back','east'):
        for phase in (0,1):
            start('walk_'+who+'_'+face+'_'+str(phase),34,43,17,42)
            art.im.alpha_composite(src.crop((0,0,src.width,b-6)),(17-a,42-b))
            if face=='back':
                oval(17,20,9,7,ink);oval(17,20,8,6,hair)
                for x in range(12,24,3):line(x,21,x-1,25,ink)
                if who in ('mika','bea','cora','lola'):
                    for i in range(3):oval(13+i%2,23+i*3,3,3,hair)
                    box(11,29,5,2,accent)
            if face=='east':
                oval(14,20,6,7,hair);box(21,18,2,3,ink);box(25,21,2,2,skin)
            if face!='front':
                box(11,26,13,9,ink);box(12,26,11,8,shirt);box(12,32,11,2,accent)
            for side in ([-1] if face=='east' else [-1,1]):
                u=17+side*6
                end=u+(-4 if phase else 5) if face=='east' else u+side*2
                y=33 if (side>0)==bool(phase) else 30
                line(u,26,end,y,ink,5);line(u,26,end,y,shirt,3)
                oval(end,y,2,2,ink);oval(end,y,1,1,skin)


# Little market wares. The same pictures are used in trade and at pickup.
for kind,col in [('hito','50668b'),('dalag','7eb45b')]:
    start('icon_'+kind,16,16,8,12)
    poly(ink,2,6,6,3,12,6,15,4,14,8,15,11,12,9,5,12,1,10)
    oval(6,8,5,3,col);box(9,6,4,3,col);box(4,6,6,1,'c0ecb8')
    box(2,7,3,2,ink);box(3,7,1,1,cream);box(4,10,4,1,'f9c06e')
    if kind=='hito':
        line(1,9,0,13,ink);line(2,9,5,14,ink)
    else:
        for u in (6,8,10):box(u,7,1,2,'345443')
    start('load_'+kind,20,16,10,12);stamp('icon_'+kind,10,12)
for kind in ('inihaw','ginisa','pinakbet','omelet'):
    start('icon_'+kind,16,16,8,12)
    oval(8,10,7,5,ink);oval(8,9,6,4,'92bb9a');oval(8,8,6,4,cream)
    oval(8,7,5,3,'cd6536')
    if kind=='inihaw':
        for u in range(4,13,3):line(u,5,u-2,8,'862c27',2)
    elif kind=='omelet':
        oval(8,7,5,3,'fff37a');box(7,6,4,3,'ffac24')
    else:
        for j in range(12):
            oval(rand(4,12),rand(4,8),1,1,art.pick(['79bd37','36854b','ff8a36','99445d' if kind=='pinakbet' else 'eee05b']))
    start('load_'+kind,20,16,10,12);stamp('icon_'+kind,10,12)
start('icon_basket',16,16,8,12)
oval(8,8,5,6,ink);oval(8,8,4,5,'fdb857')
oval(8,8,3,4,'853f2a')
poly(ink,0,6,15,6,13,14,3,14)
for j in range(3):
    box(2+j,7+2*j,12-2*j,2,bark[3])
    for i in range(3,13,3):box(i+j%2,7+2*j,1,2,bark[5])
start('icon_lamp',16,16,8,12)
oval(8,4,3,3,ink);box(3,4,11,11,ink);box(4,6,9,7,'e86728')
box(6,6,5,7,'ffb02e');box(7,8,3,4,cream);box(3,4,11,1,'f89c41')
start('icon_kit',16,16,8,12)
for i in range(3):pole(1,4+4*i,14,False,2)
box(6,2,4,13,teal[0]);box(7,2,2,13,teal[3])
start('icon_banana',16,16,8,12)
for j in range(3):
    for w,c in [(4,ink),(2,'ffd547')]:
        line(3,3,5,7+j*2,c,w);line(5,7+j*2,12,6+j*2,c,w)
box(1,1,4,3,leaf[3])
start('icon_egg',16,16,8,12)
oval(8,8,5,7,ink);oval(8,8,4,6,'efb274');oval(7,7,3,5,cream)
box(6,4,2,2,'ffffff')
start('bananaStand',70,74,35,71)
for u,v in [(35,26),(23,33),(44,37)]:
    for w,c in [(7,leaf[0]),(5,leaf[3]),(2,leaf[5])]:line(35,69,u,v,c,w)
    for dx,dy in [(-19,10),(-23,-8),(-12,-16),(6,-22),(18,-15),(23,3),(16,15)]:
        k=rand(1,3)
        poly(leaf[k],u,v,u+dx//2-4,v+dy//2-7,u+dx,v+dy,u+dx//2+2,v+dy//2+6)
        line(u,v,u+dx,v+dy,leaf[k+2])
        line(u+dx//2,v+dy//2,u+dx//2-3,v+dy//2-4,leaf[k+1])
art.spray(36,72,10)
for i in range(2):
    start('hen'+str(i),21,18,10,16)
    box(6,13,2,4,'ef954b');box(10,13,2,4,'ef954b')
    poly(ink,0,3,6,6,12,5,15,10,11,15,5,14,2,10)
    oval(8,10,5,4,'e5974d');oval(7,10,3,2,'ab462e')
    x,y=13+i*2,6+i*6
    oval(x,y,4,4,ink);oval(x,y,3,3,cream);box(x+1,y-1,1,2,ink)
    box(x-2,y-5,4,3,'f45130');box(x+3,y,3,2,'ffba32')
start('porchMat',36,14,18,8)
for j in range(12):
    box(0,j,36,1,bark[4 if j%2 else 3])
    for i in range(3,35,8):box(i+abs(j%8-4),j,2,1,teal[1])
for u in [1,32]:box(u,0,2,12,'ffce63')
start('coop',41,36,20,34)
for u in (5,32):pole(u,12,22,True)
box(5,10,30,16,ink);box(6,13,27,12,'a5552b');box(15,14,10,12,ink)
pole(3,26,33)
art.thatch(20,5,16,6)


# Three stages of the south market, from staked plot to open stalls.
for stage in range(4):
    start('market'+str(stage),146,100,73,87)
    if stage==0:
        for x in (17,122):pole(x,67,19,True,3)
        line(19,69,70,77,ink);line(70,77,125,68,ink)
        pole(51,45,43,False,19);pole(71,65,22,True,4)
        for i in range(3):box(57,49+i*4,rand(19,32),2,bark[1])
        stamp('icon_hammer' if 'icon_hammer' in frames else 'icon_bamboo',86,60)
        art.spray(103,90,9)
        continue
    for x in [12,126]:
        pole(x,30,56,True,5)
        for y in (32,37,74,77):box(x-1,y,7,2,'faad4a')
        box(x-2,84,10,5,'6c5343')
    for x in (24,74):
        for y in (81,76,71,66):pole(x,y,46)
    if stage==1:
        for i in range(5):pole(21+i*2,87-i*5,80)
        stamp('icon_kit',108,69)
        continue
    pole(11,29,119)
    for x,d in [(15,1),(129,-1)]:
        line(x,57,x+d*24,31,ink,6);line(x,56,x+d*24,31,bark[4],3)
    art.thatch(72,10,62,24)
    if stage==2:
        stamp('icon_basket',49,68)
        continue
    for i in range(14):
        x=9+i*9
        c=['df4e35','ffdf8f','158370','ffdf8f'][i%4]
        poly(ink,x,34,x+10,34,x+9,43,x+4,47,x-1,44)
        poly(c,x,34,x+8,34,x+8,42,x+4,45,x,43)
        line(x+1,35,x+7,35,cream)
    for x in (11,128):
        stamp('icon_lamp',x,58)
        art.pot(x,91)
    for i,key in enumerate(['kalabasa','kamatis','talong','pechay','mango','sili']):
        x=30+i*16
        stamp('icon_basket',x,71);stamp('icon_'+key,x,65)
    for x in [29,79]:
        box(x,73,35,8,teal[0]);box(x+1,74,33,6,teal[2])
        for i in range(5):line(x+3+i*6,75,x+6+i*6,78,cream)
    stamp('icon_basket',118,88)
    for i in range(5):bloom(112+i*3,79-i%2*4)
# Freshwater eye. Two shapes of waterline and a flowering bank.
for opened in (0,1):
    start('spring'+str(opened),131,89,65,48)
    for i in range(42):
        u=rand(12,117);v=rand(23,69)
        oval(u,v,9,5,leaf[2]);art.spray(u,v,5)
    for w,h,c in [(49,24,'57443e'),(48,23,'b5945d'),(46,21,teal[0]),(45,20,teal[2]),(40,18,'429892')]:
        oval(65,44,w,h,c)
    for i in range(21):
        a=art.math.pi*i/10.5
        u=round(65+46*art.math.cos(a));v=round(44+21*art.math.sin(a))
        oval(u,v,6,4,ink);oval(u,v-1,5,3,'85766d');box(u-3,v-3,6,1,'d9bb87')
        if i%3==0:art.spray(u,v,4)
    for j in range(25):
        x=rand(34,94);y=rand(34,53)
        box(x,y,rand(2,7),1,art.pick([teal[4],teal[2],'81ddbd']))
    for x,y in [(33,44),(78,32),(86,53),(43,55),(57,30)]:
        oval(x,y,6,3,leaf[1]);oval(x,y-1,5,2,leaf[4])
        if opened:bloom(x,y-3,art.pick(['ff8987','ffda82','fff9bd']))
for i,k in enumerate(['shell','flower','lamp']):
    start('echo'+str(i),27,38,13,33)
    oval(13,32,12,4,leaf[1]);art.spray(18,33,5)
    pole(11,9,23,True,3)
    oval(13,13,11,11,ink);oval(13,13,10,10,bark[4]);oval(13,13,9,9,teal[0])
    stamp('icon_'+k,13,17)
for flutter in range(2):
    start('bunting'+str(flutter),199,28,99,5)
    for x in range(0,198):
        y=round(4+10*art.math.sin(art.math.pi*x/198))
        box(x,y,2,2,ink)
        if x%13==0 and x<190:
            c=art.pick(['ffe566','ec5441','28b9a7','fef5cf','ef7392'])
            poly(ink,x,y+1,x+11,y+1,x+4+flutter*3,y+13)
            poly(c,x+1,y+1,x+10,y+1,x+4+flutter*3,y+11)
            line(x+2,y+2,x+8,y+2,cream)

# Pack on native pixels, leaving a one-pixel gutter around every cell.
def pack():
    data={}
    sheet=Image.new('RGBA',(512,2048))
    x=y=row=0
    for key in sorted(set(frames)-base,key=lambda k:(-frames[k][0].height,k)):
        pic,ax,ay=frames[key]
        w,h=pic.size
        if x+w>512:
            x=0
            y+=row
            row=0
        assert y+h<=2048
        sheet.alpha_composite(pic,(x,y))
        data[key]=[x,y,w,h,ax,ay]
        x+=w+1
        row=max(row,h+1)
    sheet.crop((0,0,512,y+row)).save(ROOT/'barrio.png',optimize=True)
    (ROOT/'barrio.js').write_text('// Generated by art/barrio.py\nconst DETAIL_HEIGHT='+str(y+row)+', DETAILS='+json.dumps(data,separators=(',',':')).replace('],','],\n')+';\n')
    print(len(data),'frames at 512 x',y+row)
pack()
