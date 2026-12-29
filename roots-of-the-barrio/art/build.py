"""Rebuild the original home-lane sprites with Python and Pillow. No runtime dependencies."""
from pathlib import Path
import math, random, json
from PIL import Image, ImageDraw

ROOT = Path(__file__).parent
rng = random.Random(3814)
rand, pick = rng.randint, rng.choice
frames = {}
def start(key,w,h,ax=None,ay=None):
    global im,d
    im=Image.new('RGBA',(w,h))
    d=ImageDraw.Draw(im)
    frames[key]=(im,w//2 if ax is None else ax,h-1 if ay is None else ay)
def box(x,y,w,h,c):
    d.rectangle((x,y,x+w-1,y+h-1),'#'+c)
def line(x,y,u,v,c,w=1):
    d.line((x,y,u,v),'#'+c,w)
def oval(x,y,w,h,c):
    d.ellipse((x-w,y-h,x+w,y+h),'#'+c)
def poly(c,*pts):
    d.polygon(pts,'#'+c)
def stamp(key,x,y):
    pic,ax,ay=frames[key]
    im.alpha_composite(pic,(x-ax,y-ay))

ink='392839'
bark=['452737','6d3530','99462c','c57136','e99a45','ffca65','ffea9a']
leaf=['163b40','185645','22734b','469742','7bb734','b2d938','e4ef61']
stone=['423948','6b5860','907770','bba18a','eed5ad']
teal=['193842','1c5053','19716b','35a48c','83ceb0']
clay=['562943','883039','ba4034','e5603c','ff9560']
cream='fff0bb'
def pole(x,y,l,v=False,w=4,p=bark):
    def strip(a,b,m,n,c):
        if v:box(x+b,y+a,n,m,c)
        else:box(x+a,y+b,m,n,c)
    strip(-1,-1,l+2,w+2,ink)
    strip(0,0,l,w,p[1])
    strip(0,0,l,w-1,p[-3])
    strip(0,0,l,1,p[-1])
    for i in range(4,l,rand(9,15)):
        strip(i,0,1,w,p[2])
        strip(i+1,0,1,w-1,p[-2])
def bloom(x,y,c='ff5971'):
    oval(x,y,3,2,'842c4d')
    box(x-2,y-2,4,4,c);box(x-1,y-3,2,1,'ffb292')
    box(x-1,y-1,2,2,'ffce58')
def spray(x,y,n):
    for i in range(n):
        a=rand(-9,9); b=rand(4,11)
        poly(leaf[0],x-2,y,x+a-2,y-b,x+a+1,y-b,x+2,y)
        line(x,y-1,x+a,y-b,leaf[rand(2,4)],2)
        line(x+a,y-b,x+a//2,y-b//2,leaf[rand(4,6)])
def pot(x,y):
    oval(x,y-5,7,6,ink)
    oval(x,y-5,6,5,clay[1]);oval(x-2,y-6,4,5,clay[3])
    box(x-7,y-10,15,3,ink);box(x-6,y-10,13,2,clay[4])
    spray(x,y-9,10)
    for u,v in [(-5,-16),(0,-20),(5,-15),(-2,-13)]:bloom(x+u,y+v)
def thatch(cx,top,r,h):
    # Staggered sheaves, ragged eaves, ridge cap and lashings.
    for j in range(3,0,-1):
        radius=round(r*(.4+.2*j))
        base=top+h*j//3
        straw=[]
        for u in range(-radius,radius+1,3):
            yy=base+rand(-2,2)+abs(u)**2*5//(r*r)
            dx=round(u/radius*r*.23)
            straw.append((cx+u,yy,dx,rand(0,2)))
        for edge in [True,False]:
            for x,y,dx,a in straw:
                xx=x-dx; yy=top+h*(j-1)//3-1
                if edge:
                    poly(ink,xx-3,yy,xx+3,yy,x+4,y-3,x+1,y+2,x-3,y)
                    continue
                dark=int(x>cx+r*.45)
                poly(bark[3-dark],xx-2,yy,xx+2,yy,x+2,y-3,x,y,x-2,y-3)
                line(xx,yy,x-1,y-3,bark[4-dark],3)
                line(xx,yy,x,y-4-a,bark[5-dark],2)
                if a:line(xx,yy,x-dx//3,y-6,bark[6-dark])
    cap=int(.4*r)
    pole(cx-cap,top-3,2*cap,False,4)
    for x in [cx-cap+3,cx+cap-6,cx-2]:
        for i in [0,3]:pole(x+i,top-4,6,True,2)
    for k in [-1,1]:
        for w,c in [(6,ink),(4,bark[2]),(2,bark[5])]:
            line(cx-k*6,top-8,cx+k*7,top+5,c,w)

start('home',136,118,68,78)
# Stone footings and the shaded space beneath the split bamboo porch.
for x in [21,46,84,110]:
    pole(x,78,26,True,5)
    box(x-4,100,13,7,ink);box(x-3,101,11,5,stone[2])
    box(x-3,101,7,4,stone[3]);box(x-3,101,9,1,stone[4])
box(17,37,102,58,ink)
for y in range(46,83,4):
    for x in range(18,116,4):
        a=(x//4+y//4)%2
        for i in range(4):
            line(x+i,y,x+i-3+6*a,y+3,bark[2+(i%3)+int(y>=62)])
box(18,48,98,12,'59282b8c')
for x in [18,50,82,113]:pole(x,46,40,True)
for x in [25,89]:
    box(x-2,56,24,20,bark[1]);box(x,57,20,17,ink)
    box(x+2,62,17,11,'49313c')
    for a in [2,8,14]:pole(x+a,62,11,True,2)
    for j in range(6):box(x,55+j,21,1,bark[3+j%2])
    pole(x-1,60,22,False,2);pole(x-2,74,24,False,2)
box(55,50,27,36,bark[1]);box(57,52,22,34,'291f31')
for x in range(59,79,3):box(x,64,2,19,'41263a')
pole(55,55,26,False,3)
for y in [81,84,87,91]:pole(16,y,104,False,3)
for x in [17,84]:
    for u in range(x,x+35,5):pole(u,79,11,True,2)
    pole(x-1,77,37,False,3)
for i in range(5):pole(56-i,86+5*i,25+i*2)
for x,dx in [(51,-4),(82,4)]:
    pole(x,78,24,True)
    for w,c in [(6,ink),(4,bark[3]),(2,bark[5])]:line(x+1,77,x+dx+1,94,c,w)
    pole(x+dx,94,17,True)
pot(17,94);pot(112,92)
thatch(68,12,62,39)
# A hanging glass lamp beside the steps.
def lamp(x,y):
    box(x-1,y-9,2,10,ink);box(x-4,y-4,9,9,ink)
    box(x-3,y-3,7,6,'ef7336');box(x-2,y-3,4,5,'ffcf59')
    box(x-1,y-3,2,4,cream);box(x-3,y+4,7,1,bark[3])
lamp(82,63)
start('shop',132,110,66,73)
box(13,32,106,69,ink)
for x in range(15,119,5):
    box(x,41,4,58,bark[pick([1,2])]);line(x,70,x,97,bark[3])
box(20,44,91,36,'311e30')
for y in [63,74]:
    for x in range(24,106,6):
        box(x,y-7,5,6,pick([teal[2],clay[1],bark[2]]));box(x,y-6,5,2,bark[3])
    pole(21,y,89,False,2)
for x in [13,113]:
    pole(x,39,61,True,5,teal)
    for i in range(8):box(x+rand(0,4),rand(49,96),1,rand(2,4),bark[2])
# Two pitches of patched corrugated metal
poly(clay[1],13,6,118,6,129,39,2,39)
for j in range(2):
    for i in range(-10,11):
        x=63+i*(5+j*.5)
        u=x+i*.5
        y=7+j*14
        p=stone if (i,j) in [(-6,0),(-7,0),(6,1),(7,1)] else clay
        for k in range(7):
            line(round(x+k),y,round(u+k),y+16,p[[1,4,3,3,3,2,1][k]])
        line(round(u),y+16,round(u+6),y+16,ink,2)
        box(round(x+1),y+3,1,1,ink)
pole(13,4,106,False,3,clay)
for i in range(15):
    x=6+i*8
    shade,mid,lit=(clay[1],clay[3],clay[4]) if i%2==0 else ('b46d49','ffe2a0','fff6cf')
    poly(mid,13+i*7,36,20+i*7,36,x+8,48,x,48)
    box(x,46,8,2,lit);box(x,48,8,4,shade)
    box(x+1,48,6,3,mid);box(x+1,52,6,1,ink)
box(21,19,90,20,ink)
box(22,20,88,17,teal[3]);box(23,21,86,15,teal[1]);box(24,22,84,12,teal[2])
font={'S':[15,16,16,14,1,1,30],'A':[14,17,17,31,17,17,17],
      'R':[30,17,17,30,20,18,17],'I':[7,2,2,2,2,2,7],'-':[0,0,0,7,0,0,0]}
x=37
for ch in 'SARI-SARI':
    for y,row in enumerate(font[ch]):
        for i in range(5):
            if row>>i&1:box(x+(2 if ch in 'I-' else 4)-i,25+y,2,1,cream)
    x+=5 if ch in 'I-' else 7
for x in [30,101]:
    for u,v in [(0,3),(0,-3),(3,0),(-3,0)]:oval(x+u,28+v,2,2,'ffde59')
    oval(x,28,2,2,clay[3])
# Sachet strips, counter jars and a returnable bottle crate.
for i in range(4):
    for j in range([3,2,3,2][i]):
        x,y=22+7*i,53+7*j
        p=[clay,bark,teal,clay][i]
        box(x,y,6,7,p[1]);box(x,y+1,6,5,p[3]);box(x,y+1,1,5,p[-1])
        box(x+2,y+2,3,2,cream);box(x+2,y+4,2,1,'ffda58')
box(32,80,55,20,ink)
for j in range(10):pole(34+j*5,82,16,True,4)
pole(29,79,60);pole(31,96,56,False,3)
for i,c in enumerate(['f79021','e85245','6fb768','ffb93d']):
    x=36+i*12
    box(x-1,68,11,11,ink);box(x,69,9,10,'9bbcaa')
    for j in range(3):
        for k in range(3):
            box(x+3*j,71+k*2,3,2,pick([c,c,'ffca63']))
            box(x+3*j,71+k*2,1,1,cream)
    box(x+1,69,1,6,'fffbe0');box(x+1,66,7,2,clay[3] if i%2 else teal[3])
for i in range(4):
    x=91+i*5
    box(x,83,4,10,leaf[1]);box(x+1,79,2,6,leaf[2]);box(x+1,83,1,5,leaf[5])
pole(90,90,21,False,4,clay);pole(90,96,21,False,3,clay)
for x in range(8,125,15):
    box(x,100,15,6,stone[1]);box(x,100,14,4,stone[3]);box(x,100,14,1,stone[4])
pot(17,102);lamp(107,60)
# Clusters of ripe bananas
for i in range(5):
    x=91+i*4
    poly('f9a82a',x,58,x+1,68,x-5,73,x,72,x+3,68)
    line(x+1,61,x,68,'ffe95e',2)

start('well',42,51,21,46)
oval(21,37,16,10,stone[0])
for y in [38,33,28]:
    oval(21,y,16,8,stone[1]);oval(20,y,15,7,stone[3])
    for i in [-11,-4,5,12]:
        x=21+i+(y%2)*3
        line(x,y+7-abs(i)//3,x,y+11-abs(i)//3,stone[1])
oval(21,28,12,5,ink);oval(21,30,10,3,teal[3])
for x in [6,33]:pole(x,13,19,True,3)
line(21,12,21,29,bark[2])
thatch(21,9,16,8)
start('sign',24,24)
pole(10,5,18,True)
pole(2,4,19,False,8)
for j in range(3):line(14+j,6+j,14+j,10-j,ink)
box(6,8,9,1,ink)

def branch(x,y,u,v,w):
    for k,c in [(w+3,ink),(w,bark[1]),(w//2+1,bark[3]),(1,bark[4])]:
        a=(w-k)//3
        line(x-a,y,u-a,v,c,k)
def frond(x,y,u,v,w,p=leaf,bright=0):
    # Drooping blade with a lit fold
    mx=(x+u)//2;my=(y+v)//2-w//2
    poly(p[bright],x,y,mx-w,my-1,mx+2,my-w,u,v-4,u+1,v,mx,my+w)
    poly(p[bright+1],x,y,mx-w+1,my,mx+1,my-w+1,u,v-1,mx,my+2)
    line(x,y,mx,my-w+1,p[bright+2],2);line(mx,my-w+1,u-1,v-4,p[bright+2])
def fruit(x,y):
    oval(x,y,4,5,ink);oval(x,y,3,4,'e47622')
    oval(x-1,y-1,2,3,'ffc52b');box(x-2,y-3,2,2,'fff07d')
    line(x,y-5,x+1,y-7,leaf[0])
start('mangoBase',56,53,28,48)
branch(27,44,28,6,12);branch(28,31,10,10,6);branch(28,35,45,11,7)
for x in [11,18,28,46]:branch(x,46,29,35,5)
for x in [9,19,37,45]:spray(x,48,5)
# Replay the same leaf pattern in every pose and advance the terrain
# generator by exactly one crown. Only the tips move around fixed branches.
def sway_frames(paint):
    state=rng.getstate()
    for wind in range(-2,3):
        rng.setstate(state)
        paint(wind)
def mango_crown(wind):
    start('mango' if not wind else 'mangoWind'+str(wind),104,96,52,95)
    for x,y,r in [(54,35,30),(25,42,20),(78,42,20),(41,28,20),(62,23,20)]:
        oval(x,y,r,r-5,leaf[0])
    for x,y,b in [(22,48,0),(46,51,1),(80,48,0),(66,40,1),(30,37,1),(14,33,1),
                  (85,33,1),(48,32,2),(23,24,2),(68,21,2),(41,14,2),(58,11,3)]:
        for u,v in [(-13,10),(13,9),(-8,15),(8,14),(0,17)]:
            frond(x,y,x+u+wind,y+v+rand(-2,2)+round(wind*u/18),5,leaf,b)
        for i in range(7):
            a=x+rand(-9,9)
            line(a,y+2,a+3,y,pick(leaf[b+2:b+4]),2)
    for x,y in [(19,54),(37,40),(59,56),(83,50),(64,25)]:
        fruit(x+round(wind*.6),y)
sway_frames(mango_crown)
start('palmBase',42,74,21,70)
for j in range(10):
    x=18+j*j//9;y=65-j*6
    branch(x,y,x+1,y-5,7)
    line(x-3,y-4,x+4,y-5,bark[2],2)
spray(23,71,9)
def palm_crown(wind):
    start('palm' if not wind else 'palmWind'+str(wind),102,102,51,101)
    for u,v,bend,b in [(32,15,14,0),(-39,13,16,1),(17,-17,8,2),(-29,-19,9,2),
                        (-44,-5,12,2),(39,-8,9,2),(-21,24,14,2),(16,23,13,1)]:
        for i in range(12,0,-1):
            t=i/12
            flex=round(wind*t*t)
            x=60+round(u*t)+flex;y=37+round(v*t-bend*math.sin(t*math.pi))+flex*(1 if u<0 else -1)
            a=4 if u>0 else -4
            frond(x,y,x+a+wind,y+rand(7,13),3,leaf,b)
            line(x-a,y-1,x+1,y-2,leaf[b+3],2)
    for x,y in [(55,42),(65,43),(59,49)]:
        oval(x,y,5,5,ink);oval(x,y,4,4,leaf[3]);oval(x-1,y-1,3,3,leaf[5])
sway_frames(palm_crown)
start('bamboo',48,58,24,54)
for j in range(5):
    x=13+5*j
    pole(x,rand(5,19),34,True,3,leaf)
    pole(x,31,23,True,3,leaf)
    for i in range(3):
        y=rand(7,42)
        frond(x,y,x+pick([-12,12]),y+4,3,leaf,rand(1,3))
spray(24,55,11)

# Actors drawn on a 24 × 34 grid. Each step leaves one foot planted.
colors=dict(zip("Xabcfghijklmnpqrstuvwz",
    [ink,'562f39','884235','be633e','e9995b','ffc080','ffdf9e',
    'c0863e','f3b744','ffdf71','fff3bb','d83e39','ff7754','273450',
    '375283','497e9e','73c0c2','9b3558','e25977','ff9a91','756478','bbb1aa']))
def pixels(rows,x,y):
    for j,row in enumerate(rows.strip('\n').splitlines()):
        for i,c in enumerate(row):
            if c!='.':box(x+i,y+j,1,1,colors[c])
hat="""
.........XXXXXX.........
.......XXkkkkkkXX.......
......XkklkjjkjjjX......
.....XkkjjjjjjijiiX.....
.....XkjjjjijiiiiiX.....
....XmmmmmmmmmmmmmX.....
..XXjnnmmmmmmmmmbbjXX...
.XkkjjjkkjjjjjjiijiiiX..
XkkjjjjjjjjjjjjjiijiiiX.
.XiibbccccccccccccbbiX..
..XXaaXXXXXXXXXXXXaaX..."""
farmer="""
....XabbbbaaaabbbaX.....
....XaabbcffffcbaaX.....
....XabcfggggggfbaX.....
...XfabgggggggggfaX.....
...XfcfggXggggXggffX....
...XfcfggXggggXggcfX....
....XbffggggggggfcX.....
.....XbffggbbggffX......
......XXbffffffbX.......
.....XhlmnnmnmmllX......
....XllpqmmmmqpXllX.....
....XlhpqjmmpjqXlhX.....
....XlhpqrqqrrpXhhX.....
....XcfpqqrrqqpXcfX.....
....XfgpqqqqqqpXfgX.....
....XffXpppppppXffX.....
.....XXqrrppprrqXX......"""
lola="""
.........XXXXXX.........
........XzllllzX........
.......XzzllllzzX.......
.......XwzzzzzzwX.......
......XXXwwwwwwXXX......
.....XzzllllllzzzwX.....
....XzllzzzlzlzzzzwX....
...XzzlzzzzwwzzzzzwX....
...XzlzzzwwffwwzzzwX....
...XzzzwwfggggfwwzzX....
...XzzwfggggggggfwzX....
...XzwfgwwggggwwgfzX....
...XwffgXXggggXXgffX....
...XcfuuggfgggguufcX....
....XlfggggbbgggflX.....
.....XbffggggggffX......
......XXbffffffbX.......
.....XuuvllffllvuuX.....
....XvvlutvllvtulvvX....
....XultutlllltutluX....
....XuutXuuuuuuXtuuX....
.....XfffgXXXXgfffX.....
.....XtffggffggfftX.....
.....XtuuXXffXXuutX.....
.....XuvvuuuuuuuvuX.....
....XtuluvutuuvlutX.....
....XtuuvluuuvluutX.....
....XtutuuutuuuutttX....
.....XXXXXXXXXXXXXX.....
......XbcX....XcbX......
.....XbbbX....XbbbX.....
.....XXXXX....XXXXX....."""
start('lola',24,34,12,32);pixels(lola,0,1)
for face in ['front','back','east','west']:
    for step in range(3):
        start(f'player_{face}_{step}',24,34,12,32)
        for x,lift in [(6,step==1),(13,step==2)]:
            pixels("XXXXXX\nXqrrqX\nXqqqqX\nXppppX\nXbccbX\nXbbbbaX\nXXXXXXX",x,26-2*lift)
        bob=int(step!=0)
        pixels(farmer,0,10-bob)
        if face=='back':
            pixels("""
....XaaaaaaaaaaaaaX.....
....XabbaaabbaaaaaX.....
....XaaaaaaaaaaaaaX.....
....XaaabaaaaaaaaaX.....
....XaaaaaaaabaaaaX.....
....XaaaaaaaaaaaaaX.....
.....XaaaaaaaaaaaX......
......XXaaaaaaaXX.......
........XXXXXXX.........
........mmmmmmm.........
.......XXXXXmXXXX.......
.......XikjjjjjiX.......
.......XbiiiiiiiX.......
.......XcbbkkbbbX.......
.......XiijbbjjiX.......
.......XiiiiiiiiX.......
.......XXXXXXXXXX.......""",0,10-bob)
        if face in ['west','east']:
            pixels("""
....XaaaaaaaaabbbaX.....
....XaaaaabbbcfbaaX.....
....XaaaaaaabffgfaX.....
....XaaaafbafggggfX.....
....XaaaaCfafgggXgX.....
....XaaaaabfggggXfX.....
.....XaaaabfggggggX.....
......XXaabffgggbX......
.......XXabfffffX.......
......XbbXllXmmmmX......
......XiiXlllXqmnX......
......XibXhlhXqqX.......
......XiiXhhhXqpX.......
......XibXcffXqpX.......
......XiiXfgfXqpX.......
......XXXXfffXppX.......
.......XqpXXXprqX.......""".replace('C','c'),0,10-bob)
        pixels(hat,0,1-bob)
        if face=='west':frames['player_west_'+str(step)]=(im.transpose(Image.Transpose.FLIP_LEFT_RIGHT),12,32)
start('cora',24,34,12,32)
pixels(lola.replace('z','a').replace('w','b').replace('llll','abaa').replace('v','n').replace('u','m').replace('t','b'),0,1)
pixels("XsssssssssX\nXslsssssssX\nXslsssssssX\nXsssssssssX\nXrrrrrrrrrX",7,25)
bloom(18,9)
# Tools, produce and gifts. Each icon is a discrete 16px cell.
def icon(key):start('icon_'+key,16,16,8,12)
icon('pechay')
for x,y in [(7,4),(4,7),(11,6),(8,9)]:
    oval(x,y,4,4,leaf[0]);oval(x,y-1,3,3,leaf[3])
    line(x-2,y-2,x,y-3,leaf[5],2)
    line(x,y,8,14,'ecf7a7',2)
icon('mango');fruit(8,9)
icon('flower')
for x,y in [(5,6),(11,6),(8,4),(6,10),(10,10)]:
    oval(x,y,3,3,leaf[1]);oval(x,y,2,2,'fff7de')
oval(8,7,2,2,bark[5])
icon('bamboo')
for x,y in [(4,4),(9,1)]:pole(x,y,11,True,3,leaf)
icon('talong')
for i in range(6):
    x,y=11-i,4+i
    oval(x,y,4,4,ink);oval(x,y,3,3,'784097')
line(3,10,6,7,'d781cb',2);box(9,1,5,3,leaf[3])
icon('kamatis')
oval(8,9,7,6,ink);oval(8,9,6,5,clay[2]);oval(7,8,5,4,clay[3])
box(4,6,3,2,'ffcea5');box(6,2,3,4,leaf[1]);box(4,3,8,2,leaf[3])
icon('sili')
poly(ink,0,14,7,10,10,2,15,4,12,12,7,14)
poly('f74130',2,13,8,10,11,3,14,5,11,11,7,13)
line(11,5,9,9,clay[4]);box(11,1,4,3,leaf[2])
icon('sitaw')
for x in [9,13]:
    for i in range(4):
        oval(x-i*2,4+i*3,2,2,leaf[1]);oval(x-i*2,4+i*3,1,1,leaf[5])
icon('kalabasa')
box(7,0,3,6,leaf[2])
for x in [4,11,8]:
    oval(x,9,4,6,bark[1]);oval(x,9,3,5,'f68728');line(x-2,8,x,5,'ffdf69')
icon('seed')
box(2,1,12,15,ink);box(3,2,10,13,bark[5]);box(3,3,10,2,bark[3])
oval(7,10,3,2,bark[2]);oval(10,8,2,2,leaf[3]);box(6,9,2,1,cream)
icon('fish')
poly(ink,0,4,6,7,9,2,15,7,15,10,6,12,0,14)
oval(9,8,6,4,'405481');oval(9,9,5,3,'7bc9cc');box(7,10,6,2,cream)
box(11,7,2,2,ink);line(1,6,1,12,teal[4],2)
icon('meal')
oval(8,9,7,6,ink);oval(8,9,6,5,'ef9980');oval(8,7,7,4,cream);oval(8,7,6,3,bark[3])
box(5,6,4,2,'ffe5a1');box(9,5,3,3,leaf[4])
icon('shell')
oval(8,8,7,6,ink);oval(8,8,6,5,'fc9572')
for x in [3,6,9,12]:line(x,5,8,13,cream)
icon('charm')
for i in range(4):line(1,8,8,1+i,'ffdf79');line(8,1+i,15,8,'ffdf79')
oval(8,8,4,4,teal[1]);oval(8,8,3,3,'55edc6');box(6,6,2,2,cream)
icon('hand')
for x,h in [(2,8),(5,3),(8,1),(11,2),(14,5)]:
    box(x-1,h,3,12-h,ink);box(x,h+1,2,11-h,'ffc078')
box(4,8,11,7,ink);box(5,7,9,7,'ffb465');box(3,9,5,3,'ffcd81')
icon('water')
oval(11,6,4,4,ink);oval(11,6,3,3,teal[3]);oval(11,6,2,2,ink)
poly(ink,0,5,3,5,6,9,6,4,14,4,14,15,5,15)
line(1,6,6,11,'7fcbd2',2);box(6,5,7,9,'39859d');box(7,6,2,7,'9fe3dd')
box(5,4,9,2,cream)
icon('hoe')
for c,w in [(ink,4),(bark[4],2)]:line(2,14,12,2,c,w)
poly(ink,6,1,13,3,15,8,14,11,9,9,10,6)
poly('a8bccc',7,2,12,4,14,8,10,7);box(10,8,4,2,cream)
icon('rod')
line(1,14,10,2,ink,3);line(1,14,10,2,'ffc969')
line(10,2,14,5,cream);line(14,5,14,11,cream)
oval(13,12,2,2,clay[3]);box(12,11,3,1,cream)
icon('coin')
oval(8,8,7,7,bark[1]);oval(8,8,6,6,'ffdf52');oval(8,8,5,5,'ed912a')
box(6,4,2,9,cream);box(5,6,8,1,cream);box(8,4,3,5,cream)
icon('energy')
poly(ink,6,0,14,0,10,6,15,6,4,15,6,9,2,9)
poly('ffe765',7,1,12,1,8,7,13,7,6,13,8,8,4,8)
icon('heart')
for x in [5,11]:oval(x,6,4,4,'ab334e')
poly('ff6366',2,6,14,6,8,14)
box(4,4,3,2,cream)
icon('talk')
oval(8,7,7,6,ink);oval(8,7,6,5,cream);poly(cream,4,9,4,14,9,9)
for x in [4,7,10]:box(x,6,2,2,ink)
icon('enter')
box(3,6,10,9,ink);box(4,6,8,8,bark[5]);box(7,8,3,6,bark[1])
poly(clay[2],0,7,8,0,15,7)


for key,p in [('dry',['733c32','934b33','b6643b','d7834b','eda95f']),
              ('wet',['462c3c','64393c','82483a','a55d42','b97349']),
              ('rough',['8d5433','ad6939','bf8146','da9c57','edb969'])]:
    start(key,32,30,16,15)
    for i in range(3):
        y=4+i*8
        box(2,y,28,8,p[0]);box(3,y-1,26,7,p[1])
        box(3,y,26,4,p[2]);box(4,y,24,2,p[3])
        for j in range(10):
            x=rand(4,26)
            box(x,y+rand(-1,4),rand(1,3),rand(1,2),pick(p[1:]))
    if key=='rough':
        # Dry compacted earth with cracks and wiry grass. Only prepared
        # beds have continuous furrows.
        box(2,4,28,24,p[0]);box(2,3,27,23,p[1])
        box(3,3,26,21,p[2]);box(4,3,24,2,p[3])
        for x,y in [(3,6),(16,10),(5,15),(19,18),(8,22)]:
            box(x,y,8,2,p[3]);box(x+2,y-1,4,2,p[3]);box(x+1,y,3,1,p[4])
        for x,y in [(10,4),(20,14),(8,17)]:
            for i,shift in enumerate([0,1,1,2,1,0,0]):
                box(x+shift,y+i,2,1,p[1]);box(x+shift+2,y+i,1,1,p[3])
            box(x+3,y+3,3,1,p[1]);box(x+5,y+2,2,1,p[1])
        for x,y in [(7,12),(18,22),(25,11)]:
            oval(x,y,3,2,p[0]);oval(x,y-1,2,1,p[4])
            box(x-2,y-2,3,1,p[3])
        for x,y in [(7,22),(21,8)]:
            box(x-3,y,7,2,p[0])
            for dx,dy in [(-3,-4),(0,-6),(4,-3)]:
                line(x,y,x+dx,y+dy,'536a32',2);line(x,y-2,x+dx,y+dy,'c3ce50')
    if key=='wet':
        for x,y in [(3,17),(23,9),(15,22)]:
            box(x,y,5,2,'619ca1');box(x,y,3,1,'a3e2cf')
start('sprout',20,20,10,13)
oval(10,14,5,2,'582939')
line(10,14,10,8,leaf[1],3);line(10,14,10,8,leaf[5])
for x,y in [(5,7),(14,5)]:
    oval(x,y,4,3,leaf[0]);oval(x,y-1,3,2,leaf[4]);line(x-1,y-1,x+1,y-2,leaf[6])
    line(x,y,10,10,leaf[5],2)
for k in ['pechay','talong','sili','sitaw','kamatis','kalabasa','green']:
    start('crop_'+k,32,30,16,19)
    oval(16,23,13,4,'613038')
    if k=='pechay':
        for x,y in [(16,13),(8,20),(23,20),(16,24)]:stamp('icon_pechay',x,y)
    else:
        for x,y in [(15,19),(9,24),(22,24)]:spray(x,y,10)
        if k!='green':
            for x,y in [(10,23),(20,17)]:stamp('icon_'+k,x,y)

for stage in ['broken','supplies','restored']:
    start(stage,98,48,49,26)
    for i in range(15):
        x=i*6+4
        if stage!='restored' and 3<i<12:continue
        y=15+rand(-1,1)
        pole(x,y,24,True,5)
        box(x+2,y+4,2,2,bark[1]);box(x+2,y+20,2,2,bark[1])
    for x in [4,23,76,92]:
        for y in [8,32]:pole(x,y,12,True,4)
    for y in [10,34]:
        pole(2,y,25);pole(75,y,21)
        if stage=='restored':
            pole(25,y,51)
            for x in [39,57]:pole(x,y-2,12,True)
        else:line(24,y,33,y+6,bark[1],2)
    if stage=='supplies':
        for y in [19,23,27]:pole(0,y,25,False,3,leaf)
        for x in [5,19]:box(x,18,2,13,bark[1])
start('post',16,38)
pole(6,7,30,True,4)
lamp(8,8)
start('fountain',36,32,18,24)
for dy,c in [(4,stone[0]),(2,stone[2]),(0,stone[4])]:oval(18,16+dy,17,10,c)
oval(18,16,14,8,teal[1]);oval(18,17,13,7,'53bfc5')
for x in [9,25]:line(x,19,18,7,'b7faff',2)
pole(16,5,14,True,4,stone);oval(18,6,7,4,stone[1]);oval(18,5,7,3,stone[4])
oval(18,5,5,2,teal[3]);box(17,0,2,6,'d1fff9')
start('fence',36,19,18,16)
for y in [5,11]:pole(0,y,36,False,3)
for x in [2,31]:
    pole(x,1,16,True,4);box(x-1,6,6,2,bark[1]);box(x-1,7,5,1,bark[4])
start('shrub',42,25)
for x,y in [(10,19),(31,18),(23,13),(17,22)]:
    oval(x,y-4,9,6,leaf[1])
    for i in range(9):
        u=x+rand(-7,7);v=y-rand(4,9)
        oval(u,v,3,2,leaf[rand(2,4)]);line(u-1,v,u+1,v-1,leaf[5])
for x,y in [(5,12),(9,8),(17,15),(25,6),(29,10),(36,9)]:bloom(x,y)
start('rock',18,12)
oval(8,7,8,4,stone[0]);oval(8,6,7,4,stone[2]);oval(6,4,5,3,stone[3]);line(3,3,8,2,stone[4],2)

# The three neighbours on the lane to the river.
start('nestor',26,35,13,33)
pixels("""
........XXXXXXX........
......XXaaaaabbXX......
.....XabbaaaaaaaaX.....
....XaaaaabbaaabaaX....
....XwwwaaaaaaawwaX....
...XwwaacffffffawwaX...
...XawcfgggggggfcwaX...
...XacfaaaggggaaafaX...
...XfcfgXggffggXgffX...
...XcffgXggffggXgfcX...
....XbfgggaaaagggbX....
.....XbaaaabbaaaabX....
.....XbcfgghhggfcbX....
....XkkbccccccccbkkX...
...XkjjjXbaaaaabXjjjX..
...XkjjjpXffffXpjjjiX..
..XkijjiprrrrrrpjjjjiX.
..XkiiiipqrqqrqpijjiiX.
..XkkjkjpqqppqqpkjkjjX.
...XcffXphhrrhhpXffcX..
...XfffXppppppppXfffX..
...XggfXbbbbkjbbXfggX..
...XffXabcbciibaXXffX..
....XXapqqppppqqaXXX...
.....XappppXppppaX.....
......XqrrqXXqrrqX.....
......XqqqqXXqqqqX.....
......XppppXXppppX.....
.....XbbccbaabccbbX....
....XbbccbaaabccbbbX...
....XaaaaaaXXaaaaaaX...
....XXXXXXX..XXXXXX....""",1,2)
line(19,22,21,27,bark[4],2);box(16,21,6,3,stone[1]);box(16,21,6,1,stone[4])
start('jun',24,34,12,32)
pixels(farmer.replace('g','f').replace('m','s').replace('n','r'),0,10)
pixels("""
........XXXXXXX........
......XXrsssssrXX......
.....XrrssssssrrrX.....
.....XrrslllsrrrqX.....
....XqrrrssssrrrqpX....
....XppqqqrrrrrqppX....
....XXXXXXXXXXXXXXX....
.......XrrrrrrrrrrrrX..
........XXXXXXXXXXXXX..""",0,3)
pixels("""
......XlsssssslX.......
......XlrrrrrrlX.......
......XlsssssslX.......
......XlrrrrrrlX.......
......XpppXXpppX.......
......XrrrXXrrrX.......
......XfffXXfffX.......
......XfffXXfffX.......
.....XbbbXXXXbbbX......
.....XXXXX..XXXXX......""",0,23)
line(17,27,21,6,bark[1],2);line(21,6,23,15,cream)
start('lila',24,34,12,32)
pixels("""
.....XXXXXX.............
....XabbbaaXXXXX........
....XaaaaaallllXX.......
....XaaallljjjjjlX......
.....XaljjjjkkkkjlX.....
....XaljkkjjjjllkjX.....
....XajajlllllaaajX.....
....XaaaabbaaaaaaaX.....
....XaaaaccfffcaaaX.....
....XaacfggggggfbaX.....
....XacfggggggggfaX.....
....XcfggXggggXggfX.....
....XcfggXggggXggfX.....
....XbfnnggggggnnfX.....
....XabffglbbglffX......
.....XaabffffffbX.......
.....XjnmXffffXmmjX.....
....XkkjjlXbbXljjjjX....
....XkjjjlllllljjjiX....
....XjjijlhllhljijiX....
....XmillllllllliimX....
.....XfXlhllllhlXfX.....
.....XgXlmmmmmmllgX.....
.....XfXllllllllXfX.....
......XllhhhhhhllX......
......XllhllllhllX......
.....XjlllhhhhllljX.....
.....XjjlllllllljjX.....
.....XiiiiiiiiiiiiX.....
......XXXfXXXXfXXX......
......XmmX....XmmX......
.....XXXXX....XXXXX.....""",0,1)
# A shaded lunch counter. Hanging enamel pans, steam, and bowls on a gingham cloth.
start('eatery',128,104,64,70)
box(13,28,102,69,ink)
for x in range(15,114,4):pole(x,37,58,True,3)
box(23,46,81,35,'472538')
for x in [13,52,74,109]:pole(x,40,55,True,5)
for y in [68,83,88]:pole(22,y,28)
for y in [68,83,88]:pole(81,y,24)
for x in [22,81]:
    for i in range(4):
        u=x+6*i
        box(u,72,6,11,clay[2])
        box(u,72+i%2*4,6,5,cream)
        box(u,72+(i+1)%2*4,6,3,clay[4])
        oval(u+3,66,3,2,cream);box(u+1,64,5,1,clay[2])
for x in [27,36,45]:
    line(x,41,x,54,stone[3],2);oval(x,56,4,5,stone[2]);oval(x,57,3,4,stone[0])
oval(92,63,9,5,ink);oval(92,62,8,5,stone[2]);pole(82,57,20,False,2,stone)
for x in [89,95]:
    line(x,55,x+2,52,cream);line(x+2,52,x,49,cream)
for y in [91,96]:pole(49,y,32)
poly(ink,16,9,111,9,127,43,0,43)
for i in range(5):
    y=9+i*6
    for j in range(12):
        x=round(64+(j-6)*(8+i*.55))
        box(x,y,10,8,teal[0]);box(x+1,y,9,6,teal[2]);box(x+1,y,3,5,teal[3]);box(x+1,y+4,8,1,teal[4])
pole(14,6,100,False,4,teal)
pole(4,42,120,False,4,teal)
box(44,28,40,15,ink);box(45,29,38,13,clay[2])
pixels("""
l....lll.l.....ll..
l.....l..l....l..l.
l.....l..l....l..l.
l.....l..l....llll.
l.....l..l....l..l.
l.....l..l....l..l.
llll.lll.llll.l..l.""",55,32)
pot(12,97);pot(113,99)
start('jetty',44,27,12,16)
for x in [2,35]:pole(x,5,21,True,5)
for i in range(4):pole(0,2+i*5,43)
for x in [2,35]:pole(x,1,9,True,5)
box(29,14,11,8,stone[1]);oval(34,13,5,2,stone[3]);oval(34,13,4,1,teal[2])

# Garden keyframes. Coordinates below are relative to the soles. Crouching
# changes the knees, shoulder, eyes and brim independently; feet stay planted.
def sleeve(x,y,u,v):
    for width,c in [(6,ink),(4,'d88049'),(2,'ffbe75')]:
        line(x,y,u,v,c,width)
    oval(x,y,3,3,ink);oval(x,y-1,2,2,cream)
    oval(u,v,2,2,ink);box(u-1,v-1,3,3,'f69b52');box(u-1,v-1,2,2,'ffd486')

def can(x,y,tilt):
    # Aqua enamel, brass band and perforated rose. Origin at top of handle.
    low=[-1,3,8][tilt]
    for w,c in [(5,ink),(3,'287797'),(1,'a8fff4')]:
        line(x+2,y+7,x+9,y+low,c,w)
    box(x+8,y+low-2,4,6,ink)
    box(x+9,y+low-1,2,4,'f0ab46')
    box(x+10,y+low,1,2,'ffeda0')
    oval(x,y+3,5,4,ink);oval(x,y+3,4,3,'70d8dc');oval(x,y+3,3,2,ink)
    for i in range(-5,6):
        h=y+3+(i*tilt)//4
        box(x+i,h,1,10,ink)
        if abs(i)!=5:
            box(x+i,h+1,1,8,'277088')
            box(x+i,h+1,1,6,'38b6b2' if i<2 else '278e98')
            box(x+i,h+1,1,1,'a8fff4')
            box(x+i,h+6,1,1,'ffd368')
            if i==-3:box(x+i,h+2,1,4,'adf3cd')

# Rear grip and iron socket, measured from the standing foot pivot. The
# swing foreshortens towards the viewer. The last three positions bite,
# rake and rebound. Each direction keeps the hands on the same haft.
swings={
    'east':[(3,-9,20,-17),(3,-13,16,-28),(3,-16,7,-36),(5,-16,19,-30),
            (6,-13,25,-17),(5,-8,21,-5),(3,-8,16,-5),(3,-10,19,-13)],
    'front':[(-4,-9,11,-20),(-3,-12,12,-27),(-1,-14,10,-32),(-2,-12,14,-24),
             (-4,-10,14,-9),(-2,-7,14,8),(-3,-8,10,4),(-5,-9,11,-13)],
    'back':[(6,-10,20,-18),(7,-13,21,-28),(8,-15,15,-34),(8,-14,22,-28),
            (7,-11,23,-20),(5,-9,7,-19),(6,-8,8,-16),(6,-10,18,-16)]
}
def hoe(ax,ay,bx,by,facing,i):
    x,y,u,v=swings[facing][i]
    dx,dy=u-x,v-y
    x+=ax;y+=ay;u+=ax;v+=ay
    side=facing=='east'
    rear=facing=='back'
    # Hands flank a binding. Tuck the far sleeve under the handle.
    fx,fy=round(x+.41*dx),round(y+.41*dy)
    sleeve(bx+5,by+2,fx,fy)
    for w,c in [(5,ink),(3,bark[2]),(2,bark[4]),(1,bark[6])]:
        line(round(x-.24*dx),round(y-.24*dy),u,v,c,w)
    for f in (.19,.29,.78):
        xx,yy=round(x+dx*f),round(y+dy*f)
        box(xx-1,yy-1,3,3,clay[1]);box(xx-1,yy-1,2,2,clay[4])
    # Blue iron, dark forged socket, pale cutting edge.
    k=math.hypot(dx,dy)
    a,b=dx/k,dy/k
    def blade(col,*points):
        poly(col,*(n for h,l in points for n in (round(u+a*h-b*l),round(v+b*h+a*l))))
    blade(ink,(-3,-2),(2,-2),(3,2),(4,7),(-5,7),(-3,2))
    blade('446482',(-2,0),(1,0),(3,6),(-4,6))
    blade('82aec1',(-1,1),(1,1),(2,5),(-3,5))
    blade('f8fcda',(-3,5),(2,5),(3,6),(-4,6))
    box(u-2,v-2,4,4,ink);box(u-1,v-1,2,2,'ffb659')
    sleeve(bx if side else bx+(6 if rear else -6),by+2,x,y)
    oval(fx,fy,2,2,ink);box(fx-1,fy-1,3,3,'f79c52');box(fx-1,fy-1,2,2,'ffe193')

def sow(ax,ay,bx,by,facing,i):
    side=facing=='east'
    rear=facing=='back'
    # A folded kraft packet in the off hand. The free hand pinches,
    # scatters, presses the mound flat, and returns to the pocket.
    px,py=ax+(8 if side else -8),by+3
    sleeve(bx+(3 if side else -5),by+1,px,py+2)
    box(px-4,py-4,9,10,ink);box(px-3,py-3,7,8,'d68537')
    box(px-3,py-2,6,6,'ffe383');box(px-2,py-4,6,2,'fff2bf')
    box(px-1,py,3,3,leaf[1]);box(px+1,py-1,2,2,leaf[3])
    if side:
        u,v=[(2,-9),(6,-12),(10,-14),(15,-11),(17,-5),(16,1),(9,-5)][i]
    elif rear:
        u,v=[(7,-9),(7,-13),(9,-16),(13,-20),(12,-19),(10,-16),(9,-12)][i]
    else:
        u,v=[(4,-9),(-4,-12),(0,-13),(6,-6),(5,0),(2,5),(4,-4)][i]
    sleeve(bx+(0 if side else 6),by+2,ax+u,ay+v)
    if i==2:
        oval(ax+u+2,ay+v-2,2,2,ink);box(ax+u+1,ay+v-3,3,3,'ffcd44')
    if i==5:box(ax+u-2,ay+v,6,2,'ffb96d')

# A short, broad-backed field bolo. Coordinates are the grip and the
# cutting tip. The compound sweep passes low through the outer culms.
cuts={
 'east':[(5,-10,16,-15),(5,-14,12,-25),(3,-17,2,-30),(7,-16,15,-26),
         (11,-12,24,-15),(11,-6,23,-4),(8,-6,20,-2),(5,-8,17,-9)],
 'front':[(5,-10,17,-10),(7,-13,17,-20),(7,-16,13,-27),(9,-12,20,-16),
          (8,-6,20,-2),(4,0,6,14),(-2,-1,-7,11),(-3,-6,-14,0)],
 'back':[(7,-10,18,-12),(8,-14,20,-20),(9,-16,17,-28),(10,-14,22,-23),
         (12,-10,24,-15),(10,-10,9,-24),(8,-7,4,-20),(7,-10,18,-13)]
}
def bolo(ax,ay,bx,by,facing,i):
    x,y,u,v=cuts[facing][i]
    dx,dy=u-x,v-y
    length=math.hypot(dx,dy)
    nx,ny=-dy/length,dx/length
    x+=ax;y+=ay;u+=ax;v+=ay
    def edge(col,*pts):
        poly(col,*(n for f,h in pts for n in (round(x+f*dx+nx*h),round(y+f*dy+ny*h))))
    if facing!='east':sleeve(bx-6,by+2,ax-7,by+7)
    edge(ink,(-.25,-2),(.83,-2),(1.07,-1),(.78,3),(.61,3),(.23,1),(-.25,2))
    edge('52768b',(.22,-1),(.95,-1),(.7,2),(.26,0))
    edge('c1e2e2',(.32,0),(.95,-1),(.73,2),(.49,1))
    edge('fff6ca',(.45,1),(.74,1),(.97,-1),(.76,2))
    edge('ea9d41',(.18,-1),(.26,-1),(.26,1),(.18,1))
    sleeve(bx+(0 if facing=='east' else 6),by+2,x,y)

# The line and the flexible part of the rod are connected in the renderer.
# Export the exact hand pivot with the frame metadata to avoid hand drift.
grips=[(6,-9),(6,-13),(4,-15),(5,-17),(9,-14),(13,-10),(12,-9),
       (10,-11),(9,-11),(9,-14),(7,-17),(6,-14),(8,-12),(11,-13)]
def angler(ax,ay,bx,by,i):
    x,y=grips[i]
    x+=ax;y+=ay
    sleeve(bx+3,by+1,x,y)
    oval(x-2,y+3,3,3,ink);oval(x-2,y+3,2,2,'d67833')
    box(x-3,y+2,2,2,'ffe193')
    sleeve(bx-1,by+1,x-4,y+(4 if i in (8,10,12) else 2))
    box(x-1,y-1,3,3,'ffc06b');box(x,y-1,2,1,'ffebac')

# Head movement in y and x per key. Offset the shoulders less than the hat.
poses={
 'cut':([1,0,-1,0,3,7,6,2],[0,-1,-3,-1,3,6,4,1]),
 'rod':([1,0,-1,-2,0,4,3,1,2,1,-2,-1,1,1],[0,0,-2,-3,1,6,5,2,3,0,-4,-3,0,2]),
 'water':([0,-1,1,2,0],[0,1,2,3,1]),
 'harvest':([1,4,8,3,-1],[1,4,6,4,1]),
 'till':([1,0,-2,-1,2,7,6,2],[0,0,-2,0,3,6,5,2]),
 'plant':([1,3,4,5,7,9,5],[0,2,3,5,6,7,3])
}
for task,(bends,leans) in poses.items():
    for facing in ('east','front','back'):
        if task=='rod' and facing!='east':continue
        side=facing=='east'
        rear=facing=='back'
        for i,bend in enumerate(bends):
            reach=leans[i] if side else 0
            extra=task in ('till','plant','cut','rod')
            ax,ay=(20,46) if extra else (12,34)
            name=f'{task}_{facing}_{i}'
            start(name,56 if extra else 35 if side or rear else 29,70 if extra else 41,ax,ay)
            base=frames[f'player_{facing}_0'][0]
            im.alpha_composite(base.crop((0,26,24,34)),(ax-12,ay-6))
            if extra:
                # Keep the raised shoulders connected to the waistband.
                box(ax-6,ay-12,12,8,ink);box(ax-5,ay-11,10,6,'3e5476')
            if bend>=3:
                pixels("XXXXXX\nXqrrqX\nXqqqpX",ax+(3 if side else 1),ay-6)
            by=ay-13+min(bend,4)
            bx=ax+reach//2
            if side:
                pixels("XbbXXnmmX\nXiibXlXpqX\nXibXlhXpqX\nXiiXlhXpqX\nXibXccXppX\nXXXXpppXX",bx-6,by)
            elif rear:
                pixels("XmmmmmmmmmmX\nXqXXXXXXXXqX\nXpXijjjjiXpX\nXpXckkkkcXpX\nXpXbbkkbbXpX\nXpXiijjiiXpX\nXqXXXXXXXqqX",bx-6,by)
            else:
                pixels("XllmnnmmllX\nXpqmmmmqpXX\nXpqjmmpjqX\nXpqrqqrrpX\nXpqqrrqqpX\nXppppppppX",bx-5,by)
            head_y=ay-32+bend
            if rear:head_y-=min(bend,2)
            im.alpha_composite(base.crop((0,9,24,19)),(ax-12+reach,head_y+9))
            pixels(hat,ax-12+reach,head_y+1+max(0,bend//3))
            if bend>=4:
                # The brim rolls towards the viewer as the farmer looks down.
                for x in range(-8,9):
                    h=head_y+11+bend//3-abs(x)//4
                    box(ax+reach+x,h-2,1,4,ink)
                    box(ax+reach+x,h-3,1,3,'df8f3b')
                    box(ax+reach+x,h-3,1,1,'ffe477')
            if rear:back=im.copy()
            if task=='cut':bolo(ax,ay,bx,by,facing,i)
            elif task=='rod':angler(ax,ay,bx,by,i)
            elif task=='till':hoe(ax,ay,bx,by,facing,i)
            elif task=='plant':sow(ax,ay,bx,by,facing,i)
            elif task=='water':
                cx=ax+([5,7,10,10,7] if side or rear else [3,4,5,5,4])[i]
                cy=ay+[-10,-13,-14,-13,-11][i]+([-2,-5,-8,-10,-6][i] if rear else 4 if not side else 0)
                if not side and not rear:sleeve(ax-6,by+2,ax-2,cy+5)
                can(cx,cy,[0,0,1,2,1][i])
                sleeve(bx+(0 if side else 6),by+2,cx-1,cy)
            elif side:
                sleeve(bx,by+2,ax+[6,11,16,12,8][i],ay+[-8,-5,0,-8,-16][i])
            else:
                for a in (-1,1):
                    sleeve(ax+6*a,by+2,ax+([7,8,9,10,9] if rear else [6,6,5,4,4])[i]*a,
                           ay+([-11,-14,-16,-18,-20] if rear else [-7,-3,3,-5,-13])[i])
            if rear:im.alpha_composite(back)
            if extra:
                bounds=im.getbbox()
                assert min(bounds[:2])>0 and bounds[2]<im.width and bounds[3]<im.height
                frames[name]=(im.crop(bounds),ax-bounds[0],ay-bounds[1])

# From a pinched seed to two cotyledons. The final pose is the usual sprout.
start('kernel',7,6,3,3)
oval(3,3,3,2,ink);oval(3,2,2,2,'94502e');box(2,1,3,3,'ffb42f');box(2,1,2,2,'fffb9c')
for i in range(3):
    start(f'unfurl_{i}',20,20,10,13)
    oval(10,14,5,2,'582939');oval(10,13,4,1,bark[3])
    y=12-i*3
    line(10,14,10,y,leaf[1],3);line(10,13,10,y,leaf[5])
    for a in (-1,1):
        x=10+a*(i+1)
        oval(x,y,1+i,2+i,leaf[0]);oval(x,y-1,i,1+i,leaf[4]);box(x,y-i,1,2,leaf[6])


# Leave living shoots around the pale cut ends. No extra random draws
# here, since the same generator also lays out the static terrain.
start('cutBase',34,23,17,19)
oval(17,19,14,3,leaf[1])
for x,h in [(6,7),(12,11),(17,6),(22,8),(27,6)]:
    box(x-2,19-h,5,h,ink);box(x-1,19-h,3,h,leaf[2]);box(x-1,19-h,1,h,leaf[4])
    oval(x,19-h,2,1,'ffe399');line(x-1,19-h,x+1,19-h,bark[2])
for x,y in [(1,13),(2,8),(31,11),(20,3)]:
    poly(leaf[1],x,y,16,20,x+3,y+5)
    line(x,y,round((x+16)/2),round((y+20)/2),leaf[5])
start('bundle',24,22,12,11)
for x,y in [(1,12),(6,16),(3,14)]:
    for w,c in [(6,ink),(4,leaf[2]),(2,leaf[4])]:line(x+2,y+1,x+14,y-9,c,w)
    for j in (5,10):line(x+j,y+2-j,x+j+1,y+4-j,leaf[6])
    oval(x+2,y+1,2,2,cream);oval(x+2,y+1,1,1,bark[2])
line(8,8,14,15,ink,4);line(8,8,14,15,'f6ae58',2)
start('float',10,14,5,11)
box(4,0,2,8,ink);box(4,1,2,3,'ffe26a')
oval(5,8,4,4,ink);oval(5,8,3,3,'ed5132')
box(2,8,7,2,'fffce4');box(3,6,2,1,'ffeba5')
for i in (0,1):
    start('tilapia_'+str(i),23,19,19,9)
    poly(ink,9,6,7,1,14,3,16,5,18,7,12,7)
    line(9,3,14,4,'69adbb',2)
    tail=4 if i else 0
    poly(ink,8,9,1,5+tail,2,10+tail,1,15+tail,9,11)
    poly('6195b6',7,10,3,8+tail,3,13+tail)
    oval(13,10,8,6,ink);oval(13,10,7,5,'477bb0')
    oval(14,11,6,4,'80d9cd');oval(14,13,4,1,'fff2bd')
    for x in (8,11,14):line(x,6,x-1,10,'2c5277',2)
    line(8,8,13,7,'8ce7ee');box(13,10,2,2,'ff9b49')
    oval(17,9,2,2,'fff8d3');box(17,8,2,3,ink);box(16,8,1,1,'ffffff')
    box(19,12,3,1,ink)

# Locomotion. The soles and upper body share one origin. Sample the legs
# every world pixel, the shoulders every four. West reflects the whole stack.
def trim(key,ax,ay):
    l,t,r,b=im.getbbox()
    assert l>0 and t>0 and r<im.width and b<im.height,key
    frames[key]=(im.crop((l,t,r,b)),ax-l,ay-t)

def boot(face,x,y,near,lift):
    toe=1 if face=='east' else 0
    x+=toe
    box(x-3,y-3,6+toe,4,ink)
    box(x-2,y-2,4+toe,2,'9f4d34' if near else '663635')
    if near:
        box(x if toe else x-2,y-2,2,1,'f59b4d')
    if lift>1:box(x-2,y,4,1,'713b37')

def legs(face,phase,rest=False):
    side=face=='east'
    key='feet_'+face+'_'+str(phase)
    start(key,34,26,17,17)
    feet=[]
    for n in range(2):
        # Stance occupies almost half the stride. On the return, the heel
        # lifts first, then the knee passes the planted leg and extends.
        p=(phase+16*n)%32
        lift=0 if p<15 else [1,2,2,3,3,3,3,3,3,3,2,2,2,2,1,1,0][p-15]
        travel=7-p if p<15 else [-8,-8,-8,-7,-6,-5,-4,-2,0,2,4,5,6,7,7,7,7][p-15]
        if rest:travel,lift=0,0
        if side:
            x=17+(travel if not rest else (3 if n else -3))
            y=17-lift
        else:
            x=17+(1 if n else -1)*(3 if lift>=2 else 4)
            y=17+round(travel*.43)*(1 if face=='front' else -1)-lift
        feet.append((x,y,n,lift))
    if not side:feet.sort(key=lambda foot:foot[1])
    for x,y,n,lift in feet:
        near=n==1 if side else y>=16
        hip=17+(1 if n else -1)*(1 if side else 3)
        knee=(hip+x)//2+int(side)*(1+lift)
        mid=(10+y-3)//2
        for w,c in [(6,ink),(4,'385782' if near else '283550')]:
            line(hip,9,knee,mid,c,w)
            line(knee,mid,x,y-3,c,w)
        box(x-2,y-4,4,2,'517c99' if near else '3a5972')
        boot(face,x,y,near,lift)
    trim(key,17,17)

def upper(face,i,holding):
    # Walking keyframes 0–7, then resting, inhale, rise, blink and glance.
    side=face=='east'
    rear=face=='back'
    walk=i<8
    key=('hold_' if holding else 'body_')+face+'_'+str(i)
    start(key,44,44,20,37)
    shoulder=[0,1,0,-1,0,1,0,-1,0,0,-1,0,0][i]
    head=[0,1,0,-1,0,1,0,-1,0,-1,-1,0,0][i]
    twist=[1,1,0,0,-1,-1,0,0,0,0,0,0,1][i]
    cx=20+(int(walk) if side else twist)
    by=24+shoulder
    swing=[-6,-4,0,4,6,4,0,-4,0,0,0,0,1][i]
    # Far arm, indigo bib, woven pack, scarf knot and cord.
    if side and not holding:sleeve(cx+3,by+1,cx+4+swing,by+6-abs(swing)//2)
    box(14,by,12,30-by,ink)
    box(15,by+1,10,29-by,'273450')
    box(16,by+3,8,27-by,'375283')
    if side:
        pixels('XbbXXnmmX\nXiibXlXpqX\nXibXlhXpqX\nXiiXhhhqpX\nXibXccXppX\nXiiXlhXppX\nXXXXpppXX',cx-7,by)
    elif rear:
        pixels('XmmmmmmmmmmX\nXqXXXXXXXXqX\nXpXijjjjiXpX\nXpXckkkkcXpX\nXpXbbkkbbXpX\nXpXiijjiiXpX\nXpXXXXXXXXpX',cx-6,by)
    else:
        pixels('XllmnnmmllX\nXpqmmmmqpXX\nXpqjmmpjqX\nXpqrqqrrpX\nXpqqrrqqpX\nXppppppppX',cx-5,by)
    if side or rear:
        tail=[1,0,-1,0,1,0,-1,0,1,0,0,1,1][i]
        line(cx-3,by,cx-8-int(walk)*2,by+1+tail,ink,4)
        line(cx-3,by,cx-8-int(walk)*2,by+1+tail,'e64c38',2)
        box(cx-7,by,2,1,'ffad51')
    if side:
        if holding:
            sleeve(cx+1,by+1,cx+8,by+5)
        else:
            sleeve(cx-2,by+1,cx-1-swing,by+6-abs(swing)//2)
    else:
        for sign in [-1,1]:
            reach=swing*sign*(1 if rear else -1)
            if holding and (not rear or sign>0):sleeve(cx+sign*5,by+1,cx+sign*9,by+4)
            else:sleeve(cx+sign*5,by+1,cx+sign*(7+int(abs(swing)>3)),by+5+round(reach/3))
    # Keep the familiar portrait and change the eyes under the brim.
    hx=20+(int(walk) if side else twist)
    hy=5+head
    base=frames['player_'+face+'_0'][0]
    im.alpha_composite(base.crop((0,9,24,19)),(hx-12,hy+9))
    if not rear and i in [11,12]:
        for px in ([16] if side else [9,14]):
            x=hx-12+px
            box(x,hy+14,1,2,'ffc080')
            if i==11:box(x-1,hy+15,2,1,ink)
            else:box(x+(0 if side else 1),hy+14,1,2,ink)
    pixels(hat,hx-12,hy+1+int(i==9))
    trim(key,20,37)

for face in ['front','back','east']:
    for i in range(33):legs(face,i,i==32)
    for i in range(13):
        upper(face,i,False)
        upper(face,i,True)

# Small woven trays, a glazed fish basin and a lidded palayok. The rim
# overlaps the goods. Hands are a separate layer so the load can rock.
for item in ['pechay','talong','sitaw','kamatis','sili','kalabasa','flower','shell','mango','fish','meal']:
    start('load_'+item,34,30,17,21)
    oval(17,19,10,5,ink)
    if item=='meal':
        oval(17,18,9,5,'9f3d35');oval(17,17,8,4,'e56937')
        box(6,16,23,3,ink);box(7,16,21,1,'ffae52')
        oval(17,15,8,3,ink);oval(17,15,7,2,'d85234')
        box(12,14,4,1,'ffbc63');box(15,11,5,3,ink);box(16,12,3,1,'ffbb58')
    elif item=='fish':
        oval(17,17,11,4,ink);oval(17,17,10,3,'568d9e')
        # A small banded tilapia peeking over the enamel rim.
        pixels(".......XXX....\nXX...XXrrrXX..\nXrXXXsssrrssX.\nXrsrssrsrsXslX\n.XsrlslslllslX\nXsrXllllllllX.\nXX..XXXXXXXX..",10,10)
        box(8,17,19,4,'2a6776');box(10,19,15,3,'369fa9')
        box(6,16,23,3,ink);box(7,17,21,1,'a9fcf0');box(11,19,3,2,'bcffff')
    else:
        oval(17,17,11,4,ink);oval(17,17,10,3,bark[2])
        # Compact silhouettes clear the eyes and leave the boots visible.
        for x,u in [(9,7),(23,25),(11,12),(20,21)]:
            poly(leaf[0],x,17,u,12,u+3,13,x+3,17)
            line(x+1,16,u+1,13,leaf[4])
        if item=='pechay':
            for x,y in [(13,14),(20,14),(16,12)]:
                oval(x,y,4,3,leaf[0]);oval(x,y-1,3,2,leaf[3])
                box(x-1,y-3,3,1,leaf[5]);line(x,y,17,17,'ecf7a7')
        elif item=='talong':
            for x in [12,18]:
                line(x,15,x+3,11,ink,6);line(x,15,x+3,11,'8c4baf',4)
                box(x,13,2,1,'e7a0fc');box(x+2,10,4,2,leaf[4])
        elif item=='sitaw':
            for x in range(13,24,3):
                line(x,10,x-4,16,leaf[1],3);line(x,10,x-4,16,leaf[5])
        elif item=='sili':
            for x in (11,15,20):
                line(x,16,x+3,11,ink,4);line(x,16,x+3,11,'f74130',2)
                box(x+2,10,3,1,leaf[4]);box(x+1,14,1,1,'ffcd87')
        elif item=='flower':
            for x,y in [(12,14),(20,14),(16,12)]:
                oval(x,y,3,3,leaf[0]);oval(x,y,3,2,'fffbe8')
                box(x-1,y-3,3,6,'fffbe8');box(x-1,y,2,2,bark[5])
        elif item=='shell':
            oval(17,15,6,5,ink);oval(17,15,5,4,'fc9572')
            for x in (14,17,20):line(x,11,17,17,cream)
        elif item=='kalabasa':
            box(16,9,3,5,leaf[0])
            for x in [14,20,17]:
                oval(x,15,3,4,bark[1]);oval(x,15,2,3,'f68728');box(x-1,12,1,2,bark[5])
        else:
            for x in [13,20]:
                oval(x,14,4,4,ink);oval(x,14,3,3,'e54a34' if item=='kamatis' else 'ffa72c')
                box(x-2,12,2,1,cream);box(x-1,10,4,2,leaf[3])
        box(8,17,19,4,bark[2])
        box(10,20,15,3,bark[3])
        for y in range(18,23,2):
            for x in range(10+y%4,24,4):box(x,y,2,1,bark[5] if y<22 else bark[1])
        box(6,16,23,3,ink);box(7,17,21,1,bark[5])
        for x in (9,15,21,25):box(x,17,1,2,bark[3])
    trim('load_'+item,17,21)
start('load_bamboo',42,26,21,17)
for x,y in [(6,13),(9,16),(8,10)]:
    for w,c in [(6,ink),(4,leaf[2]),(2,leaf[4])]:line(x,y,x+25,y-4,c,w)
    line(x+1,y-1,x+24,y-5,leaf[5])
    for j in [6,17]:
        line(x+j,y-1-j//6,x+j+1,y+1-j//6,leaf[0],2)
        box(x+j+1,y-2-j//6,1,3,leaf[6])
    oval(x,y,2,2,bark[1]);oval(x,y,2,1,cream);box(x-1,y,2,1,bark[2])
for x in (14,26):
    line(x,7,x+2,16,ink,4);line(x,7,x+2,16,bark[4],2)
    box(x,8,2,2,cream)
trim('load_bamboo',21,17)
for face in ['front','back','east']:
    start('grip_'+face,30,15,15,8)
    for x in ([8] if face=='east' else [16] if face=='back' else [6,24]):
        oval(x,7,3,2,ink);box(x-2,6,5,3,'d97742');box(x-2,5,4,3,'ffbd71')
        box(x-2,5,3,1,'ffe3a2')
    trim('grip_'+face,15,8)

# The home lane and sari-sari counter. Each pose shares the sole origin.
# Hands, elbows and props use native pixel offsets from there.
cora_head="""
.......XXXXXXX.....
.....XXbaaaabbXX...
...XXabbbaaaabbbX..
..XabbbbaabbbaaaaX.
..XabbaabbbcbbbaaX.
.XaaaabbbcffcaabaaX
.XaaabbcfffffcabaaX
.XaabbcfffffffcaabX
.XabcffbbfffbbfcabX
.XabfffffffffffcabX
.XbcffXXffffXXffcbX
.XcfufffffcffffufcX
..XjfffgfffffgffjX.
...XjcfggbbggfcjX..
....XXcfffffcXX....
......XbcccbX......"""
def face_pixels(shop,x,y,mood):
    # Punch out the brows and eyes for individual expressions below.
    if shop:
        oval(x+8,y+6,4,5,ink);oval(x+8,y+6,3,4,'592f38')
        line(x+7,y+3,x+10,y+6,'974632')
        pixels(cora_head,x-9,y)
        bloom(x+8,y+5,'fc534b');box(x+7,y+4,2,2,'ffda69')
        eye=y+10
    else:
        pixels('\n'.join(lola.strip().splitlines()[:17]),x-12,y)
        # Hair pin, ear studs and a few silver wisps.
        box(x-4,y+4,8,1,'984657');box(x+3,y+3,2,2,'efae4c')
        box(x-7,y+14,2,1,cream);box(x+5,y+14,2,1,cream)
        eye=y+12
    skin='e9995b' if shop else 'ffc080'
    for a in (-4,2):
        u=x+a+(1 if shop else 0)
        box(u-1,eye-1,4,2,skin)
        box(u-1,eye-2,4,1,skin)
        off={'left':-1,'right':1,'study':-1}.get(mood,0)
        box(u+off,eye-3-(mood in ('hello','study') and a<0),2,1,'682f34' if shop else '846175')
        if mood in ('blink','joy','bow') or (mood=='wink' and a>0):
            box(u-1,eye,3,1,ink)
            if mood!='blink':box(u,eye-1,1,1,ink)
        else:
            box(u+off,eye-1,2,2,ink)
            if shop:box(u+off+(2 if a>0 else -1),eye-1,1,1,ink)
        box(u-1,eye+1,3,1,'e56557' if shop else 'ff8c76')
    mid=x-(not shop)
    box(mid-1,eye+3,4,1,skin)
    if mood in ('hello','joy','bow','wink'):
        box(mid-1,eye+2,4,1,'8c3840');box(mid,eye+3,2,1,'b63346')
        if mood=='hello':box(mid,eye+2,2,1,cream)
    elif mood=='study':box(mid,eye+2,1,2,'90373a')
    else:
        box(mid,eye+3,2,1,'90373a');box(mid+2,eye+2,1,1,'90373a')

def neighbour(key,shop,dx,dy,mood,left,right,cup=0):
    name=('cora_' if shop else 'lola_')+key
    start(name,64,46,31,40)
    x,y=31+dx,40+dy
    waist=31+round(dx*.45)
    # Cropped trousers and a checked apron, or a flower-print saya.
    for i in [-5,4]:
        box(29+i,34,5,7,ink);box(30+i,35,3,4,'385067' if shop else 'd97a4d')
        box(29+i,39,4,1,'ab4c39')
    shade,main,sun=('982f3b','e35832','ff9955') if shop else ('903455','de5074','ff967d')
    poly(ink,(23,37),(waist-7,31),(x-7,y-15),(x+6,y-15),(waist+6,31),(39,37))
    poly(main,(24,36),(waist-6,31),(x-6,y-14),(x+5,y-14),(waist+5,31),(37,36))
    if shop:
        for i in [-4,3]:line(x+i,y-15,waist+i,31,'ffe4a1',2)
        poly('133b44',(waist-5,28),(waist+4,28),(37,36),(25,36))
        box(waist-4,28,8,4,'50c5ac');box(26,31,10,5,'228b86')
        for i in [27,31,35]:box(i,32,1,4,'57c5a6')
        box(26,34,10,1,'83d6ad');box(waist-5,30,10,1,'ffda87')
    else:
        line(waist-5,31,25,36,shade,2);line(waist+4,31,36,36,shade,2)
        for i,j in [(28,33),(34,34),(31,36),(25,35)]:
            box(i-1,j-1,3,2,sun);box(i,j-1,1,1,cream)
        box(waist-6,30,12,1,shade)
        for i in [-1,1]:line(x+5*i,y-14,x,y-10,cream,2)
    def arm(side,pose):
        ex,ey,hx,hy=pose
        ex+=31;ey+=40;hx+=31;hy+=40
        sx=x+side*5;sy=y-(14 if shop else 12)
        line(sx,sy,ex,ey,ink,6);line(ex,ey,hx,hy,ink,5)
        oval(ex,ey,2,2,ink);oval(hx,hy,2,2,ink)
        line(sx,sy,ex,ey,shade,4);line(ex,ey,hx,hy,'c7633f',3)
        line(ex,ey-1,hx,hy-1,'ffb45e' if shop else 'ffd288',2)
        oval(sx,sy,3,3,ink);oval(sx,sy,2,2,main)
        box(sx-1,sy-2,3,2,sun);box(sx+side,sy-1,1,1,cream)
    arm(-1,left);arm(1,right)
    if shop:
        box(x-3,y-18,7,5,ink);box(x-2,y-17,5,3,'c06140')
        box(x-4,y-16,9,2,cream);box(x-1,y-16,3,1,'e48147')
        box(x-2,y-14,5,2,'ff8043');box(x,y-14,1,2,'fff3b7')
    face_pixels(shop,x,y-33 if shop else y-32,mood)
    if cup:
        # Bamboo grip and enamel tabo in profile, then turned lip down.
        hx,hy=31+right[2],40+right[3]
        line(hx-3,hy,hx+6,hy,ink,3);line(hx-3,hy-1,hx+5,hy-1,'ffca65')
        bowls=['''..XXXXXXXX..
.XssssssssX.
XrllllllllrX
.XrrrrrrrrX.
.XsrrrqqqqX.
.XsrrrqqqqX.
..XrrqqqqX..
...XXXXXX...''','''..XXX.......
.XrssXXX....
.XsrlllsXX..
XssrrrlllrX.
XrrrqqrrrX..
.XrrrrqqqX..
..XrrqqqX...
...XXXXX....''','''.....XX.....
....XslX....
...XrssX....
..XsrrslX...
.XsrrqrslX..
.XrrqqqrsX..
..XqqqqqX...
...XXXXX....''']
        pixels(bowls[cup-1],hx+1,hy-4)
    for pose in (left,right):
        u,v=31+pose[2],40+pose[3]
        oval(u,v,2,2,ink);box(u-1,v-1,3,3,'e58b50' if shop else 'ffb96b')
        box(u-1,v-1,3,1,'ffce7d' if shop else 'ffe19b')
    trim(name,31,40)

# A bent arm tuple describes elbow and grip. The pot is always on Lola's right.
rest=(-8,-8,-4,-9)
hip=(9,-9,6,-8)
for shop in (False,True):
    for key,dy,mood in [('idle',0,'front'),('in',-1,'front'),('blink',0,'blink'),
                        ('look',0,'left' if shop else 'right'),('smile',0,'joy')]:
        neighbour(key,shop,0,dy,mood,(-9,-8,-9,-6) if shop else rest,
                  hip if shop else (7,-9,2,-9),0 if shop else 1)
    for key,dx,dy,mood,hand in [
        ('greet',0,0,'hello',(10,-12,11,-16)),
        ('wave',-1,-1,'joy',(10,-13,13,-19)),
        ('curl',0,-1,'hello',(10,-13,9,-19)),
        ('thanks',0,0,'joy',(6,-9,1,-12)),
        ('bow',1,2,'bow',(6,-8,1,-10))]:
        neighbour(key,shop,dx,dy,mood,(-7,-7,-3,-9) if shop else rest,hand)
    # The free hand settles differently in each conversation.
    for key,mood,dy in [('listen','front',0),('say','hello',-1),('pause','blink',0)]:
        neighbour(key,shop,0,dy,mood,(-8,-8,-5,-9) if shop else rest,
                  hip if shop else (6,-10,1,-12))
neighbour('wink',True,-1,0,'wink',(-8,-9,-4,-9),(10,-13,12,-17))
neighbour('dear',False,1,1,'joy',(-6,-9,-2,-12),(7,-9,2,-12))
for key,dx,dy,mood,elbow,hand,cup in [
    ('dip',0,1,'blink',(7,-7),(3,-8),1),
    ('lift',1,0,'right',(8,-9),(6,-11),1),
    ('reach',2,-1,'right',(9,-11),(8,-14),1),
    ('high',3,-1,'right',(10,-12),(10,-17),1),
    ('turn',3,-1,'right',(11,-14),(11,-19),2),
    ('tip',3,0,'right',(12,-14),(12,-20),3),
    ('pour',3,1,'right',(12,-13),(12,-20),3),
    ('soft',3,1,'blink',(12,-13),(12,-20),3),
    ('lower',2,0,'joy',(9,-10),(7,-12),1)]:
    neighbour(key,False,dx,dy,mood,(-6,-7,dx-1,-9),elbow+hand,cup)

for key,dx,dy,mood,arm in [
    ('lean',-2,1,'left',(-9,-9,-10,-9)),
    ('extend',-4,2,'left',(-12,-9,-14,-10)),
    ('near',-3,2,'left',(-9,-9,-11,-10)),
    ('far',-6,3,'left',(-14,-9,-17,-10)),
    ('pull',-4,1,'left',(-12,-10,-14,-14)),
    ('lift',-2,0,'left',(-10,-11,-13,-16)),
    ('read',-1,0,'study',(-9,-12,-11,-19)),
    ('raise',0,-1,'left',(-10,-13,-12,-21)),
    ('proud',0,-1,'joy',(-10,-13,-12,-21)),
    ('rub',0,0,'blink',(-10,-13,-9,-18)),
    ('brush',1,-1,'front',(-9,-14,-8,-22)),
    ('ease',1,0,'hello',(-10,-10,-11,-13))]:
    neighbour(key,True,dx,dy,mood,arm,(hip[0]+dx,-8,hip[2]+round(dx*.5),-8))
# A flowering sampaguita in a glazed clay pot. Only the stems give on impact.
for k,lift in enumerate((0,-2,1)):
    name='sampaguita_'+str(k)
    start(name,28,26,14,23)
    poly(ink,(7,16),(21,16),(19,23),(9,23))
    box(9,17,11,5,'a43b36');box(10,18,6,5,'e76533');box(10,19,2,3,'ffac54')
    box(6,14,16,4,ink);box(7,15,14,2,'e95c32');box(8,15,9,1,'ffca61')
    for x,y in [(8,12),(13,9-lift),(18,11-lift),(21,14),(12,14)]:
        line(14,15,x,y,leaf[0],2)
        oval(x,y,4,3,leaf[0]);oval(x,y-1,3,2,leaf[3])
        line(x-2,y,x+1,y-2,leaf[5],2)
    for x,y in [(7,10),(13,6-lift),(19,10-lift),(14,13)]:
        oval(x,y,2,2,'286849');box(x-1,y-2,3,5,'fffad8');box(x-2,y-1,5,3,'fffad8')
        box(x,y,1,1,'f99e28')
    trim(name,14,23)
# Low wooden stool with a woven bilao, packets and two open positions.
start('bilao',28,22,14,20)
for x in (6,18):
    box(x,14,5,7,ink);box(x+1,15,3,5,'925032');box(x+1,15,1,5,'e49b45')
box(5,14,19,4,ink);box(6,15,17,2,'c57837')
oval(14,12,12,4,ink);oval(14,12,11,3,'854536')
for x,y,c in [(5,6,'e24738'),(11,5,'65bf53'),(16,6,'f0732a'),(21,7,'42cabb')]:
    box(x-2,y-1,6,8,ink);box(x-1,y,4,6,c);box(x-1,y+2,4,1,cream)
trim('bilao',14,20)
start('bilao_rim',28,10,14,9)
box(3,1,23,4,ink);box(5,5,19,1,ink);box(4,2,21,2,'d58b3c');box(6,4,17,1,'af572c')
for i in range(5,25,3):line(i,2,i+1,3,'ffda77')
trim('bilao_rim',14,9)
start('sachet',9,11,4,6)
pixels('''.XXXXXXX.
.XjkkkjX.
.XjnnnmX.
.XkllljX.
.XklmljX.
.XkllljX.
.XjjjjjX.
.XnmmmnX.
.XjkkkjX.
.XXXXXXX.''',0,0)
start('pinch',4,4,2,2)
pixels('.XXX\nXhhh\nXffg\n.XXX',0,0)
start('bead',4,5,2,2)
pixels('.XX.\n.XrX\nXslX\nXrsX\n.XX.',0,0)
start('splash',3,3,1,1)
pixels('.s.\nslr\n.r.',0,0)

# Mang Nestor. Preserve the original moustache, silver temples and work clothes.
# Each wrist is the tool's local origin. The face of the mallet is three
# pixels below the centre of the head on the two horizontal contact frames.
def mallet(x,y,dx,dy):
    line(x-2,y+1,x+dx,y+dy,ink,4)
    line(x-2,y+1,x+dx,y+dy,bark[3],2)
    line(x,y-1,x+dx,y+dy-1,bark[6])
    # Flat head across the shaft, with a metal ferrule and dark end grain.
    def slab(c,left,right,top,bottom):
        def corner(u,v):
            return x+dx+round((u*dx-v*dy)/8),y+dy+round((u*dy+v*dx)/8)
        poly(c,corner(left,top),corner(right,top),corner(right,bottom),corner(left,bottom))
    slab(ink,-2,2,-4,3)
    slab(bark[2],-1,1,-3,2)
    slab(bark[4],-1,0,-3,1)
    slab(stone[2],-2,2,-1,0)
    slab(stone[4],-2,-1,-1,0)
    slab(cream,-1,1,-3,-3)

def carpenter(key,dx,dy,mood,right,angle=None,left=(-9,-10,-7,-8)):
    name='nestor_'+key
    start(name,64,50,24,44)
    x,y=24+dx,44+dy
    # Both boots stay on the same two pixels through the weight shift.
    im.alpha_composite(frames['nestor'][0].crop((0,25,26,34)),(11,36))
    for side in (-1,1):
        line(x+side*4,y-16,24+side*5,37,ink,6)
        line(x+side*4,y-16,24+side*5,37,'41699a',4)
    box(x-6,y-17,13,7,'ffb23b')
    box(x-4,y-16,9,6,'375283')
    box(x-3,y-14,6,2,'6ba7b6');box(x-2,y-12,4,1,'273450')
    for u in (-4,3):box(x+u,y-15,2,2,cream)
    box(17,33,15,4,ink);box(18,34,13,2,bark[2])
    box(24,34,3,2,'ffe181');box(25,35,1,1,bark[2])
    box(17,34,5,5,ink);box(18,35,3,3,'a04c34');box(18,35,3,1,'f9a84c')
    def arm(side,bend):
        ex,ey,hx,hy=bend
        ex+=24;ey+=44;hx+=24;hy+=44
        sx,sy=x+side*6,y-15
        line(sx,sy,ex,ey,ink,7);oval(ex,ey,3,3,ink)
        line(ex,ey,hx,hy,ink,5)
        line(sx,sy,ex,ey,'c47733',5);oval(sx,sy,3,3,ink)
        oval(sx,sy,2,2,'fbb13a');box(sx-1,sy-2,3,1,'ffe277')
        line(ex,ey,hx,hy,'c46540',3)
        line(ex,ey-1,hx,hy-1,'ffa359',2)
        box(ex-2,ey-2,5,1,'ffe687')
    arm(-1,left);arm(1,right)
    box(x-4,y-20,9,4,ink);box(x-2,y-18,5,2,'c66b43')
    # Head and a carpenter's red pencil tucked behind the ear.
    hx=x+(mood in ('aim','sight','hit'))
    hy=y-31+(mood=='hit')
    im.alpha_composite(frames['nestor'][0].crop((0,2,26,15)),(hx-13,hy))
    line(hx-8,hy+9,hx-10,hy+3,ink,3)
    line(hx-8,hy+8,hx-10,hy+3,'ee4736')
    box(hx-10,hy+3,1,2,'ffdf86')
    for a in (-4,3):
        u=hx+a
        box(u-1,hy+7,4,3,'ffc080')
        off=1 if mood in ('aim','sight') else 0
        line(u-1,hy+6-(mood in ('hello','aim')),u+1,hy+6,'673637')
        if mood in ('shut','joy','hit') or (mood=='sight' and a<0):
            box(u-1,hy+9,3,1,ink)
            if mood=='joy':box(u,hy+8,1,1,ink)
        else:box(u+off,hy+8,2,2,ink)
    if mood in ('joy','hello'):
        box(hx-3,hy+12,6,2,'8b3e34')
        box(hx-2,hy+12,4,1,cream)
    def fist(hand):
        u,v=24+hand[2],44+hand[3]
        oval(u,v,2,2,ink);box(u-1,v-1,3,3,'e88448')
        box(u-1,v-1,3,1,'ffd287');box(u-2,v,2,1,'ffad5b')
    # The raised forearm crosses the cheek during the brow wipe.
    if left[3]<-15:
        u,v=24+left[0],44+left[1]
        line(u,v,24+left[2],44+left[3],ink,5)
        line(u,v,24+left[2],44+left[3],'f39851',3)
    if key in ('pouch','fetch','carry','reach','pin'):
        mallet(31,41,-1,-7)
    if angle:mallet(24+right[2],44+right[3],*angle)
    fist(left);fist(right)
    if key=='thumb':
        box(34,23,3,4,ink);box(35,24,1,3,'ffd287')
    trim(name,24,44)

# Elbow, grip and shaft. Anticipate with the shoulder, lead down with the
# elbow, keep the wrist extended through contact and recoil in two steps.
for key,dx,dy,mood,elbow,hand,shaft in [
    ('ready',0,0,'front',(8,-10),(10,-12),(5,-6)),
    ('breathe',0,-1,'front',(8,-11),(10,-13),(5,-6)),
    ('blink',0,0,'shut',(8,-10),(10,-12),(5,-6)),
    ('study',1,1,'aim',(9,-10),(11,-12),(6,-5)),
    ('lift',1,0,'aim',(10,-13),(13,-16),(4,-7)),
    ('high',0,-1,'aim',(10,-16),(13,-21),(1,-8)),
    ('back',-1,-1,'aim',(10,-17),(13,-23),(-1,-8)),
    ('swing',1,-1,'aim',(10,-16),(14,-21),(4,-7)),
    ('down',2,0,'aim',(10,-14),(14,-19),(7,-4)),
    ('strike',3,1,'hit',(10,-12),(12,-16),(8,0)),
    ('kick',2,1,'aim',(10,-12),(13,-17),(8,-2)),
    ('follow',2,1,'aim',(10,-13),(13,-18),(7,-4)),
    ('drive',3,2,'hit',(11,-11),(12,-14),(8,0)),
    ('bounce',3,2,'aim',(11,-11),(13,-15),(8,-2)),
    ('inspect',2,2,'sight',(9,-9),(10,-11),(4,-7)),
    ('nod',1,1,'joy',(9,-10),(10,-12),(5,-6))]:
    carpenter(key,dx,dy,mood,elbow+hand,shaft)
# Park the mallet at his belt to fetch another peg with the free hand.
for key,dx,dy,arm in [
    ('lower',0,0,(9,-9,8,-10)),('pouch',0,1,(9,-9,6,-8)),
    ('fetch',1,1,(10,-9,8,-10)),('carry',2,0,(10,-12,12,-15)),
    ('reach',3,1,(12,-12,16,-16)),('pin',4,2,(14,-11,19,-14))]:
    carpenter(key,dx,dy,'aim',arm,(2,-8) if key=='lower' else None)
for key,hand,elbow,mood in [
    ('sleeve',(-10,-14),(-11,-10),'front'),
    ('temple',(-9,-20),(-12,-15),'shut'),
    ('wipe',(-5,-23),(-11,-18),'shut'),
    ('wipe_in',(-1,-22),(-9,-18),'shut')]:
    carpenter(key,1,1,mood,(9,-10,10,-12),(5,-6),elbow+hand)
for key,dx,dy,mood,hand in [
    ('listen',0,0,'front',(9,-10,6,-9)),('say',0,-1,'hello',(9,-10,6,-9)),
    ('rest',0,-1,'front',(9,-11,6,-10)),('glance',0,0,'sight',(9,-10,6,-9)),
    ('pause',0,0,'shut',(9,-10,6,-9)),('greet',0,0,'hello',(9,-12,11,-15)),
    ('wave',-1,-1,'joy',(10,-13,12,-19)),('thumb',0,-1,'joy',(9,-12,11,-17)),
    ('thanks',0,0,'joy',(7,-10,2,-12)),('bow',1,2,'shut',(7,-10,2,-11))]:
    carpenter(key,dx,dy,mood,hand)

# Low timber horse, crossed feet, abaca lashings and a hollow bamboo rail.
start('bench',30,19,15,14)
for u in (6,23):
    for side in (-1,1):
        line(u-side,8,u+side*3,16,ink,5)
        line(u-side,8,u+side*3,15,bark[2] if side<0 else bark[3],3)
        line(u-side-1,8,u+side*3-1,15,bark[4])
box(1,6,28,5,ink);box(2,7,26,3,bark[2]);box(2,7,26,1,bark[4])
for u in (5,22):
    box(u,7,3,3,bark[1]);box(u+1,8,1,1,bark[5])
box(0,3,28,4,ink);box(1,4,26,2,'b5ae3f');box(1,4,26,1,'ffe278')
oval(27,5,2,2,ink);box(26,4,3,2,'ffd07c');box(27,5,1,1,bark[1])
for u in (4,23):
    for i in (0,2):
        line(u+i,3,u-1+i,8,bark[1],2);line(u+i,3,u-1+i,7,'ffc169')
box(10,4,2,2,'718436');box(12,4,1,2,'fff59f')
start('dowel',3,5,1,4)
pixels('XXX\nXhX\nXjX\nXiX\nXbX',0,0)
start('shaving',4,3,1,1)
pixels('..ij\n.hk.\nib..',0,0)

# Ate Lila. Match the existing bun, yellow scarf, cream apron and red shoes.
# Wrists, bowl, ladle cup and burner share her sole as a world-space pivot.
def lila(key,dx,dy,mood,grip=None,cup=None,bowl=None,filled=False,hand=None):
    name='lila_'+key
    start(name,64,48,25,41)
    x,y=25+dx,41+dy
    im.alpha_composite(frames['lila'][0].crop((0,29,24,33)),(13,38))
    # The hem stays at the knees as the upper body leans.
    poly(ink,(x-6,y-17),(x+6,y-17),(34,38),(16,38))
    poly('e79534',(x-5,y-16),(x+5,y-16),(32,37),(18,37))
    poly('fff2c9',(x-4,y-15),(x+4,y-15),(31,36),(19,36))
    box(19,31,13,2,'d64531')
    for i in (20,24,28):
        box(i,34,2,3,'f28d5d');box(i,35,2,1,'cc4837')
    box(19,35,12,1,'e45f44')
    for a in (-4,4):
        line(x+a,y-16,x+a,y-12,'e65e44',2)
    def arm(side,wrist):
        sx,sy=x+side*6,y-14
        u,v=25+wrist[0],41+wrist[1]
        ex,ey=sx+side*3,round((sy+v)/2)+3
        if wrist[1]<-15:ey-=2
        line(sx,sy,ex,ey,ink,6);oval(ex,ey,2,2,ink)
        line(ex,ey,u,v,ink,5)
        line(sx,sy,ex,ey,'de7d34',4)
        line(ex,ey,u,v,'d56f49',3);line(ex,ey-1,u,v-1,'ffb36a',2)
        oval(sx,sy,3,3,ink);oval(sx,sy,2,2,'ffbb35')
        box(sx-1,sy-2,3,1,'ffef8c')
        box(ex-2,ey-2,5,1,'ffde62')
    def fingers(wrist):
        u,v=25+wrist[0],41+wrist[1]
        oval(u,v,2,2,ink);box(u-1,v-1,3,3,'ef9154')
        box(u-1,v-1,3,1,'ffd48a')
    left=(bowl[0]-3,bowl[1]+2) if bowl else (-7,-8)
    right=grip or hand or (7,-8)
    arm(-1,left);arm(1,right)
    hx=x+(mood=='right')-(mood=='left')
    hy=y-32
    im.alpha_composite(frames['lila'][0].crop((0,1,24,17)),(hx-12,hy))
    # Knotted scarf and a little stud just below the ear.
    box(hx-6,hy+4,2,2,'f14d31');box(hx-7,hy+3,2,1,'ffd85f')
    box(hx-7,hy+14,2,1,cream)
    off={'right':1,'left':-1}.get(mood,0)
    for a in (-3,2):
        u=hx+a
        box(u-1,hy+10,4,3,'ffc080')
        box(u+off,hy+9-(mood=='hello'),2,1,'8c413d')
        if mood in ('joy','blink') or (mood=='wink' and a>0):
            box(u-1,hy+12,3,1,ink)
            if mood!='blink':box(u,hy+11,1,1,ink)
        else:box(u+off,hy+11,2,2,ink)
        box(u-1,hy+13,3,1,'ff8566')
    if mood in ('joy','hello','wink'):
        box(hx-2,hy+14,4,1,'8e3335');box(hx-1,hy+15,2,1,'e04541')
        if mood=='hello':box(hx-1,hy+14,2,1,cream)
    if cup:
        # The cup enters the broth below the front rim. Keep the thumb
        # in front of the handle on both the scoop and the inward turn.
        u,v=25+grip[0],41+grip[1]
        cx,cy=25+cup[0],41+cup[1]
        line(u,v,cx,cy,ink,3);line(u,v-1,cx,cy-1,'ffd083')
        oval(cx,cy,3,2,ink);oval(cx,cy-1,2,1,'c2d6bf')
        box(cx-2,cy,5,1,'688a93')
        if len(cup)>2:box(cx-1,cy-1,3,1,'ff991e');box(cx+1,cy-2,1,1,'6baa33')
    fingers(right)
    if bowl:
        u,v=25+bowl[0],41+bowl[1]
        oval(u,v,6,3,ink);box(u-3,v+2,7,3,ink)
        oval(u,v,5,2,'fff6cf');box(u-2,v+2,5,2,'90c9c5')
        box(u-4,v+1,9,1,'30718d');box(u-1,v+2,2,1,cream)
        box(u-4,v-1,9,1,'9f897a')
        if filled:
            box(u-4,v-1,9,2,'ffac28');box(u-1,v-2,3,2,'fff09e')
            box(u-3,v-3,2,3,'35843e');box(u-4,v-3,2,1,'a7d639')
            box(u+2,v-2,2,2,'f14f32')
    fingers(left)
    trim(name,25,41)

for k,m,dy,hand in [
    ('listen','front',0,(7,-8)),('say','hello',-1,(8,-9)),('pause','blink',0,(7,-8)),
    ('greet','hello',0,(11,-14)),('wave','joy',-1,(12,-19)),('wink','wink',0,(10,-17)),
    ('thanks','joy',0,(1,-12)),('bow','blink',2,(2,-10))]:
    lila(k,0,dy,m,hand=hand)
# Stir in an ellipse. The tip leads the wrist on the outside of the turn.
for i,(hx,hy,cx,cy) in enumerate([
    (10,-16,13,-10),(11,-17,14,-11),(12,-18,17,-12),(13,-18,20,-11),
    (14,-17,21,-10),(13,-16,20,-9),(12,-15,17,-9),(11,-15,14,-9)]):
    lila('stir'+str(i),1+(i in (3,4,5)),int(i in (5,6,7)),
         'right',(hx,hy),(cx,cy),(-8,-7))
for k,dx,dy,m,grip,cup,bowl,full in [
    ('dip',2,2,'blink',(12,-14),(17,-8),(-7,-7),0),
    ('scoop',2,1,'right',(12,-16),(16,-11,1),(-7,-7),0),
    ('lift',1,0,'right',(11,-18),(15,-14,1),(-7,-8),0),
    ('turn',1,-1,'right',(10,-18),(10,-13,1),(-6,-8),0),
    ('across',0,0,'left',(8,-17),(5,-14,1),(-6,-8),0),
    ('over',-1,0,'left',(4,-16),(-1,-14,1),(-5,-8),0),
    ('tip',-1,0,'left',(2,-17),(-4,-15,1),(-5,-8),0),
    ('pour',-1,0,'left',(2,-17),(-4,-15,1),(-5,-8),1),
    ('drain',-1,1,'blink',(3,-16),(-3,-14),(-5,-8),1),
    ('back',0,0,'front',(7,-16),(4,-13),(-4,-8),1),
    ('lower',0,0,'front',(10,-15),(14,-11),(-4,-9),1),
    ('present',0,-1,'hello',(10,-16),(15,-10),(-2,-10),1),
    ('smile',0,-1,'joy',(10,-16),(15,-10),(-2,-10),1),
    ('offer',-1,0,'front',(10,-16),(15,-10),(-6,-9),1),
    ('share',-1,1,'joy',(10,-16),(15,-10),(-10,-7),1),
    ('clear',-1,1,'blink',(10,-16),(15,-10),(-10,-7),0),
    ('wait',0,0,'front',(10,-16),(13,-10),(-8,-7),0),
    ('rest',0,-1,'blink',(10,-17),(13,-10),(-8,-7),0)]:
    lila(k,dx,dy,m,grip,cup,bowl,full)

# Charcoal kalan, enamel stockpot and sinigang. Split at the lip so
# the ladle can disappear into the broth while the grip stays visible.
for i in range(4):
    start('kalan_'+str(i),25,21,12,17)
    oval(12,14,7,4,ink);oval(12,14,6,3,'ae4a36')
    box(7,13,3,4,'f78241');box(10,14,6,4,ink)
    box(11,15,4,2,'f04422');box(11+i%3,14,2,3,'ffbf34')
    box(12+i%2,15,1,1,'fffbaa')
    for u in (1,19):
        box(u,5,5,4,ink);box(u+1,6,3,1,'a2c6b8')
    oval(12,7,9,4,ink);oval(12,7,8,3,'b8d8ce')
    oval(12,7,7,2,'904937');box(6,7,13,2,'ffa139');box(9,6,8,2,'ffcf5b')
    for offset,c in [(0,'5a952e'),(2,'eb4430'),(3,'fff1aa')]:
        u,v=[(7,7),(12,6),(16,7),(11,8)][(i+offset)%4]
        box(u,v,3,1,c);box(u+1,v-1,1,1,c)
start('pot_lip',19,8,9,2)
pixels("""
XX...............XX
XslXXX.......XXXlsX
XqssllXXXXXXXllsrqX
.XrssssssssssssrqX.
.XrllsrrrrrrrrrqqX.
..XssrqrrqqqqqqqX..
...XXqqqqqqqqqXX...
.....XXXXXXXXX.....""",0,0)
# Open up the arc of the near rim, leaving the broth and ladle above it.
start('broth',3,2,1,1)
pixels('hkj\n.ij',0,0)
for i in range(4):
    start('aroma_'+str(i),9,11,4,10)
    for j in range(8):
        u=4+round(1.35*math.sin(i*math.pi/2+j*.91))
        box(u,9-j,1+(j<4),1,'fff4d7')
    box(5-i%3,0,1,1,'fff9d5')
# A compact carinderia window for the live recipe panel.
start('kitchen_window',72,46,0,0)
box(0,0,72,46,'643941')
for x in range(0,72,5):
    box(x,0,4,46,'91503d');box(x,0,1,46,'b76a42')
box(13,0,46,35,'3d2d38');box(15,0,42,34,'52938f')
box(16,0,40,33,'98d0c4');box(16,13,40,9,'cce0a8')
for x in [17,20,25,51,55]:
    oval(x,21-(x%6),3,5,'498258');oval(x-1,17-(x%6),2,3,'8ab849')
box(14,22,44,14,'3c6356')
for x in [16,53]:
    box(x,0,2,34,'75413a');box(x,0,1,34,'eba75d')
for x in range(0,72,8):
    c='eb6842' if x%16 else 'ffdb94'
    box(x,0,8,4,'442b35');oval(x+4,3,4,3,ink)
    box(x,0,8,3,c);oval(x+4,2,3,3,c)
    box(x,0,2,3,'fff0bf' if x%16==0 else 'ff9966')
for u in (5,63):
    box(u+2,6,1,9,'38283a');oval(u+2,16,4,4,ink)
    oval(u+2,16,3,3,stone[2]);oval(u+2,16,2,2,stone[0])
box(0,32,72,14,ink);box(0,33,72,9,'d88549')
for y in (33,37,41):
    box(0,y,72,1,'ffce78')
for x in range(0,72,4):
    box(x,42,4,4,'f69569');box(x,42+(x%8)//2,4,2,'fff0bb')

# Jun faces the river. Sole-relative grip and free hand anchors are exported
# with each pose so the bamboo pole, line and tilapia meet the same fingers.
jun_hands={}
def fisherman(name,lean,dip,look,grip,free):
    key='jun_'+name
    jun_hands[name]=[list(grip) if grip else None,list(free)]
    start(key,64,56,28,47)
    x,y=28+lean,47+dip
    # Rolled shorts, bare shins and rubber sandals stay planted through the pull.
    for foot in (-4,4):
        u=28+foot
        line(x+foot,y-10,u,45,ink,6)
        box(u-2,42,4,4,'c36c47');box(u-1,43,3,2,'f2a664')
        box(u-3,45,7,3,ink);box(u-2,45,5,1,'4b7c88')
        box(u+1,44,2,2,ink);box(u+2,45,1,1,'f4ae6c')
    poly(ink,(x-7,y-13),(x+6,y-13),(35,42),(28,42),(27,40),(26,42),(20,42))
    for side in (-1,1):
        u=28+side*4
        line(x+side*3,y-11,u,40,'295078',5)
        box(u-2,40,5,1,'5787a0')
    def arm(side,wrist):
        sx,sy=x+side*5,y-15
        u,v=28+wrist[0],47+wrist[1]
        ex=round((sx+u)/2)+side*2
        ey=round((sy+v)/2)+max(1,5-abs(u-sx)//4)
        for w,c in [(6,ink),(4,'b45e46')]:
            line(sx,sy,ex,ey,c,w);oval(ex,ey,w//2-1,w//2-1,c)
            line(ex,ey,u,v,c,w-1)
        line(ex,ey-1,u,v-1,'ffb46c',2)
        oval(sx,sy,3,3,ink);oval(sx,sy,2,2,'32718e')
        box(sx-2,sy-1,5,1,'a1f4da')
        box(sx-2,sy+1,4,1,'64b1bc')
        oval(u,v,2,2,ink);box(u-1,v-1,3,3,'e88b52')
        box(u-1,v-1,3,1,'ffcb7d')
    arm(1,grip or (8,-10))
    poly(ink,(x-5,y-18),(x+5,y-18),(x+7,y-8),(22,38),(x-7,y-10))
    poly('236183',(x-4,y-17),(x+4,y-17),(x+5,y-10),(23,37),(x-6,y-11))
    box(x-3,y-16,7,6,'4995b1')
    for j in (12,15):
        box(x-4,y-j,9,1,'9adfd8');box(x+2,y-j,3,1,'fff4cc')
    # Tied red kerchief and shadow behind the ear.
    box(x-4,y-18,10,3,'902f35');box(x-1,y-18,6,2,'ff6042')
    box(x+3,y-16,2,2,'ff9b5a');box(x-7,y-18,3,2,'eb5435')
    if look in ('front','joy','hello','wink','bow','pause'):
        shift=0
    elif look=='back':shift=-2
    else:shift=2
    hx=x+shift;hy=y-23+(look in ('down','bow'))-(look=='up')
    oval(hx-1,hy-1,8,7,ink)
    box(hx-6,hy-4,13,9,ink)
    box(hx-5,hy-4,11,8,'bb6341')
    box(hx-3,hy-4,9,7,'ec9358')
    box(hx-3,hy+2,8,3,ink);box(hx-3,hy+2,8,2,'e58654')
    box(hx-2,hy-2,7,4,'ffb974')
    box(hx-6,hy-3,2,4,'64333b');box(hx-8,hy,3,3,ink)
    box(hx-7,hy,2,2,'ea9359')
    eyes=(-2,3) if not shift else (0,5) if shift>0 else (-4,1)
    blink=look in ('blink','bow','pause')
    for a in eyes:
        u=hx+a
        v=hy+(look=='down')-(look=='up')
        box(u-1,v-2,2,1,'814133')
        if blink or look=='joy' or (look=='wink' and a>0):
            box(u-1,v,3,1,ink)
            if not blink:box(u,v-1,1,1,ink)
        else:
            box(u-int(a>=3),v-1,2,2,ink)
        box(u-1,hy+2,2,1,'df6849')
    if look in ('joy','hello','wink'):
        box(hx-1,hy+2,4,1,ink);box(hx,hy+3,2,1,'983536')
        if look=='hello':box(hx,hy+2,2,1,cream)
    if look=='pull':box(hx+1,hy+2,3,1,'84383b')
    # Sea-blue cap with stitched patch, top button and a shaded visor.
    cx=hx-1;cy=hy-7
    oval(cx,cy,8,5,ink);box(cx-8,cy,17,4,ink)
    oval(cx,cy,7,4,'235076')
    oval(cx+2,cy,5,4,'307da0')
    box(cx-6,cy-1,2,3,'4c8ba3')
    box(cx-4,cy-3,6,1,'50acb6')
    box(cx-1,cy-5,3,1,'92e8d0')
    box(cx+shift-1,cy-2,5,3,'63ced1');box(cx+shift,cy-1,3,1,'fff2a7')
    brim=cx+shift*2
    by=cy+2+(look in ('down','bow'))-(look=='up')
    box(brim-7,by-1,16,3,ink)
    box(brim-6,by-1,14,1,'266083');box(brim-3,by-1,10,1,'63b7c8')
    box(brim+6,by,3,1,'25405f')
    arm(-1,free)
    trim(key,28,47)

# Back hand on the rod, near hand on the line. The free arm reaches
# across the stripes to take the fish, then follows it to the basket.
for row in [
 ('ready',0,0,'right',(8,-12),(3,-11)),
 ('watch',1,-1,'right',(8,-13),(4,-12)),
 ('coil',0,1,'down',(7,-11),(3,-10)),
 ('raise',-1,0,'up',(6,-16),(2,-13)),
 ('load',-3,-1,'back',(3,-19),(-1,-15)),
 ('spring',-2,-2,'up',(6,-20),(1,-15)),
 ('snap',2,-1,'right',(12,-17),(6,-14)),
 ('reach',3,2,'right',(15,-12),(8,-10)),
 ('settle',2,1,'right',(12,-12),(6,-10)),
 ('wait',1,0,'right',(10,-12),(5,-11)),
 ('blink',1,0,'blink',(10,-12),(5,-11)),
 ('nibble',2,1,'down',(11,-11),(6,-10)),
 ('dip',3,2,'down',(13,-10),(7,-10)),
 ('hook',0,0,'pull',(9,-14),(4,-12)),
 ('pull',-3,1,'pull',(6,-16),(1,-14)),
 ('heave',-3,-1,'up',(5,-18),(0,-14)),
 ('swing',-1,0,'up',(7,-17),(5,-12)),
 ('open',0,0,'right',(8,-16),(9,-14)),
 ('take',1,1,'down',(9,-16),(12,-18)),
 ('steady',1,0,'right',(9,-16),(11,-19)),
 ('proud',0,-1,'joy',(9,-16),(10,-22)),
 ('winkfish',0,-1,'wink',(9,-16),(10,-22)),
 ('turn',1,0,'down',(10,-15),(11,-19)),
 ('lower',2,1,'down',(10,-14),(13,-16)),
 ('tuck',3,2,'down',(11,-13),(14,-12)),
 ('leave',3,3,'down',(11,-12),(14,-11)),
 ('pat',3,2,'blink',(11,-12),(12,-10)),
 ('rise',1,1,'down',(10,-13),(7,-10)),
 ('rest',0,0,'front',(9,-13),(-7,-9)),
 ('check',0,0,'down',(8,-13),(6,-13)),
 ('tie',0,1,'blink',(8,-12),(5,-11)),
 ('listen',0,0,'front',None,(-7,-9)),
 ('say',0,-1,'hello',None,(-6,-10)),
 ('pause',0,0,'pause',None,(-7,-9)),
 ('greet',0,0,'hello',None,(-10,-15)),
 ('wave',0,-1,'joy',None,(-12,-20)),
 ('wink',0,0,'wink',None,(-7,-24)),
 ('thanks',0,-1,'joy',None,(1,-13)),
 ('bow',1,2,'bow',None,(2,-10))]:
    fisherman(*row)

# A split, woven fish basket. A fish slipping into the mouth is occluded
# by the nearer rim, and the hinged cover closes over it.
start('jun_basket',24,20,12,17)
oval(12,11,9,6,ink);box(3,6,19,7,ink)
oval(12,7,10,4,ink);oval(12,7,9,3,'f4b551');oval(12,7,8,2,'73402e')
box(7,6,11,3,'452939');box(6,7,11,1,'382635')
start('jun_weave',24,20,12,17)
for j,w in enumerate([10,10,9,9,9,8,7,6,5]):
    v=9+j
    box(12-w,v,w*2+1,1,ink)
    if j==8:break
    box(13-w,v,w*2-1,1,['ffce70','b05e36','db8a42','8a4834'][j%4])
    for u in range(12-w+2+j%2,12+w-1,4):
        box(u,v,2,1,'fff09a' if j==0 else 'f4b254' if j%2 else 'ac6132')
for u in (6,17):
    box(u,9,2,7,'754332');box(u,9,1,6,'b48236');box(u,10,2,1,'ffe191')
box(10,9,4,3,ink);box(11,9,2,2,'70cec2')
for i in range(3):
    start('jun_lid_'+str(i),24,24,12,22)
    h=[3,4,6][i];v=[12,10,7][i]
    oval(12,v,9,h,ink);oval(12,v,8,h-1,'995132')
    for j in range(1-h,h-1,2):
        w=7-abs(j)//2
        box(12-w,v+j,2*w,1,'fbb558' if not i else 'cb7b39')
        for u in range(14-w,12+w-1,4):box(u,v+j,1,1,'ffda71')
    box(11,v-h-1,3,2,ink);box(11,v-h-1,2,1,'ffd16a')

# Tilapia facing into the arc. Each pose pivots at the mouth.
for j in range(3):
    start('jun_catch_'+str(j),24,22,3,7)
    tail=[0,3,-2][j]
    poly(ink,(13,10),(20,7+tail),(18,12+tail),(19,16+tail),(12,12))
    poly('4999ad',(13,11),(18,9+tail),(17,13+tail),(18,14+tail))
    line(14,11,17,11+tail,'96edde')
    poly(ink,(6,6),(8,2),(13,5),(15,9))
    line(9,4,13,6,'68b9ce',2)
    oval(9,9,7,5,ink);oval(9,9,6,4,'2e628d')
    oval(8,10,5,3,'65c5c7');box(5,11,6,2,'fff1ba')
    for u in (8,10,12):line(u,6+(u-8)//2,u+1,9+(u-8)//2,'213e69')
    box(8,10,3,1,'fa9253');box(9,11,2,1,'ffcf63')
    oval(5,8,2,2,'fff4c1');box(4,7,2,3,ink);box(5,7,1,1,'fffefa')
    box(2,10,3,1,ink)
start('jun_bob',9,12,4,10)
box(3,1,3,7,ink);box(4,1,1,5,'ff9849');box(4,1,1,2,'fff1a0')
oval(4,7,3,3,ink);oval(4,7,2,2,'ef6c36')
box(2,7,5,1,'fffadb');box(3,6,2,1,'ffea56')
# A flick of the tail beneath the float, just before the take.
for i in range(2):
    start('jun_shoal_'+str(i),19,11,2,5)
    oval(7,5,6,3,'176e82')
    poly('176e82',(9,5),(16,1+i*2),(15,5+i*2),(16,7+i*2))
    box(4,3,6,1,'2093a0');box(2,5,2,1,'135e78')
    box(10,5,3,1,'168692')
start('jun_fingers',5,5,2,2)
oval(2,2,2,2,ink);box(1,1,3,3,'f29556');box(1,1,3,1,'ffca83')


# Mika's field notebook. Local origin at the soles. The page, moving
# fingertip and pencil are drawn on the same plate to avoid pose drift.
def mika(key,gaze='centre',lean=0,bob=0,book='open',height=0,hand=None,turn=0,marks=0,lead=None):
    name='mika_'+key
    start(name,60,52,26,44)
    x,y=26+lean,44+bob
    # Small rubber boots, rolled hems and an indigo apron with blanket stitch.
    for u in (22,29):
        box(u-2,35,6,10,ink);box(u-1,36,4,7,'21464c')
        box(u-1,40,4,2,'358383');box(u-1,40,1,3,'81cda9')
        box(u-2,42,7,3,ink);box(u-1,42,5,1,'368b85')
    poly(ink,(x-6,y-17),(x+6,y-17),(34,38),(30,40),(21,40),(18,38))
    poly('ffad3e',(x-5,y-16),(x+5,y-16),(33,37),(19,37))
    poly('236568',(x-4,y-16),(x+4,y-16),(32,38),(20,38))
    box(22,37,9,1,'64b4a0')
    for u in (23,26,29):box(u,37,1,1,'ffdc79')
    for side in (-1,1):
        xx=x+side*6
        oval(xx,y-14,4,4,ink);oval(xx,y-14,3,3,'ef9137')
        oval(xx,y-15,3,2,'ffcd39');box(xx-1,y-17,3,1,'fff69b')
        box(xx-1,y-14,2,1,'fff17c');box(xx-2,y-12,5,1,'ffe497')
    # Round chestnut waves, side braid with a sea-glass tie and a yellow flower.
    hx=x+(1 if gaze=='plant' else -1 if gaze=='left' else 0)
    hy=y-24+(gaze in ('down','blink','bow'))-(gaze in ('aha','hello'))
    for j in range(3):
        bx=hx-8-(j%2)+(lean if j==2 else 0);by=hy+4+3*j
        oval(bx,by,3,3,ink);oval(bx,by,2,2,'71352f')
        box(bx-1+j%2,by-1,2,1,'c66b3c')
    box(bx-1,by+2,4,2,'58b59b');box(bx-1,by+2,2,1,'b7f7bd')
    oval(hx,hy-1,9,9,ink);oval(hx-1,hy-2,8,7,'713833')
    oval(hx+2,hy-5,6,4,'834032')
    box(hx-7,hy-3,15,8,ink);box(hx-5,hy+4,11,3,ink)
    box(hx-6,hy-3,13,7,'df8154');box(hx-4,hy-3,11,7,'ffbb79')
    box(hx-4,hy+4,9,2,'fba666');box(hx-2,hy+5,6,1,'ffbd79')
    box(hx-8,hy+1,3,3,'ab5242');box(hx-7,hy+1,2,2,'ffaf6e')
    # Swept fringe. The far brow follows the glance toward the trellis.
    poly('532b34',(hx-8,hy+1),(hx-6,hy-5),(hx+5,hy-6),(hx+7,hy-2),(hx+4,hy-3),
         (hx+1,hy-4),(hx-2,hy-2),(hx-5,hy-1),(hx-5,hy+1))
    box(hx-5,hy-6,7,2,'a05231');box(hx-4,hy-7,5,1,'be6435')
    box(hx-5,hy-5,3,1,'e18442');box(hx-1,hy-6,2,1,'f49446')
    box(hx+4,hy-6,2,1,'db8047');box(hx+6,hy-5,1,2,'bf663b')
    for u in (-7,-6):
        box(hx+u,hy-2,1,1,cream)
    fx,fy=hx-8,hy-4
    oval(fx,fy,4,4,ink)
    for u,v in [(-2,-1),(0,-2),(2,0),(1,2),(-2,1)]:
        oval(fx+u,fy+v,1,1,'ffdd52');box(fx+u,fy+v-1,1,1,'fff6c3')
    box(fx-1,fy-1,3,3,'d94b28');box(fx,fy-1,1,1,'ffad39')
    box(hx-8,hy+3,2,2,cream)
    for u in (-3,3):
        shift={'plant':2,'right':1,'left':-1}.get(gaze,0)
        px=hx+u+shift;py=hy+int(gaze in ('left','right','down'))
        box(hx+u-1,hy-2-int(gaze in ('aha','plant','hello')),3,1,'9a4b35')
        if gaze in ('blink','joy','bow') or (gaze=='wink' and u>0):
            box(hx+u-1,hy+1,3,1,ink)
            if gaze in ('joy','wink'):box(hx+u,hy,1,1,ink)
        else:
            box(px-1,py,2,2,ink)
            if gaze in ('plant','aha','hello'):
                box(px-1,py-1,2,1,ink);box(px-1,py-1,1,1,'ffeed4')
        box(hx+u-1,hy+3,3,1,'f7805c')
    if gaze in ('hello','joy','wink'):
        box(hx-1,hy+3,3,2,'913739');box(hx,hy+4,2,1,'ff6241')
        if gaze=='hello':box(hx-1,hy+3,3,1,'ffecd1')
    elif gaze=='aha':box(hx,hy+3,2,2,'99343a')
    else:box(hx,hy+4,2,1,'b04c3c')
    def fingers(u,v):
        oval(u,v,2,2,ink);box(u-1,v-1,3,3,'e3804a');box(u-1,v-1,3,2,'ffbc70')
        box(u-1,v-1,2,1,'ffdb94')
    def arm(side,u,v):
        sx,sy=x+7*side,y-12
        ex,ey=round((sx+u)/2)+side*2,round((sy+v)/2)+3
        for w,c in [(5,ink),(3,'cd6a42')]:
            line(sx,sy,ex,ey,c,w);line(ex,ey,u,v,c,w);oval(ex,ey,w//2,w//2,c)
        line(ex,ey-1,u,v-1,'ffb669',2)
        box(sx-2,sy-1,5,2,'ffbf41');box(sx-1,sy-1,3,1,'fff29a')
    # Spine, cover and ribbon. A pressed sprig faces the notes page.
    cx,cy=26+lean,44-11-height
    closed=book=='closed'
    left=(cx-5,cy+2) if closed else (cx-9,cy+2)
    right=(cx+4,cy+2) if closed else (cx+9,cy+1)
    if hand:right=(26+hand[0],44+hand[1])
    if lead:right=(cx+lead[0]+4,cy+lead[1]-3)
    arm(-1,*left);arm(1,*right)
    if closed:
        box(cx-6,cy-7,12,14,ink);box(cx-5,cy-6,10,12,'aa3541')
        box(cx-4,cy-5,8,10,'ed6643');box(cx-4,cy-6,9,1,cream)
        box(cx-4,cy-4,1,9,'e24c39')
        line(cx-1,cy+3,cx+1,cy-2,'fff3bc')
        box(cx+1,cy-3,2,2,'fff997');box(cx-2,cy-1,2,2,'ffe273')
        box(cx+2,cy+5,2,3,'59c6ac')
    else:
        w={'crack':6,'fan':9,'open':11}[book]
        h=5 if w==11 else 6
        for side in (-1,1):
            edge=cx+w*side
            poly(ink,(cx,cy-h+1),(edge,cy-h-1),(edge,cy+4),(cx,cy+6))
            poly('c84136',(cx,cy-h+2),(edge-side,cy-h),(edge-side,cy+3),(cx,cy+5))
            poly('e3a961',(cx,cy-h+2),(edge-2*side,cy-h),(edge-2*side,cy+2),(cx,cy+4))
            poly('fff5c3',(cx,cy-h+2),(edge-2*side,cy-h),(edge-2*side,cy+1),(cx,cy+3))
        box(cx,cy-h+1,1,h+4,'b77a48');box(cx-2,cy+4,2,3,'31817c')
        if w>=9:
            if turn<5:
                for j in (0,2):box(cx-6,cy-2+j,4,1,'bd8962')
                if not turn:
                    box(cx+2,cy-2,4,1,'b08763');box(cx+2,cy,5,1,'dfab78')
            else:
                line(cx-6,cy+1,cx-3,cy-3,'277261')
                box(cx-4,cy-3,2,2,'559b4a');box(cx-7,cy-2,3,2,'86ba42')
                box(cx-5,cy,3,1,'489759')
                if marks:box(cx+2,cy-2,min(marks,5),1,'76514b')
                if marks>5:box(cx+2,cy,min(marks-5,4),1,'76514b')
        if 1<=turn<=5:
            # A lifted bottom corner, edge-on crest and falling left leaf.
            edge,rise=[(8,2),(5,5),(1,6),(-3,5),(-7,2)][turn-1]
            u=cx+edge
            poly('b57c55',(cx,cy-4),(u,cy-5-rise),(u,cy+2-rise//2),(cx,cy+3))
            poly('fffef1',(cx,cy-3),(u,cy-4-rise),(u,cy+1-rise//2),(cx,cy+2))
            line(u,cy-4-rise,u,cy+1-rise//2,'efc375')
            if turn==3:box(cx,cy-9,1,11,cream)
            if turn in (4,5):
                # Show the pressed sprig on the back of the moving page.
                line(cx-1,cy-2,u+1,cy-4,'277261')
                box(u+1,cy-4,2,2,'86ba42')
    # As the page travels, the wrist passes in front of the near edge.
    if lead or turn in (1,2,3,4,5) or key in ('smooth','track','tuck','hook'):
        u,v=right
        elbow=cx+(12 if lead else 10)
        for width,col in [(5,ink),(3,'db7844')]:
            line(elbow,cy+2,u,v,col,width)
        line(elbow,cy+1,u,v-1,'ffba6a')
    if lead:
        px,py=cx+lead[0],cy+lead[1]
        line(px+1,py-1,px+9,py-9,ink,3)
        line(px+1,py-1,px+8,py-8,'ffbd37',2)
        line(px+2,py-2,px+7,py-7,'fff78b')
        box(px+7,py-9,3,3,'ad3944');box(px+8,py-9,2,1,'ff9782')
        box(px,py,1,1,ink)
    fingers(*left);fingers(*right)
    trim(name,26,44)

for k,m,h,hand in [
 ('listen','centre',0,(7,-10)),('say','hello',1,(7,-11)),('pause','blink',0,(7,-10)),
 ('greet','hello',1,(10,-15)),('wave','joy',1,(12,-19)),('wink','wink',1,(9,-16)),
 ('thanks','joy',1,(2,-11)),('bow','bow',0,(1,-10))]:
    mika(k,m,bob=2 if k=='bow' else 0,book='closed',height=h,hand=hand)

mika('hold','centre',book='closed')
mika('hug','joy',book='closed',height=1)
mika('peek','down',book='closed',height=1)
mika('crack','down',book='crack',height=1)
mika('fan','left',book='fan',height=1)
mika('left','left',height=1)
mika('right','right',height=1)
mika('track','right',hand=(6,-12),height=1)
mika('blink','blink',height=1)
mika('hook','right',hand=(9,-14),height=1)
for j,(u,v) in enumerate([(9,-16),(6,-17),(2,-18),(-2,-17),(-6,-15)],1):
    mika('turn'+str(j),'right' if j<3 else 'left',height=1,turn=j,hand=(u,v))
mika('smooth','left',hand=(-5,-12),height=1,turn=6)
mika('study','down',turn=6,height=1)
mika('compare','plant',1,turn=6)
mika('reach','plant',1,turn=6,hand=(12,-15))
mika('touch','plant',2,1,turn=6,hand=(14,-18))
mika('idea','aha',1,-1,turn=6,hand=(11,-16))
mika('find','right',turn=6,hand=(10,-13))
mika('grip','right',turn=6,lead=(8,-1))
mika('return','down',turn=6,marks=9,lead=(8,-1))
mika('raise','plant',turn=6,lead=(6,-5))
mika('aim','down',turn=6,lead=(2,-4))
for i in range(1,10):
    mika('ink'+str(i),'right',bob=int(i>5),turn=6,marks=i,lead=(i+1 if i<6 else i-4,-2 if i<6 else 0))
mika('next','blink',turn=6,marks=5,lead=(3,-4))
mika('lift','down',turn=6,marks=9,lead=(7,-4))
mika('admire','joy',turn=6,marks=9,height=1,hand=(9,-12))
mika('done','left',turn=6,marks=9,height=1)
mika('tuck','down',turn=6,marks=9,hand=(3,-12))
mika('fold','blink',book='fan',turn=6,marks=9)
mika('shut','down',book='crack',turn=6,marks=9)

# Potted sitaw climbing a split bamboo support. The nearest leaflet
# shifts under Mika's fingers, then rebounds.
for i in range(3):
    start('sitaw_pot_'+str(i),36,40,17,36)
    for base,top in [(14,17),(23,18)]:
        line(base,26,top,5,ink,3);line(base,26,top,5,'ffbf56')
    box(15,9,6,2,'9e4e2b');box(15,9,6,1,'ffe391')
    poly(ink,(8,26),(27,26),(24,36),(11,36))
    poly('ac3f36',(10,27),(25,27),(23,35),(12,35))
    box(13,30,8,5,'dc6341');box(13,30,2,4,'ff9e54')
    box(7,24,21,6,ink);box(8,25,19,4,'de6542');box(9,27,16,1,'ffce79')
    oval(17,24,10,3,ink);oval(17,24,9,2,'f2864a');oval(17,24,8,1,'683433')
    line(15,24,19,10,'1b4e38',3)
    for u,v,side in [(19,9,-1),(17,19,1),(17,13,1),(15,22,-1),(18,16,-1)]:
        push=[0,2,-1][i] if v==16 else 0
        end=u+side*11
        poly('174032',(u,v),(u+side*4,v-5),(end,v-4+push),(end-side*3,v+3+push),(u+side*4,v+3))
        poly('3e913e',(u+side,v),(u+side*5,v-4),(end-side,v-3+push),(end-side*4,v+2+push))
        line(u+side*2,v,u+side*9,v-2+push,'bce257')
        box(u+side*5-1,v-4,3,1,'ddf07a')
    for u,v in [(20,14),(23,12)]:
        line(u,v,u+3,v+9,'214c40',3);line(u+3,v+9,u+5,v+7,'214c40',2)
        line(u,v,u+3,v+8,'b2da5a');box(u+3,v+7,1,2,'eff28a')
    box(15,11,4,3,'7e477f');box(16,10,2,3,'ffe1e6');box(14,11,2,2,'f2a2c9')


# A garden vignette and a clipped specimen sheet. The notebook view uses
# the same poses, trellis and mature plant sprites as the world.
start('field_page',144,50,0,0)
box(0,0,144,50,'8bd8d2')
for u,v in [(18,12),(67,7),(118,9)]:
    for j in range(3):oval(u+5*j,v-j%2*2,6,2,'fff1bc')
poly('549b8b',(15,33),(28,9),(51,21),(70,12),(82,18),(105,5),(123,19),(139,10),(144,26),(144,38))
poly('6bae7d',(0,24),(33,16),(50,25),(78,16),(93,22),(105,13),(128,22),(144,17),(144,50),(0,50))
for x,h in [(3,10),(11,7),(47,11),(55,6),(69,10),(112,6),(133,8),(141,15)]:
    for u in range(0,h,3):
        oval(x,30-u,4,6,'286551');box(x-1,27-u,1,3,'5caa54')
    oval(x-1,27-h,2,3,'78be56')
box(0,27,144,23,'5d9b41');box(0,31,144,19,'a6c94b')
for u in (0,19,38,57,76,95,114,133):
    box(u,29,3,9,'6f4a36');box(u,28,2,8,'e69a42')
    box(u,28,3,1,'ffe48e')
box(0,32,144,3,'905132');box(0,32,144,1,'ffce78')
for u in (5,36,50,67,131,140):
    oval(u,38,8,5,'387445');oval(u-1,37,7,3,'74b746')
    bloom(u,35,'ff8060');bloom(u+4,38,'ffde59')
box(0,42,144,8,'d7a158');box(0,42,144,2,'ffda74')
for u in range(0,144,13):box(u,44+(u%4),7,1,'f7c477')
oval(88,44,12,2,'806031');oval(112,44,11,2,'806031')
# Leaf specimen with washi corners, red twine tab and a double rule.
box(7,6,51,43,'754435');box(5,4,51,43,ink);box(6,5,49,41,'c55635')
box(8,2,46,42,'ad713b');box(9,2,44,41,'fff1bf')
box(11,4,40,37,'e8c882');box(12,5,38,35,'fff5cc')
box(14,37,31,1,'e8bc71');box(26,39,8,1,'d6a365')
for u,v in [(8,8),(47,43)]:
    line(u,v,u+7,v-7,'dba64e',4);line(u,v,u+7,v-7,'ffc964',2)
box(40,1,6,9,'c44334');box(41,1,3,7,'f66b43')
box(42,9,2,1,'fff5cc')


# Barangay hall. Teal vent blocks, sliding capiz windows, terracotta seams
# and a deep portico. The door and both corners keep their old footprint.
def barangay_hall():
    start('hall',156,118,78,80)
    # Flag in the forecourt, with a small sun in the white triangle.
    box(4,22,3,86,ink);box(5,23,1,84,'d9bd86');oval(5,20,2,2,ink);oval(5,20,1,1,'ffcd51')
    for j in range(24):
        y=24+round(1.5*math.sin(j*.27))
        box(7+j,y,1,13,ink);box(7+j,y+1,1,6,'30599d' if j<13 else '467bb4')
        box(7+j,y+7,1,5,'bc3147' if j<13 else 'e64841')
    poly('fff3ce',(7,25),(16,32),(7,35));box(9,29,3,3,'ffc433')
    box(14,43,128,66,ink);box(16,45,124,59,'bc7749')
    for a in (17,104):
        box(a,55,35,43,'e9b66b');box(a,68,35,30,'ffdf94')
        # Windows have deep green shadow, reflected sky and shutters.
        box(a+2,65,31,31,ink);box(a+3,66,29,26,'85452f')
        for j in range(6):
            for k in range(5):
                u=a+5+4*j;v=67+5*k
                box(u,v,3,4,['23505a','2d7070','479288','71b3a0','366e68'][k])
                if (j*7+k*2)%5<2:box(u,v,2,2,'bbdda0' if k>1 else '56958b')
        box(a+16,66,3,27,'683036');box(a+17,66,1,26,'dc8554')
        box(a+3,77,30,2,'784437');box(a+3,77,30,1,'ad6436')
        box(a,92,35,3,'704138');box(a,92,35,1,'fff0a6')
        for u in range(a+3,a+33,5):
            box(u,56,4,7,'97542e');box(u,57,3,5,'23514b');box(u,61,3,1,'63956f')
    for j,c in enumerate(['bc855f','915849','6e4442']):
        box(15,98+j*3,126,3,c)
        for u in range(19+j%2*6,140,14):box(u,98+j*3,1,3,'63434a')
    # Two leaves of the entrance, transom and carved timber tracery.
    box(53,56,50,49,'5a3035');box(58,68,40,35,'8a4734')
    box(61,69,34,36,ink);box(64,72,28,30,'20303a')
    for u in (63,83):
        box(u,71,10,31,'683335');box(u+1,71,8,30,'ba6636')
        box(u+2,72,6,12,teal[0]);box(u+2,74,6,9,teal[2])
        box(u+4,72,1,11,'8b5332');box(u+1,77,8,1,'804733')
        box(u+2,89,6,11,'8e4334');box(u+3,90,4,9,'a55430')
        box(u+4,85,2,3,'ffdf7d')
    for j in range(3):
        box(60-4*j,102+4*j,36+8*j,5,ink)
        box(61-4*j,102+4*j,34+8*j,3,'b67651')
        box(61-4*j,102+4*j,34+8*j,1,'ffdaad')
    for a in (14,48,100,134):
        box(a,44,8,63,ink);box(a+1,45,6,60,'a26040')
        box(a+1,60,5,39,'e5ab60');box(a+2,60,2,38,'fff1af')
        for v in (53,57,97,102):
            box(a-1,v,10,4,ink);box(a,v,8,2,'338579');box(a,v,8,1,'92d094')
    # Rows of folded metal roofing catch the low sun.
    poly(ink,(7,48),(31,18),(125,18),(149,48),(149,54),(7,54))
    poly('a33e37',(9,47),(32,20),(124,20),(147,47))
    for j in range(-9,9):
        a,b=78+j*5,78+j*7
        c=['d85a36','dd673b','df6a3b','cb5239'][(j*7)%4]
        poly(c,(a,21),(a+4,21),(b+6,46),(b,46))
        line(a,21,b,46,'ff9c53');line(a+4,21,b+6,46,'963836')
    for v in [28,38]:
        box(53-v,v,51+2*v,1,'b64533');box(54-v,v+1,49+2*v,1,'fa8341')
    box(30,17,96,5,ink);box(31,18,94,3,'b84a38');box(31,18,94,1,'ffb757')
    box(8,48,140,5,'4a2836');box(8,48,140,2,'ff9a45');box(9,49,138,1,'bc5937')
    for a in range(11,147,6):box(a,51,3,3,'884336')
    # High central gable with a ventilated star bay.
    poly(ink,(31,51),(78,3),(125,51))
    poly('d0834a',(37,49),(78,10),(119,49))
    poly(teal[0],(41,48),(78,14),(115,48))
    for j in range(9):
        box(75-j*4,18+j*4,7+j*8,2,teal[2]);box(75-j*4,18+j*4,7+j*8,1,teal[3])
    for side in (-1,1):
        for off,c in [(0,ink),(2,'ffac51'),(4,'cf5036'),(6,ink),(8,'ffdf8b')]:
            line(78,4+off,78+side*(47-off),51,c,2)
    oval(78,34,12,12,teal[0]);oval(78,34,10,10,'be7133');oval(78,34,9,9,'f7c558')
    oval(78,34,7,7,teal[1]);oval(78,34,5,5,teal[0])
    for i in range(8):
        a=i*math.pi/4;line(78,34,78+round(6*math.cos(a)),34+round(6*math.sin(a)),'ffbf40')
    oval(78,34,3,3,'fff3a1')
    box(35,51,86,17,ink);box(36,52,84,14,'c67c39')
    box(37,52,82,13,'ffdf88');box(38,53,80,11,'165253')
    glyphs=dict(font,B=[30,17,17,30,17,17,30],N=[17,25,25,21,19,19,17],
        G=[14,17,16,23,17,17,14],Y=[17,17,10,4,4,4,4],H=[17,17,17,31,17,17,17],
        L=[16,16,16,16,16,16,31])
    x=40
    for ch in 'BARANGAY HALL':
        if ch==' ':x+=5;continue
        for j,row in enumerate(glyphs[ch]):
            for i in range(5):
                if (row>>i)&1:box(x+4-i,55+j,1,1,'fff3b0')
        x+=6
    for a in (23,130):
        box(a-7,97,15,11,ink);box(a-6,99,13,8,'b34c37');box(a-4,99,4,8,'e9773c')
        box(a-8,96,17,4,ink);box(a-7,97,15,2,'ffb24e')
        for i in range(-2,3):
            x=a+4*i;v=83+(i*i*3)%7
            poly(leaf[1],(a,96),(x-3,v),(x+2,v+3),(a+3,96))
            line(a,95,x-2,v+1,leaf[3],2);line(a,95,x,v+2,leaf[4])
        for dx,dy in [(-4,90),(4,87),(6,94)]:bloom(a+dx,dy)
barangay_hall()

# Split bamboo, coloured paper, a sunburst and twin fringed tails.
def parol(stage,wind=0):
    start('parol_'+str(stage)+'_'+str(wind),34,38,16,15)
    x,y=16,15
    tips=[(16,3),(28,11),(23,25),(9,25),(4,11)]
    valley=[(19,11),(21,17),(16,21),(11,17),(13,11)]
    if stage>=3:
        for side in (-1,1):
            u=x+side*6
            line(u,23,u+wind,29,ink,3)
            box(u-1,26,3,2,'ffbf32')
            for j in (-1,0,1):
                v=u+wind+j*2
                line(u+wind,28,v+wind,33-abs(j),ink,2)
                line(u+wind,28,v+wind,32-abs(j),'ff4752' if j else 'ffba40')
    for i,(u,v) in enumerate(tips):
        if not stage and i==4:continue
        p=valley[i-1];q=valley[i]
        for end in [p,q]:
            line(u,v,*end,ink,3);line(u,v,*end,'ffb948')
        if stage>=2:
            poly('a31f42',(u,v),p,(x,y),q)
            poly('f54739',(u,v),p,(x,y))
            line(u,v,x,y,'ff9638')
            line(u,v,*p,'fff495')
            line(*q,x,y,'ffda57')
        else:
            line(*p,*q,'6a3631',2);line(*p,*q,'ffc458')
            line(*p,x,y,'eeb04d')
    if stage>=2:
        for u,v in valley:
            line(x,y,u,v,ink,3);line(x,y,u,v,'68ecd8' if stage==4 else '31c2af',2)
        oval(x,y,4,4,ink);oval(x,y,3,3,'ff8a27');oval(x,y,2,2,'fff684')
        if stage==4:
            for u,v in tips:line((x+u)//2,(y+v)//2,x,y,'fff67a',2)
            oval(x,y,2,2,'ffffe4')
    for u,v in tips[:4 if not stage else 5]:
        box(u-1,v-1,3,3,'ae442c');box(u-1,v-1,2,2,'fff28d')
for stage in range(5):
    for wind in ([-1,0,1] if stage>=3 else [0]):parol(stage,wind)

start('parol_stand',43,26,21,23)
for j in (7,31):
    box(j,9,5,16,ink);box(j+1,9,3,14,'9a4529');box(j+1,11,1,12,'f6a940')
    box(j,18,5,2,'73302d');box(j,18,4,1,'ffde84')
box(2,6,39,10,ink)
for i in range(4):
    box(4-i,5+i*2,34+i*2,2,'9b4f30');box(4-i,5+i*2,34+i*2,1,'f8bb5c')
box(2,13,39,2,'62302c');box(3,13,37,1,'e99841')
for j in (5,10,32,36):
    box(j,11,2,4,'843629');box(j,11,1,3,cream)
for i in (0,1):
    line(15+2*i,10,36+2*i,6,bark[1],3);line(15+2*i,9,36+2*i,5,bark[5])
box(32,2,8,9,ink);box(33,3,6,7,'d43b3a');box(33,3,3,6,'ff6456')
for j in (2,9):box(32,j,7,1,'ffe478')

# Tomas. The hand holding the left point and the rising parol share
# the same foot-relative coordinates, including on the return stroke.
parol_grips={}
def captain(key,mood='look',tilt=0,bob=0,hand=(10,-10),near=(-9,-10),lift=None,tie=False):
    name='tomas_'+key
    start(name,58,52,21,46)
    x,y=21+tilt,46+bob
    for a in (14,22):
        box(a,34,8,12,ink);box(a+1,35,6,8,'224050')
        box(a+2,36,3,6,'375b66');box(a+1,42,6,1,'60878a')
        box(a,44,9,3,ink);box(a+2,44,6,1,'965339');box(a+4,44,3,1,'ce8c4f')
    # Embroidered placket, turned collar and rolled sleeves.
    poly(ink,(x-8,y-20),(x+7,y-20),(29,38),(12,38))
    poly('ce8659',(x-7,y-19),(x+6,y-19),(28,36),(13,36))
    poly('f7ca7b',(x-5,y-18),(x+5,y-18),(27,35),(15,35))
    box(x-5,y-17,11,6,'ffeeaf')
    for a in (-2,4):
        box(x+a,y-17,1,8,'dd9255')
        for v in (y-15,y-12):box(x+a-1,v,3,1,'d67c43')
    for v in (y-16,y-13,y-10):box(x+1,v,1,1,'8b4b34')
    poly('ffffdb',(x-5,y-19),(x+5,y-19),(x+1,y-15))
    # Silvered waves and temples, dark brows, high cheeks and moustache.
    hx=x+(2 if tilt else 0)
    hy=y-26
    oval(hx,hy,10,10,ink);box(hx-9,hy-4,19,12,ink);box(hx-6,hy+6,13,4,ink)
    box(hx-8,hy-5,17,11,'b66240');box(hx-6,hy+3,13,6,'c77447')
    box(hx-6,hy-4,15,9,'ea9650');box(hx-5,hy,13,7,'fda860')
    box(hx-10,hy+1,4,5,ink);box(hx-9,hy+1,3,4,'dd7946');box(hx-9,hy+1,2,2,'ffb661')
    poly(ink,(hx-10,hy-3),(hx-9,hy-9),(hx,hy-12),(hx+8,hy-10),
         (hx+11,hy-6),(hx+7,hy-3),(hx-3,hy-4),(hx-7,hy+1))
    poly('52404a',(hx-9,hy-3),(hx-8,hy-8),(hx+1,hy-11),(hx+8,hy-8),
         (hx+6,hy-6),(hx-4,hy-5))
    for j,c in enumerate(['827078','b0a197','ffe3aa']):
        box(hx-10+j,hy-5+j,3,5-j,c);box(hx-7+j*2,hy-8-j,5,1,c)
    box(hx-6,hy-7,6,1,'a08c80');box(hx+1,hy-9,4,1,'73616a')
    front=mood in ('greet','hello','say','wink','thanks','bow')
    mid=hx+(0 if front else 2)
    for side in (-1,1):
        u=mid+4*side
        v=hy+(2 if mood in ('down','bow') else 0 if mood in ('up','proud','hello') else 1)
        box(u-1,v-3,3,1,ink)
        if mood in ('blink','bow') or mood=='wink' and side>0:box(u-1,v+1,3,1,ink)
        elif mood in ('proud','thanks'):
            box(u-1,v,3,1,ink);box(u-2,v+1,1,1,ink)
        else:
            box(u-int(front),v-1,2,3,ink)
            if mood=='up':box(u,v-1,1,1,'fff6bb')
        box(u-1,v+2,3,1,'e3774b')
    box(mid-1,hy+2,3,2,'ffbf71')
    for a in (-3,1):
        box(mid+a,hy+4,3,2,ink);box(mid+a,hy+4,2,1,'715055')
    box(mid-4,hy+5,1,2,ink);box(mid+4,hy+5,1,2,ink)
    if mood in ('proud','hello','say','wink','thanks'):
        box(mid-2,hy+6,5,2,'872f35');box(mid-1,hy+6,3,1,'fffdb5')
    else:box(mid-1,hy+6,3,1,'9d4933')
    if lift:
        lift=(lift[0]+4,lift[1])
        hand=(lift[0]-12,lift[1]-4);near=(lift[0]-9,lift[1]+8)
        parol_grips[key]=lift
    elif key in ("guide","loop","knot","pull","taut","press","grip","release"):
        hand=(hand[0]+4,hand[1])
        if near[0]>5:near=(near[0]+3,near[1])
    def arm(side,p):
        sx,sy=x+7*side,y-16
        u,v=21+p[0],46+p[1]
        ex,ey=round((sx+u)/2)+side*2,round((sy+v)/2)+3
        if side<0 and p[0]>0:
            ex,ey=x-3,y-10
        for w,c in [(6,ink),(4,'b6603e')]:
            line(sx,sy,ex,ey,c,w);line(ex,ey,u,v,c,w);oval(ex,ey,w//2,w//2,c)
        line(ex,ey-1,u,v-1,'ffad5e',2)
        line(sx,sy,ex,ey,ink,7);line(sx,sy,ex,ey,'e7a65c',5)
        line(sx-1,sy,ex-1,ey,'ffe7a0',3)
        oval(u,v,3,3,ink);box(u-2,v-2,5,5,'c77042')
        box(u-2,v-2,5,3,'ffa95f');box(u-1,v-2,3,1,'ffda84')
        box(u+1,v,2,1,'d67840')
    arm(1,hand)
    if tie:
        line(35,22,21+near[0],46+near[1],ink,3)
        line(35,22,21+near[0],46+near[1],'ff4c3d')
    arm(-1,near)
    trim(name,21,46)

for k,m,b,h in [('listen','greet',0,(10,-10)),('greet','hello',-1,(12,-16)),
                ('wave','hello',0,(13,-24)),('wink','wink',0,(12,-17)),
                ('say','say',0,(11,-14)),('pause','blink',1,(10,-10)),
                ('thanks','thanks',-1,(7,-14)),('bow','bow',2,(6,-12))]:
    captain(k,m,bob=b,hand=h,near=(-4,-14) if k in ('thanks','bow') else (-10,-10))
captain('idle')
captain('blink','blink',bob=1)
captain('lean','down',1,1,(13,-14),(-6,-11))
captain('thread','down',2,2,(14,-16),(2,-10))
captain('guide','look',2,1,(12,-20),(7,-14))
captain('loop','look',2,0,(11,-24),(9,-18))
captain('knot','down',2,1,(10,-24),(10,-21),tie=True)
captain('pull','look',1,0,(10,-24),(5,-16),tie=True)
captain('taut','blink',0,0,(10,-24),(-3,-14),tie=True)
captain('press','look',1,1,(10,-24),(9,-20))
captain('grip','down',2,1,(10,-24),(12,-14))
for k,m,a,b,u,v in [
    ('brace','blink',2,2,22,-20),('raise','look',2,1,22,-22),('rise','up',1,0,22,-25),
    ('high','up',0,-1,21,-29),('light','up',0,-1,22,-31),('show','proud',0,0,22,-30),
    ('tilt','look',0,0,23,-28),('lower','down',1,1,23,-24),('rest','blink',2,2,22,-20)]:
    captain(k,m,a,b,lift=(u,v))
captain('release','down',2,1,(11,-20),(4,-12))
captain('admire','proud',0,0,(11,-15),(-6,-10))
captain('nod','blink',0,2,(10,-12),(-7,-11))

# An open-air workbench under the porch, with a view toward the paddies.
start('parol_porch',144,58,0,0)
box(0,0,144,58,'92d8ca')
for x,y in [(21,12),(120,8),(72,16)]:
    box(x-15,y,29,2,'fff5be');box(x-9,y-3,16,4,'fff5be');box(x-5,y-5,8,3,'fff5be')
for i in range(144):
    y=round(21+3*math.sin(i*.08)+3*math.sin(i*.2))
    box(i,y,1,16,'58978a');box(i,round(26+2*math.sin(i*.16)),1,13,'317561')
for i,c in enumerate(['92c456','efcf56','9dba40','407d43','9cb443','ffc555']):
    box(0,31+i,144,1,c)
for x in range(1,144,7):box(x,38,3,8,'773b32');box(x,38,1,8,'e9a451')
box(0,36,144,3,ink);box(0,36,144,1,'ffe88d');box(0,37,144,1,'d67a3a')
box(0,43,144,15,'b96741')
for j in (43,47,52,57):
    box(0,j,144,1,'783736');box(0,j+1,144,1,'ed9956')
for x in [4,130]:
    box(x,0,10,49,ink);box(x+1,0,8,48,'813835');box(x+2,0,4,47,'cf6a37')
    for y in (1,39,44):box(x-1,y,12,3,teal[1]);box(x-1,y,12,1,'5db893')
for j in range(14):
    x=2+j*10;y=round(4*math.sin(j*.59))
    line(x,y,x+10,round(4*math.sin((j+1)*.59)),ink)
    poly(['e94745','ffb63b','fff8c9','36ab94'][j%4],(x,y),(x+8,y+1),(x+4,y+8))
for x in [23,120]:
    box(x-6,43,13,10,ink);box(x-5,44,11,8,'974239');box(x-4,44,6,7,'ed7433')
    for k in range(-2,3):
        u=x+6*k;v=26+2*k*k
        poly(leaf[0],(x-3,45),(u-2,v-2),(u+3,v+1),(x+3,45))
        line(x,43,u,v,leaf[3],3);line(x,43,u,v,leaf[4])
    for k in (-1,0,1):bloom(x+6*k,33+5*abs(k))
    box(x-7,43,15,3,ink);box(x-6,43,13,1,'ffb454')
oval(68,52,35,3,'813e35')

# Bea's paper-tube telescope. Each tube runs from the eyepiece to the
# objective. Both hands follow that same axis, even during the extension.
def student(pose,look='front',lean=0,bob=0,scope=None,hand=None,near=None,swing=0):
    k='bea_'+pose
    start(k,66,54,25,45)
    x,y=25+lean,45+bob
    skin='ffb674'
    navy='24213b'
    hair='39304c'
    # Loafers, knee socks and pressed pleats.
    for u in (22,29):
        box(u-2,36,5,8,ink);box(u-1,37,3,6,'c6674d')
        box(u-1,39,3,4,'afa6c6');box(u-1,40,3,2,'fff1ce')
        box(u-2,43,6,3,navy);box(u-1,43,3,1,'824147')
    poly(navy,(x-5,y-15),(x+5,y-15),(33,38),(29,39),(19,39),(18,38))
    poly('38487c',(x-4,y-13),(x+4,y-13),(32,37),(20,37))
    for a,b in [(-2,22),(1,26),(4,30)]:
        line(x+a,y-11,b,37,'5276ae',2);box(b-1,37,2,1,'82afd5')
    for u in (x-6,x+6):
        oval(u,y-15,3,4,navy);oval(u,y-15,2,3,'e0d5db')
        box(u-2,y-16,4,2,'fff9dd');box(u-2,y-13,5,1,'385688')
    box(x-5,y-18,11,8,navy);box(x-4,y-18,9,7,'fff5d9')
    box(x-4,y-13,8,2,'d9c8cf')
    line(x-4,y-18,x+1,y-14,'345182',2);line(x+5,y-18,x+1,y-14,'466ba2',2)
    line(x+1,y-15,x+3,y-11,'b32f4a',2);box(x,y-15,3,2,'ff5b45')
    line(x+5,y-18,x-6,y-10,'76333a',2);line(x+5,y-19,x-6,y-11,'d17c36')
    box(x-10,y-12,9,7,ink);box(x-9,y-11,7,5,'b45428');box(x-9,y-11,7,2,'f19932')
    box(x-8,y-11,3,1,'ffdc6e');box(x-6,y-9,2,2,'ffe478')
    # High ponytail. Its tip follows a beat behind her weight shift.
    side=look in ('right','up','sight','startled','peek')
    down=look in ('bag','bow')
    hx=x+int(side);hy=y-24+down-(look in ('up','startled'))
    tail=hx-12+swing
    oval(hx-9,hy-4,5,5,navy);oval(tail,hy+1,4,6,navy)
    poly(navy,(tail-4,hy),(tail-5,hy+6),(tail-7,hy+7),(tail-2,hy+8),(tail+2,hy+5))
    oval(tail,hy,3,5,hair);oval(hx-10,hy-4,3,3,hair)
    box(tail-2,hy-2,3,2,'625073');box(tail-2,hy-2,1,1,'a07886')
    line(tail-1,hy+4,tail-4,hy+6,'58405d')
    oval(hx,hy-1,9,9,navy);box(hx-8,hy-4,17,8,navy)
    oval(hx,hy-2,8,7,hair);oval(hx,hy+1,8,6,navy)
    fx=hx+(2 if side else -1 if down else 0)
    oval(fx,hy+1,6,5,'d66d50');oval(fx+1,hy+1,5,5,skin)
    box(fx-4,hy-2,10,7,skin);box(fx-3,hy-1,9,4,'ffcb8b')
    oval(fx-6,hy+2,2,2,navy);box(fx-7,hy+1,3,3,'e98a5b');box(fx-6,hy+4,1,1,'fff68f')
    # Swept fringe, with a red bow and a brass star clip.
    poly(navy,(hx-8,hy-5),(hx+6,hy-6),(hx+8,hy-3),(hx+8,hy-1),
         (fx+2,hy-3),(fx-1,hy),(fx-1,hy-2),(fx-5,hy+1),(hx-7,hy+1))
    oval(hx,hy-5,6,3,hair);box(hx-6,hy-5,3,3,hair)
    line(hx-6,hy-5,hx-3,hy-7,'695275',2);box(hx-2,hy-7,4,1,'856582')
    box(hx-5,hy-6,2,1,'b99497');box(hx+4,hy-6,2,1,'73536b')
    for u,v in ((hx-11,hy-7),(hx-8,hy-10)):
        oval(u,v,3,2,ink);oval(u,v,2,1,'fc5045');box(u-1,v-1,2,1,'ffad63')
    box(hx-10,hy-9,3,3,'ffda54');box(hx-6,hy-4,5,1,'ffb839')
    box(hx-4,hy-6,1,5,'ffe75c');box(hx-5,hy-5,2,2,'fff5a9')
    eyes=hy+(2 if down else 0 if look in ('up','startled') else 1)
    for j,u in enumerate((fx-2+side,fx+4)):
        if look in ('pause','bow','happy','thanks') or (not j and look in ('sight','wink','peek')):
            box(u-1,eyes+1,3,1,navy)
            if look in ('happy','thanks','wink'):box(u,eyes,1,1,navy)
        else:
            box(u-1,eyes-1,2,3,navy);box(u-1,eyes-1,1,1,'fffde1')
            if look=='startled':box(u-2,eyes-2,3,1,navy)
        box(u-2,hy+3,3,1,'f47b5b')
    if look in ('say','startled','happy','thanks'):
        box(fx,hy+3,3,2,'873040');box(fx,hy+4,2,1,'fc6d58')
    elif look not in ('bag','sight','peek'):box(fx,hy+4,2,1,'9d4944')
    def arm(px,py,u,v):
        line(px,py,u,v,ink,5);line(px,py,u,v,'d5714e',3)
        line(px,py-1,u,v-1,skin)
    def fist(u,v):
        oval(u,v,2,2,ink);box(u-1,v-1,3,3,skin);box(u-1,v-1,2,1,'ffdd92')
    a,b=hand or (8,-10)
    c,e=near or (-5,-11)
    if scope:
        ox,oy,dx,dy=scope
        a=ox+round(.64*dx);b=oy+round(.64*dy)+3
        c=ox+1;e=oy+3
    arm(x+6,y-13,x+a,y+b)
    if scope:
        def point(i):return x+ox+round(dx*i/10),y+oy+round(dy*i/10)
        def tube(i,j,width,col):line(*point(i),*point(j),col,width)
        tube(0,10,7,navy);tube(0,10,5,'a9512c');tube(0,10,3,'ffb737')
        tube(3,9,7,navy);tube(3,9,5,'1d6968');tube(3,9,3,'3ab298')
        for i in range(4,9):box(point(i)[0],point(i)[1]-1,2,1,'a6f3ce')
        for i in (0,3,9):
            u,v=point(i);box(u-1,v-3,2,7,'8c4432');box(u-1,v-2,2,4,'ffa833')
            box(u-1,v-2,2,1,'fff7a2')
        u,v=point(10)
        oval(u,v,3,4,navy);oval(u,v,2,3,'ffc84f')
        box(u,v-2,2,5,'1c5980');box(u,v-1,2,3,'34dadd');box(u,v-1,1,2,'f4ffed')
    fist(x+a,y+b)
    if pose=='point':box(x+a+1,y+b-3,3,3,ink);box(x+a+1,y+b-2,2,2,skin)
    arm(x-6,y-13,x+c,y+e);fist(x+c,y+e)
    trim(k,25,45)

student('idle');student('breath',bob=-1);student('blink','pause')
student('notice','right');student('watch','up',1,-1,swing=-1)
student('dip','bag',-1,1,hand=(4,-11),near=(-6,-9),swing=1)
student('fetch','bag',-1,1,(-6,-11,8,-2),swing=1)
student('hold','bag',0,0,(-4,-13,10,0))
student('slide','right',0,0,(-2,-14,14,1))
student('open','right',1,0,(-1,-15,18,1),swing=-1)
student('lift','right',1,-1,(1,-18,18,2),swing=-1)
student('aim','peek',2,-1,(4,-21,18,2),swing=-1)
student('low','sight',2,0,(6,-23,18,2))
student('level','sight',2,0,(6,-23,18,0))
student('rise','sight',1,0,(6,-23,18,-2),swing=1)
student('focus','sight',1,-1,(6,-23,18,-4),swing=1)
student('high','sight',0,-1,(6,-23,17,-7),swing=2)
student('tip','sight',-1,-1,(6,-23,16,-9),swing=1)
student('surprise','startled',-1,-1,(3,-18,17,-3),swing=2)
student('lower','right',0,0,(0,-15,18,-1))
student('shut','right',1,0,(-2,-13,12,0))
student('tuck','bag',0,1,(-5,-11,8,-1))
student('ready','right',0,0,hand=(9,-15))
student('reach','up',1,0,hand=(12,-20),swing=-1)
student('point','startled',2,-1,hand=(14,-25),swing=-2)
student('smile','happy',0,-1,hand=(6,-15),swing=1)
for mood in ('listen','say','pause','wink'):
    student(mood,mood,hand=(4,-12) if mood=='wink' else None)
student('greet','say',hand=(10,-17))
student('wave','happy',-1,-1,hand=(12,-21),swing=1)
student('thanks','thanks',0,-1,hand=(2,-13),near=(-2,-13))
student('bow','bow',1,2,hand=(2,-12),near=(-2,-12),swing=-2)
for i in range(3):
    start('flutter'+str(i),13,11,6,5)
    for side in (-1,1):
        x=6+side*(4-i)
        oval(x,3+i*2,2,2,ink);box(x-1,2+i*2,3,3,'ff7d25')
        box(x-1,2+i*2,2,1,'ffed88')
        oval(6+side*2,6,1,1,'bf3c35')
    box(6,4,1,4,ink)
start('glint',9,9,4,4)
box(3,3,3,3,'ffcf59');box(4,0,1,9,'fffebb');box(0,4,9,1,'fffebb');box(4,4,1,1,'ffffff')

# Keep the lane's terrain and the new vignette on independent random streams.
def learning_hut():
    start('school',100,103,50,62)
    box(13,43,74,50,ink)
    for i in range(10):
        x=15+7*i
        box(x,48,7,37,bark[2]);box(x+1,54,6,31,bark[4])
        for j in range(8):
            line(x+2,55+j*4,x+5,55+j*4+(2 if i%2 else -2),bark[3])
    box(14,48,72,7,'632e36');box(14,54,72,3,'ab502b')
    for x in (12,35,61,84):
        pole(x,48,45,True,4);box(x-1,87,6,6,bark[1])
    for x in (19,67):
        box(x-1,57,16,21,ink);box(x,58,14,18,'1f5154')
        for j in range(3):
            box(x+j*5,60,4,7,'528379');box(x+j*5,60,2,4,'9ed2a5')
            box(x+j*5,69,4,7,'32857c');box(x+j*5,74,4,2,'62bd97')
        pole(x-2,77,18,w=3)
    box(39,55,22,32,ink);box(41,56,18,28,'502839');box(41,56,5,28,'783834')
    box(53,57,6,27,'a44630');box(54,58,4,24,'d96e34');box(54,71,2,2,'ffcf5e')
    for x,y,w in [(12,85,76),(34,90,32),(31,94,38)]:pole(x,y,w,w=4)
    # Folded metal roof in peacock green with a timber gable.
    poly(ink,(1,46),(20,13),(80,13),(98,46),(98,51),(1,51))
    for j in range(12):
        x=21+j*5;u=3+8*j
        poly('1e5858',(x,14),(x+5,14),(u+8,46),(u,46))
        poly('23867a',(x+1,14),(x+4,14),(u+6,44),(u+1,44))
        line(x,16,u,44,'75d4ac',2);line(x,16,u,44,'3ea990')
    pole(19,12,62,w=3,p=teal)
    pole(2,46,96,w=4)
    poly(ink,(18,44),(50,4),(82,44))
    for y in range(12,44,4):
        w=(y-8)*3//4
        box(50-w,y,w*2,4,bark[2]);box(50-w,y,w*2,1,bark[5])
    for side in (-1,1):
        for w,c in [(6,ink),(4,'ffb340'),(1,cream)]:
            line(50,6,50+side*32,45,c,w)
    # Open-book crest and a chalk alphabet.
    oval(50,26,8,8,ink);oval(50,26,7,7,teal[1])
    for side in (-1,1):
        poly('ffc25b',(50,24),(50+side*5,23),(50+side*5,29),(50,30))
        box(48 if side<0 else 51,24,2,5,cream)
    box(29,34,42,18,ink);box(30,35,40,16,'ffd472');box(32,36,36,14,'144847')
    for j,row in enumerate(['01110 11110 01111','10001 10001 10000','11111 11110 10000','10001 10001 10000','10001 11110 01111']):
        for i,c in enumerate(row):
            if c=='1':box(33+i*2,38+j*2,2,2,['fff0b0','9de5ce','ffac87'][i//6])
    for i in range(9):
        x=10+i*10;y=51+round(4*math.sin(i*math.pi/8))
        if i in (3,4,5):continue
        poly(ink,(x-4,y),(x+4,y),(x,y+8))
        poly(['f85f42','f8c246','46c7af'][i%3],(x-3,y),(x+3,y),(x,y+6))
    pot(17,96)
    for i,c in enumerate(['42b296','ef6545','f9bc49']):
        x,y=70+i%2*2,85-i*4
        box(x,y,14,4,ink);box(x+1,y+1,12,2,c);box(x+3,y+1,8,2,cream)

def balete():
    # Buttresses spiral into the arch. Draw these independently of the
    # crown so a passing farmer is visible among the aerial roots.
    start('baleteBase',116,96,58,77)
    wood=['251f39','493046','733d41','ac5940','d68452','fabe65']
    def root(pts,width,lit):
        for i in range(len(pts)-1):
            u,v=pts[i];x,y=pts[i+1]
            w=max(2,round(width*(len(pts)-1-i)/(len(pts)-1)))
            for offset,r,c in [(0,w+2,0),(0,w,1),(-w//5,2*w//3,2),(-w//3,w//3,lit)]:
                line(u+offset,v,x+offset,y,wood[c],max(1,r))
                if i:oval(u+offset,v,r//2,r//2,wood[c])
    for sign in (-1,1):
        for a,b in [(9,46),(22,41),(36,32)]:
            root([(58+sign*a,9),(58+sign*(a+3),29),(58+sign*16,47),
                  (58+sign*14,62),(58+sign*21,73),(58+sign*b,79)],14,3)
    oval(58,54,14,17,wood[0])
    root([(50,14),(51,33),(68,52),(74,73),(91,84),(109,85)],16,4)
    root([(76,20),(68,39),(45,56),(37,72),(23,80),(4,81)],15,4)
    root([(56,4),(42,22),(45,43),(62,52),(68,76),(78,86),(97,89)],10,3)
    root([(39,20),(39,40),(32,51),(30,72),(14,76)],7,4)
    root([(61,12),(67,30),(57,45),(50,51),(49,70),(37,85),(25,89)],9,4)
    root([(84,31),(80,53),(86,67),(99,74)],6,3)
    root([(51,37),(47,46),(32,54),(29,65),(24,69)],4,5)
    for u,v in [(16,81),(38,63),(65,42),(34,85),(89,84),(74,71),(96,76),(46,52)]:
        for dx in [-8,-4,3,7]:frond(u,v,u+dx,v-rand(1,6),2,leaf,rand(1,3))
        if v>75:bloom(u,v-4,'fc8f67')
    start('baleteCrown',156,124,78,118)
    leaves=['162c3d','163e46','12534e','1c7053','399456','6cb649','a9cf49','def16e']
    for i in (-53,-43,-34,-26,-18,10,20,29,36,44,51):
        x,y=78+i,rand(92,118)-abs(i)//5
        for j in range(55,y):
            u=x+round(math.sin(j*.16+i)*1.5)
            box(u,j,2,1,'3a2639');box(u,j,1,1,'924d43')
            if j%9==i%9:
                for dx in (-4,4):frond(u,j,u+dx,j+rand(1,6),2,leaves,rand(1,3))
    def crown(x,y,r,tone):
        for j in range(12):
            a=j*math.pi/6
            u=x+round(r*.72*math.cos(a));v=y+round(r*.49*math.sin(a))
            oval(u,v,r//2,r//3,leaves[0]);oval(u,v-2,r//2-1,r//3,leaves[1])
        oval(x,y,r,3*r//4,leaves[1])
        for j in range(44):
            u=rand(-r+2,r-2);v=rand(-r//2,r//2)
            if u*u+v*v*2>r*r:continue
            c=max(1,min(5,tone+rand(0,1)-(2*v+u)//16))
            a,b=x+u,y+v-4
            oval(a,b,6,4,leaves[c]);oval(a-3,b+1,5,3,leaves[c])
            for dx,dy in ((-5,-1),(-2,-3),(1,-2)):
                line(a+dx,b+dy,a+dx+2,b+dy-1,leaves[c+1],2)
            if c>=4:box(a-1,b-5,2,1,leaves[c+2])
            if c<=2 and rand(0,8)==1:box(a,b+2,2,2,'ff9268')
    for a in [(29,61,20,2),(127,63,20,2),(55,58,19,2),(99,57,23,2),
              (112,39,23,3),(43,39,25,3),(76,45,24,3),(80,26,23,4)]:crown(*a)

def sighting_art():
    start('bea_view',144,72,0,0)
    for y,c in [(0,'79578f'),(9,'b75d87'),(15,'e77277'),(24,'ff996b'),(33,'ffcf7c'),(45,'5e5494')]:
        box(0,y,144,72-y,c)
    oval(24,32,8,8,'ffe391')
    for i in range(24):box(rand(0,143),rand(8,38),rand(4,27),1,'ffbc82')
    for y,c in [(30,'9b577b'),(36,'624574'),(41,'34365c')]:
        for x in range(-3,154,4):
            box(x,y,5,45-y,c);oval(x,y,7,rand(3,7),c)
    for i in range(70):
        x,y=rand(0,144),rand(45,71)
        box(x,y,rand(1,12),1,pick(['af6a93','ffaf7b'] if x<32 else ['8272ad','444678']))
    oval(72,56,42,6,'20273f');oval(75,54,35,6,'2f4260')
    stamp('baleteBase',72,55);stamp('baleteCrown',72,55)
    # Dusk wash. Warm tips just above the near bank.
    im.alpha_composite(Image.new('RGBA',im.size,(49,24,92,72)))
    for x in list(range(0,33,3))+list(range(105,145,3)):
        y=rand(68,77)
        oval(x,y,6,5,'1a203a')
        for i in range(3):
            frond(x,y,x+rand(-8,8),y-rand(1,13),2,leaf,rand(0,2))
        if x%9==0:bloom(x,y-6,'f98756')
    for i in range(3):
        start('mote'+str(i),23,23,11,11)
        for r,c in [(8+i,'ffc03819'),(6+i,'ffb9223b'),(4+i,'ffe33765'),(2,'ffce43'),(1,'ffffcb')]:
            oval(11,11,r,r,c)
        if i==2:
            box(11,7,1,9,'ffffbc');box(8,11,7,1,'fff7a6')

lane_random=rng.getstate()
learning_hut()
balete()
sighting_art()
rng.setstate(lane_random)


# The guardian of this particular river. The hair, sash and overskirt
# breathe independently of her face and hands. All share a hem pivot.
night='141935'
jade=['192744','17405a','136567','199682','42cd98','8bf2bb','dcffc7']
gold=['7d4142','cd7337','ffb344','ffdf77','fff8be']
def sampaguita(x,y):
    oval(x,y,2,2,'508c82')
    for dx,dy in [(-2,0),(-1,-2),(1,-2),(1,1),(-1,1)]:
        box(x+dx,y+dy,2,2,'ffffdc')
    box(x,y,1,1,'ffb944')

def mantle(i):
    start('riverSilk'+str(i),68,56,27,49)
    a,b=[(0,-1),(1,-1),(2,0),(1,1),(0,1),(-1,1),(-2,0),(-1,-1)][i]
    # Long curls catch green light at the tips, with a second trailing
    # lock delayed by a quarter cycle.
    for x,y,k in [(18,22,0),(31,20,1),(36,24,0)]:
        u=x+13 if k or x>25 else x-6
        v=y+12+2*a
        dx=1 if x>25 else -1
        poly('53c798',(22,12),(32,12),(x+dx*4,y-1),(u,v-8),(u+6*dx,v-14),
             (u+5*dx,v-5),(u-5*dx,v+2),(u-9*dx,v+1),(x,y+8),(23,32))
        poly(night,(23,12),(31,11),(x+dx*4,y),(u,v-7),(u+5*dx,v-12),
             (u+4*dx,v-5),(u-5*dx,v+1),(x,y+6),(22,29))
        poly('2d305c',(x,y-3),(u-2*dx,v-6),(u+4*dx,v-9),(u+2*dx,v-5),(u-6*dx,v-2),(x,y+2))
        line(u-4*dx,v-4,u+2*dx,v-6,'42618a')
        line(u-10*dx,v-1,u-5*dx,v-1,'2b9688')
        a,b=b,-a
    # Two streaming ribbons curl around the overskirt.
    for dx,dy in [(22,14+2*b),(-13,17-b)]:
        x,y=27+dx,23+dy
        side=1 if dx>0 else -1
        poly(jade[1],(27,23),(x,y-2),(x+side*5,y-7),(x+side*4,y),(x-side*3,y+3),(27,29))
        poly(jade[3],(27,24),(x,y-1),(x+side*4,y-5),(x+side*3,y),(x-side*3,y+2),(27,28))
        line(27,24,x,y-1,jade[5]);line(x,y-1,x+side*4,y-5,jade[6])
        line(x-side*3,y+2,x+side*3,y,gold[3])
    # Overlapping tapered leaves curl out of the skirt.
    for j,dx in enumerate([-13,15,-8,9,-2]):
        u=27+dx+a;v=41+(j//2)*4+b
        t=25+dx//4
        poly(jade[0],(26,23),(t+4,28),(u+6,v-7),(u,v+1),(u-5,v-6),(t-2,29))
        poly(jade[2+j%2],(26,25),(t+3,29),(u+5,v-7),(u,v),(u-4,v-6),(t,29))
        poly(jade[4],(t+1,29),(u+4,v-7),(u,v),(u,v-4))
        line(u,v-1,u+4,v-7,jade[6]);box(u,v-5,1,2,gold[3])
    box(21,25,12,3,gold[0]);box(22,25,10,2,gold[2]);box(24,25,3,1,gold[4])
    trim('riverSilk'+str(i),27,49)

def guardian(key,mood,hand,other,bow=0):
    name='diwata_'+key
    start(name,62,55,27,49)
    skin=['7c3f44','b65c46','e68b5e','ffbd79','ffdb91']
    def arm(side,tip):
        u,v=tip
        x,y=27+side*6,21+bow
        elbow=x+(u-x)//2;ey=max(y+3,(y+v)//2+2)
        for w,c in [(5,night),(3,skin[2])]:
            line(x,y,elbow,ey,c,w);line(elbow,ey,u,v,c,w)
        line(elbow,ey-1,u,v-1,skin[4])
        box(u-2,v-1,5,3,skin[3]);box(u-2,v-1,4,1,skin[4])
        box(u+side*2,v-2,1,2,skin[4])
        box(u-side*3,v,2,2,gold[2]);box(u-side*3,v,1,1,gold[4])
        # Short pleated sleeve with scalloped trim.
        oval(x,y,4,4,night);oval(x,y,3,3,'f49e53');oval(x-side,y-1,3,2,'ffe796')
        box(x-2,y+1,5,1,'fff8bf');box(x-2,y,1,1,'fffce4')
    box(21,18,12,8,night);box(22,18,10,7,jade[3])
    poly(gold[3],(20,18),(25,21),(31,18),(30,23),(25,26),(21,23))
    line(22,19,25,23,gold[4],2);line(25,24,30,20,gold[4],2)
    box(24,22,3,3,jade[2]);box(25,22,2,2,jade[5])
    arm(-1,hand);arm(1,other)
    # Hands fold over the front of the sleeves on the bow.
    if hand[0]>=15:
        for u,v in (hand,other):
            oval(u,v,2,2,skin[0]);box(u-1,v-1,3,3,skin[3]);box(u-1,v-1,2,1,skin[4])
    # Face turned to the farmer. Keep the eyelid legible at 2x zoom.
    x,y=25-bow,13+bow
    oval(x+2,y-1,10,10,'68d2a0');oval(x+2,y-1,10,9,night)
    oval(x+2,y-3,9,7,'293058');oval(x-1,y+1,8,7,night)
    oval(x-1,y+1,7,6,skin[1]);oval(x-2,y+1,6,6,skin[2])
    box(x-7,y-1,11,5,skin[3]);box(x-5,y+3,8,2,skin[3])
    box(x-7,y,1,3,skin[4]);box(x+5,y+1,2,3,skin[2])
    for j,u in enumerate((x-6,x+1)):
        if mood in ('closed','smile'):
            box(u-1,y+2,3,1,night);box(u+(-1 if j==0 else 1),y+1,1,1,night)
        else:
            box(u-1,y,2,3,night);box(u-1,y,1,1,'fffcdc')
            box(u-1,y+2,1,1,'155c5e');box(u+1,y,1,1,night)
        box(u-1,y+3,3,1,'f07856')
    box(x-4,y+4,2,1,'933940')
    if mood=='speak':box(x-4,y+5,2,1,'ce5648')
    if mood=='smile':box(x-2,y+3,1,1,'a0414b')
    poly(night,(x-8,y-1),(x-7,y-5),(x+3,y-8),(x+10,y-2),(x+9,y+4),(x+4,y+1),(x+2,y-3),(x-5,y-1))
    line(x-7,y-3,x+1,y-6,'404a76',2);line(x+5,y-4,x+9,y,'404a76',2)
    box(x-5,y-4,3,1,'6987a0');box(x+6,y-3,2,1,'5474a0')
    for a,b in [(x-4,y-5),(x+1,y-6),(x+7,y-5)]:
        line(a-2,b-1,a+2,b,gold[2]);box(a,b-1,1,1,gold[4])
    # Jasmine held with a fan of small leaves and a gold drop earring.
    for dx,dy in [(1,-3),(6,-2),(9,1)]:frond(x+6,y-4,x+6+dx,y-4+dy,2,jade,3)
    sampaguita(x+6,y-6);sampaguita(x+9,y-3)
    box(x+6,y+3,1,4,gold[3]);box(x+5,y+6,3,2,gold[2]);box(x+6,y+6,1,2,cream)
    box(x-4,y-3,2,2,gold[3]);box(x-4,y-3,1,1,cream)
    trim(name,27,49)

for i in range(8):mantle(i)
for pose in [
    ('asleep','closed',(19,25),(30,25),2),('stir','closed',(16,26),(33,25),1),
    ('awake','look',(13,27),(38,26)),('listen','look',(12,25),(40,25)),
    ('blink','closed',(12,25),(40,25)),('speak','speak',(12,23),(39,24)),
    ('greet','smile',(10,19),(37,23)),('breathe','look',(13,24),(39,24)),
    ('fold','closed',(18,24),(31,25),1),('cup','closed',(15,22),(30,24)),
    ('lift','look',(12,20),(34,23)),('reach','look',(9,19),(37,21)),
    ('offer','smile',(7,18),(41,20)),('release','smile',(6,17),(42,18)),
    ('follow','look',(7,20),(42,21)),('thanks','smile',(15,24),(32,24),1),
    ('bow','closed',(20,25),(29,25),2)
]:guardian(*pose)

# The small world sprite has a separate silhouette for the root arch.
for i in range(4):
    start('rootKeeper'+str(i),26,27,12,23)
    v=[0,1,0,-1][i]
    poly(jade[4],(9,4),(15,5),(22,10+v),(19,16),(14,12),(20,20+v),(7,20),(3,18-v),(9,10))
    oval(12,8,6,6,night);oval(11,9,4,4,'ee9362');box(8,8,7,4,'ffc47b')
    for x in (9,13):box(x,9,1,2 if i!=3 else 1,night)
    sampaguita(16,5)
    box(10,13,5,3,gold[3]);box(11,14,2,1,cream)
    for a in (-1,1):
        line(12+a*2,14,12+a*7,14+v,'ffe79a',2)
    poly(jade[3],(10,16),(14,16),(17,20),(12+v,23),(7,20))
    line(9,18,12+v,22,jade[5]);line(15,18,12+v,22,jade[6])
    trim('rootKeeper'+str(i),12,23)

# Farmer reaches for the charm, or holds a single sampaguita up to her.
for i,(x,y) in enumerate([(25,22),(28,21),(30,19),(32,17)]):
    start('palm'+str(i),40,39,17,34)
    line(16,21,x,y,ink,6);line(16,21,x,y,'cd7050',4);line(16,20,x,y-1,'ffc381',2)
    oval(16,21,4,4,ink);oval(16,21,3,3,'f7d08d');box(14,19,5,2,cream)
    box(x-1,y-1,4,3,'ffbb79');box(x+2,y-2,1,2,cream)
    trim('palm'+str(i),17,34)

# A closer view from within the roots, looking back across the river.
# Draw only once into the atlas, including the moonlit water and distant huts.
def grove_art():
    start('groveArt',160,86,0,0)
    for y,c in [(0,'252053'),(10,'3e387a'),(19,'72518e'),(27,'a35c8b'),(34,'e47a7d'),(42,'ffba83'),(49,'424481')]:
        box(0,y,160,86-y,c)
    for r,c in [(17,'925f95'),(13,'c77f99'),(10,'ffbd8d'),(9,'ffe7a0'),(8,'fff4ce')]:oval(43,24,r,r,c)
    for x,y,w in [(23,25,14),(21,27,19),(48,19,17),(50,21,20),(45,31,10),(62,32,16)]:
        box(x,y,w,1,'ffa78e');box(x+4,y-1,w-6,1,'f69289')
    for i in range(30):box(rand(0,90),rand(0,18),1,1,'ffd6b1')
    poly('775386',(0,30),(16,27),(39,45),(47,42),(51,38),(61,35),(68,30),(82,22),(110,39),(110,48),(0,48))
    poly('553f76',(0,35),(13,28),(24,37),(30,39),(44,45),(63,37),(71,36),(77,32),(93,45),(93,49),(0,49))
    for x in range(0,106,3):oval(x,47,5,rand(2,5),'313366')
    for x,y in [(25,41),(61,43),(72,40)]:
        box(x-4,y,9,8,'302449');box(x-3,y+2,7,4,'a3565f');box(x-2,y+2,2,2,'ffcb6f');box(x+1,y+2,1,2,'ffed9f')
        poly('292450',(x-6,y+1),(x-2,y-3),(x+3,y-3),(x+6,y+1))
    for x,y in [(18,27),(54,37),(79,25)]:
        line(x,y,x+2,48,'24244e',2)
        for dx,dy in [(-9,-1),(-6,4),(-3,-3),(4,-5),(7,-2),(9,3)]:
            line(x,y,x+dx//2,y+dy-2,'26234f',2)
            line(x+dx//2,y+dy-2,x+dx,y+dy+1,'26234f',2)
    box(0,48,112,1,'24264b')
    for i in range(90):
        x,y=rand(0,98),rand(49,67)
        box(x,y,rand(2,10),1,pick(['7460a4','384180','60589e','d8758a']))
    for y in range(49,64,2):
        w=rand(3,9);box(43-w,y,2*w,1,'ff9c80');box(41,y,rand(2,6),1,'ffe78e')
    for y,c in [(64,'232949'),(66,'344862'),(71,'475776'),(76,'28374d')]:
        box(0,y,160,86-y,c)
    for i in range(70):box(rand(0,130),rand(65,80),rand(1,6),1,pick(['634c6d','676181','30455f']))
    # Aerial roots wind around the hollow. Highlights face the moon.
    woods=['11152d','221e3c','37274c','533757','835064','ba6e69']
    def strand(points,width,light):
        for size,dx,c in [(width+3,0,0),(width,0,1),(width*2//3,-width//6,2),
                          (width//3,-width//3,light),(1,-width//2,light+1)]:
            for (x,y),(u,v) in zip(points,points[1:]):
                line(x+dx,y,u+dx,v,woods[c],size)
                if width>=6:oval(u+dx,v,size//2,size//2,woods[c])
    box(110,0,50,68,night)
    strand([(112,-8),(87,17),(84,30),(78,54),(66,65),(59,67)],10,3)
    strand([(90,-8),(85,7),(92,26),(90,48),(83,60),(69,69)],8,4)
    strand([(146,-10),(129,14),(134,47),(118,64),(101,70),(74,72)],21,3)
    strand([(123,-6),(130,11),(120,24),(125,53),(140,68),(165,73)],11,3)
    strand([(153,0),(145,13),(150,25),(142,43),(146,62),(162,72)],13,4)
    strand([(105,-5),(130,23),(136,42),(129,59),(117,72),(94,77)],6,4)
    strand([(5,-8),(14,11),(8,36),(12,56),(25,71),(36,75)],14,3)
    strand([(24,-8),(28,6),(14,22),(3,48),(-3,70)],7,4)
    green=['101b35','112f42','185059','216d65','36917a','72bf83','c9dd86']
    for x,h in [(30,34),(35,19),(56,11),(65,27),(72,40),(76,27),(116,18),(133,37),(154,49)]:
        for y in range(h):
            u=x+round(math.sin(y*.27)*1.4);box(u,y,2,1,woods[1]);box(u,y,1,1,woods[4])
            if y%7==0:
                frond(u,y,u+4,y+5,2,green,1);frond(u,y+2,u-3,y+6,2,green,2)
        box(u,y,1,2,'f4b674')
    for x in range(-5,165,6):
        y=rand(-5,6)+(6 if x<26 or x>74 else 0)
        oval(x,y,9,6,green[0])
        for i in range(7):
            u=x+rand(-6,6);v=y+rand(-5,4);n=rand(1,3)
            oval(u,v,4,2,green[n]);line(u-3,v+2,u,v+1,green[n+1])
    for x,y in [(8,19),(130,27),(143,51),(92,10),(80,56),(13,52),(112,72),(125,69)]:
        for i in range(7):frond(x,y,x+rand(-11,10),y+rand(-6,6),3,green,rand(0,3))
    for x in range(0,160,3):
        y=rand(80,88)-(13 if x<20 or x>122 else 0)
        oval(x,y+4,8,6,green[0])
        for i in range(5):
            frond(x,y+3,x+rand(-10,10),y-rand(1,10),rand(1,3),green,rand(0,3))
        if x in (12,18,24,111,132,138,144):sampaguita(x,y-6)
    # Rim of light behind the figure, baked with discrete pixel bands.
    for r,alpha in [(37,12),(28,17),(20,21),(12,34)]:
        lamp=Image.new('RGBA',im.size)
        ImageDraw.Draw(lamp).ellipse((102-r,42-r,102+r,42+r),fill=(67,231,194,alpha))
        im.alpha_composite(lamp)

rng.seed(9207)
grove_art()
rng.setstate(lane_random)
for i in range(3):
    start('dew'+str(i),27,27,13,13)
    for r,c in [(10+i,'49ffe811'),(7+i,'4effd42c'),(4+i,'45ffda49'),(2,'6cffe0'),(1,'faffc8')]:
        oval(13,13,r,r,c)
start('petal',6,5,2,2)
line(0,3,4,1,'45cc88',2);line(1,3,4,0,'d9ff9e')
start('jasmine',9,9,4,4)
sampaguita(4,4)


# Riverbank. The pivot stays buried at the root as the stems flex.
for wind in range(-2,3):
    start('rush'+str(wind),32,31,16,27)
    oval(16,28,10,2,'20494c78')
    for x,h,bend in [(11,17,-3),(15,21,0),(20,14,2)]:
        u=x+bend+wind*2
        v=27-h+abs(wind)//2
        line(x,27,x+bend//2,19,leaf[0],2)
        line(x+bend//2,19,u,v,leaf[1],2)
        line(x+bend//2,19,u,v,leaf[4])
        box(u,v-6,1,5,'fff1a6')
        box(u-1,v-4,3,7,'563442')
        box(u-2,v-3,4,5,'7b3836')
        box(u-1,v-4,2,5,'d17934')
        box(u-1,v-4,1,3,'ffcd67')
    for x,h,bend,b in [(12,13,-8,0),(14,16,-2,1),(19,14,6,1),(21,7,6,2),
                       (16,12,4,2),(13,8,-6,2),(17,9,-2,3)]:
        u=x+bend+wind
        poly(leaf[b],x-2,28,x-2,22,u,27-h,x+2,23,x+1,28)
        line(x,26,u,27-h,leaf[b+2])
        box(u,26-h,1,2,leaf[b+3])

# Three differently sized leaves, dark undersides and folded pink petals.
for stage in range(4):
    start('pads'+str(stage),29,19,14,13)
    for x,y,r in [(6,7,4),(22,13,5),(11,12,7)]:
        y+=int((x+stage)%4<2)
        oval(x,y+1,r,r//2,'186573')
        oval(x,y,r,r//2,'225941')
        oval(x,y-1,r-1,r//2-1,leaf[3])
        line(x-r+2,y-2,x+1,y-2,leaf[5])
        line(x,y,x+r,y+1,'1b807a')
        box(x-r+1,y+3,4,1,'9edfc5')
    y=8-(stage==2)
    for dx,dy in [(0,-3),(-3,-2),(3,-2),(-5,0),(5,0),(0,0)]:
        poly('952e64',12,y+3,10+dx,y+dy-1,12+dx,y+dy-2,14+dx,y+dy-1,13,y+3)
        line(12,y+1,12+dx,y+dy-2,'ff87a6',2)
        box(11+dx,y+dy-2,2,1,'fff3cb')
    box(11,y,3,2,'ffb848')
    box(12,y-1,1,2,'fff590')

# Expanding broken wavelets, with a crown and rebound at impact.
for i,(r,h,alpha) in enumerate([(2,1,'ff'),(4,2,'ee'),(6,2,'d4'),(8,3,'b5'),
                                (10,4,'95'),(11,4,'70'),(12,5,'50'),(13,5,'31')]):
    start('rainRing'+str(i),27,16,13,9)
    for sign in [-1,1]:
        box(13-r//2,9+sign*h,r+1,1,'c4fff4'+alpha)
        for side in [-1,1]:
            x=13+side*r
            line(x,9,x-side*max(1,r//3),9+sign*(h-1),'93e8eb'+alpha)
    if i<3:
        box(12,8,3,2,'cefffa'+alpha)
        for side in [-1,1]:
            x=13+side*(i+1)
            line(x,8,x+side,6-i,'ecfff8')
        box(13,6-i,1,2,'ffffff')
for i in range(6):
    start('riffle'+str(i),24,9,12,4)
    size=[2,5,9,10,6,3][i]
    box(9-size//2,4,size,1,'a0f6df')
    box(13,6,size//2+1,1,'6de3dc')
    box(5,5,3,1,'48cbd6')
    if i in (2,3,4):
        box(8,3,4,1,'fffacb')
        if i==3:box(9,1,1,5,'ffffda')
for i,h in enumerate([6,9,12]):
    start('drizzle'+str(i),5,h,4,h-1)
    for y in range(h):
        box(4-(h-1-y)//3,y,1,1,'d2f6ff'+('48' if y<h//3 else '88' if y<h-2 else 'cc'))
start('puddle',39,11,19,5)
for x,y,r in [(18,5,13),(7,6,5),(24,3,7),(31,7,6)]:
    oval(x,y+1,r,2,'ffe292')
    oval(x,y,r,2,'95744d')
    oval(x,y,r-1,1,'76b6b0')
box(9,4,11,1,'d0ead3')
box(14,6,7,1,'86cbca')
box(3,5,5,1,'a5d1c4')
box(30,6,3,1,'f9e4a2')
box(19,2,8,1,'bce3cf')
box(26,7,6,1,'a4dfd6')
for i in range(5):
    start('alitaptap'+str(i),23,23,11,11)
    for r,a in [(11,11),(8,24),(6,41),(4,67),(2,126)]:
        oval(11,11,r,r,'e2ff58'+format(round(a*(i+1)/5),'02x'))
    box(10,10,2,2,'fff87f' if i>1 else 'dce97c')
    if i>=2:
        box(11,10,1,1,'fffff6')
        box(12,9,1,2,'fff6b2')
    if i==4:box(9,11,4,1,'ffffd5')
    start('gleam'+str(i),13,9,6,4)
    for x,y,w in [(3,1,5),(5,3,6),(2,5,5),(6,7,3)]:
        box(x,y,w,1,'f9ff88'+format(25+i*31,'02x'))

# Jun's open-sided river shelter. Deck, frame and roof share a sole pivot.
# Save the terrain stream so a new lashing cannot move a garden flower.
saved_rng=rng.getstate()
rng.seed(418)
start('silongDeck',98,90,56,72)
oval(48,74,44,11,'143c4466')
poly('173a3e78',9,61,82,60,89,76,85,80,12,80)
for x in (14,36,62,80):
    box(x-3,72,7,9,ink);box(x-2,73,5,7,bark[1])
    box(x-2,75,2,4,bark[3])
for j in range(6):
    y=59+3*j
    pole(15-j,y,65+j*2,False,3)
    for i in range(7):
        box(rand(18,70),y+1,rand(1,6),1,pick(bark[2:5]))
box(9,77,77,2,bark[1])
for x in (14,33,62,80):
    box(x,74,2,5,ink);box(x+1,74,1,4,'eead51')
poly('301f36a0',15,59,80,59,84,70,67,68,52,71,29,68,10,70)
spray(8,76,7);spray(90,77,6)
start('silongFrame',98,90,56,72)
# Split bamboo windbreak, open towards the current.
for x in range(17,80,4):
    box(x,51,4,13,ink)
    box(x+1,52,3,11,'78402e');box(x+1,53,1,9,'b46b36')
pole(16,49,65,False,3)
for x in [15,76]:
    pole(x,26,40,True,4)
    for y in (34,55,60):
        box(x-1,y,6,2,'542938');box(x-1,y,5,1,'eca14b')
    for width,c in [(5,ink),(3,bark[3]),(1,bark[5])]:
        line(x+2,44,x+(15 if x<40 else -11),27,c,width)
pole(12,27,72,False,4)
# A hand-knotted dip net, white and red cork floats and a brass lamp.
for j in range(6):
    u=20+j*3
    line(u,37,u+5,55,'203948',2)
    line(u,37,u+5,54,'4d9b92')
    line(u+6,37,u+1,53,'83c49f')
for j in range(5):
    y=39+3*j
    line(21+j,y,40-j,y,'234756')
for x,y in [(20,36),(24,37),(28,38),(32,38),(36,37),(40,36)]:
    oval(x,y,2,2,ink);box(x-1,y-1,3,3,'e0543f' if x%8 else 'ffe9a4')
    box(x-1,y-1,2,1,cream)
line(80,30,80,39,ink,2)
box(76,37,9,10,ink);box(77,39,7,6,'b44d31');box(78,39,5,6,'ffc04a')
box(79,39,2,5,'fff695');box(77,37,7,1,'ed8f38');box(77,46,7,1,'ed8f38')
start('silongRoof',98,90,56,72)
thatch(48,11,42,17)
# A teal cloth valance with a stitched fish. The ends hang from the rafters.
for u in (23,30,37):
    box(u-1,26,9,9,ink);box(u,26,7,8,'1a5354')
    box(u,26,6,6,'2d8681');box(u,32,6,1,'81dfbb')
poly('ffeaa4',24,27,28,29,24,31)
oval(33,29,5,2,'fff5be');box(36,28,1,1,ink)
box(26,29,5,1,cream);box(30,31,4,1,'ffaf47')
pole(5,24,86,False,3)
for x in [10,16,78,84]:
    box(x,23,2,5,'703330');box(x,23,1,5,'ffe79a')
for name in ['silongDeck','silongFrame','silongRoof']:
    pic,ax,ay=frames[name]
    l,t,r,b=pic.getbbox()
    frames[name]=(pic.crop((l,t,r,b)),ax-l,ay-t)
rng.setstate(saved_rng)

# The guide holds a short bundled rod against his right shoulder. In the
# upstroke the rear sandal lifts and the free arm passes the waistband.
for north in (False,True):
    for i in range(8):
        name='jun_'+('up' if north else 'down')+str(i)
        start(name,46,56,22,49)
        stride=[0,1,2,1,0,-1,-2,-1][i]
        x=22+[0,0,1,1,0,0,-1,-1][i]
        y=49-[0,1,1,0,0,1,1,0][i]
        for side in (-1,1):
            phase=(i+(4 if side<0 else 0))%8
            u=x+side*4
            v=49-[0,0,0,0,1,3,4,2][phase]
            box(u-3,y-10,6,v-y+10,ink)
            box(u-2,v-6,4,6,'cc7945');box(u-1,v-4,2,3,'ffb765')
            box(u-3,v-2,7,3,ink);box(u-2,v-2,5,1,'4d96a3')
            box(u+1,v-2,1,1,'a1ddd4')
            box(u-2,y-9,4,3,'375388');box(u-2,y-6,5,1,'679ab4')
        box(x-7,y-19,15,12,ink);box(x-6,y-18,13,9,'1d5471')
        box(x-4,y-17,10,8,'327fa2')
        for j in (12,15):box(x-5,y-j,11,1,'96dad7')
        # Swing on the unladen side.
        side=-1 if north else 1
        u=x+side*8
        v=y-9-stride*side
        line(x+side*5,y-16,u,v,ink,6);line(x+side*5,y-15,u,v,'ce7046',3)
        box(u-1,v-2,3,3,'ffbb72')
        box(u-2,y-16,5,3,'286486');box(u-2,y-15,5,1,'91d8c9')
        box(x-5,y-18,11,3,'a72b3a');box(x-4,y-18,8,1,'ff7851')
        if north:
            poly('ae2735',x-3,y-17,x-5+stride,y-10,x+2,y-16)
            line(x-2,y-16,x-4+stride,y-12,'f3543c',2)
        # Rounded cap, back strap and ears or a sunlit face under the visor.
        cy=y-24
        oval(x,cy,9,7,ink)
        for a in (-9,8):box(x+a,cy,2,3,'da7549')
        if north:
            box(x-6,cy,13,5,'552e32');box(x-5,cy+4,11,2,'37243a')
        oval(x,cy-6,9,6,ink);oval(x,cy-6,8,5,'235479')
        oval(x+1,cy-7,6,4,'307ea1')
        box(x-5,cy-10,6,1,'4ea5b9');box(x-1,cy-12,3,1,'a2e6d0')
        if north:
            box(x-3,cy-3,7,3,'1c354d');box(x-5,cy-1,11,1,'52afbf')
            box(x+1,cy-1,2,2,'ffe7aa')
        else:
            box(x-2,cy-8,5,4,'70d2c6');box(x-1,cy-7,3,2,'fff4bc')
            box(x-8,cy-4,17,3,ink);box(x-7,cy-4,15,2,'34789b')
            box(x-4,cy-3,9,1,'88ddcf')
            # Leave a clear pixel of skin between the visor and the eyes.
            box(x-6,cy-1,13,6,'d37443');box(x-4,cy,10,5,'ffb36b')
            box(x-3,cy+4,7,2,'eb9455')
            for a in (-3,3):
                box(x+a-1,cy,2,2,ink);box(x+a-1,cy+2,3,1,'e17a46')
            box(x-1,cy+4,3,1,ink);box(x+2,cy+3,1,1,ink)
        u=x-side*9
        for w,c in [(3,ink),(1,'ffd266')]:
            line(u+side*2,y-5,u-side*6,y-36+stride,c,w)
        box(u-side*5-1,y-32+stride,3,4,ink)
        box(u-side*5,y-31+stride,2,2,'ff6442')
        line(x-side*5,y-15,u,y-13,ink,6)
        line(x-side*5,y-15,u,y-13,'4184a0',4)
        oval(u,y-13,3,3,ink);box(u-1,y-15,3,4,'f5a059')
        box(u-1,y-15,3,1,'fff0aa')
        trim(name,22,49)
# The same near hand opens towards the jetty and folds back in.
fisherman('show',1,0,'right',None,(10,-12))
fisherman('point',2,0,'right',None,(15,-13))
fisherman('tip',2,1,'down',None,(16,-11))

# The seed porch. Deck, rolled sawali, striped rain fly and low table
# all share Lola's standing pivot. Keep the baked terrain stream intact.
saved_rng=rng.getstate()
rng.seed(513)
start('seedPorch',92,91,46,72)
oval(47,76,40,10,'15363669')
for x in (16,35,57,76):
    box(x-3,72,7,11,ink);box(x-2,72,5,10,bark[2]);box(x-2,72,2,10,bark[4])
for j in range(7):
    y=57+j*3
    pole(19-j,y,55+j*2,False,3)
    for i in range(5):box(rand(19,68),y+1,rand(1,5),1,pick(bark[2:5]))
box(12,78,69,2,ink);box(13,78,67,1,bark[4])
poly('311e38ab',17,54,76,54,80,69,68,74,27,72,14,66)
# Woven back and a bamboo sill, with a roll of slats on either side.
box(18,25,57,36,ink)
for y in range(28,60,2):
    for x in range(19,74,4):
        box(x,y,4,2,['713933','894633','a25538','914832'][(x//4+y//2)%4])
        if y%4==0:box(x,y,2,1,'b56840')
for x in (20,33,56,70):
    box(x,23,3,41,ink);box(x+1,24,1,38,bark[3])
pole(18,56,56,False,3)
for x in (15,74):
    pole(x,21,54,True)
    for y in (32,35,62,65):box(x-1,y,6,2,bark[2]);box(x,y,4,1,bark[5])
for side in (-1,1):
    x=46+side*20
    for j in range(6):
        box(x-6,28+j*2,13,2,bark[1]);box(x-6,28+j*2,13,1,bark[4])
    for a in (-4,4):box(x+a,27,1,13,ink)
# Suspended earthen planter and lamp.
for x in (21,31):line(26,35,x,46,'553133')
pot(25,53);spray(25,44,7)
for x,y in ((23,41),(28,42),(21,46)):bloom(x,y,'f56c63')
box(66,29,1,13,ink);box(62,40,9,12,ink)
box(63,41,7,9,'b85939');box(64,41,4,8,'ffb14d');box(65,42,2,6,'ffe596')
for y in (39,49):box(61,y,11,2,ink);box(63,y,6,1,bark[4])
# Sloped canvas stitched from alternating panels. Knotted diamond trim.
pole(16,8,61)
for y in range(18):
    a=14-y//2
    box(a-1,y+10,95-2*a,1,ink)
    for x in range(a,93-a):
        k=int((x-a)*9/(93-2*a)*10)%10
        c=teal[1 if k<2 else 2 if k<5 else 3 if k<9 else 4]
        if y in (1,12,13):c='fae698' if k>2 else 'd58a58'
        if y>14:c=teal[1 if k<5 else 2]
        box(x,y+10,1,1,c)
for x in range(10,83,9):
    oval(x,27,5,5,ink);oval(x,27,4,4,teal[1])
    box(x-4,26,9,3,teal[2]);box(x-4,26,9,1,teal[4])
    poly('f7ba58',x,26,x-2,28,x,30,x+2,28);box(x,27,1,2,cream)
for x in (12,80):
    spray(x,81,7)
    bloom(x-2,77,'ef5361');bloom(x+3,74,'ff9963')
trim('seedPorch',46,72)
start('seedTable',54,25,27,14)
oval(27,19,24,4,'2d172688')
for x in (7,43):
    box(x,11,5,10,ink);box(x+1,13,3,7,bark[2]);box(x+1,13,1,6,bark[4])
pole(6,15,42,False,2)
for i in range(3):pole(5-i,5+3*i,44+2*i,False,3)
box(4,13,46,1,bark[5])
# Woven bilao and two glazed bowls. A single loose seed is drawn separately.
oval(27,9,11,5,ink);oval(27,8,10,4,'f7b853');oval(27,8,9,3,'99442a')
for j in range(6):
    for i in range(3):box(19+j*3+i%2,6+i*2,2,1,'cf7533')
for x,y in ((20,8),(23,10),(30,6),(33,9),(23,6),(30,10)):
    box(x-1,y,3,2,'773232');box(x-1,y-1,2,2,cream if x%2 else 'e3643c')
for x,glaze in ((10,clay),(44,['213553','245898','287fc3','5eb5df','c0eef3'])):
    oval(x,8,5,5,ink);oval(x,8,4,4,glaze[1]);box(x-3,8,5,4,glaze[3])
    box(x-3,10,7,1,cream);oval(x,6,6,3,ink);oval(x,6,5,2,glaze[4]);oval(x,6,4,1,glaze[0])
    for i in (-2,1):box(x+i,5,2,2,'fcac6d' if x<27 else cream)
trim('seedTable',27,14)
for key in ('bean','squash'):
    start('sort_'+key,9,9,4,4)
    if key=='bean':
        oval(4,4,3,2,ink);box(2,3,5,3,'d8562e');box(2,3,4,1,'ffb35a')
        box(3,4,3,1,'fff3b1');box(6,4,1,2,'983032')
    else:
        poly(ink,1,6,2,3,5,1,7,2,7,5,4,7,2,7)
        poly('f3b959',2,6,3,3,6,2,6,5,4,6)
        line(3,5,5,3,'fffcce',2)
    trim('sort_'+key,4,4)
# A shift in the shoulders precedes each pickup. Export the seed centre
# from the same drawing coordinates used to place the fingertips.
seed_grips={}
for side,look in ((-1,'left'),(1,'right')):
    for key,dx,dy,mood,ex,ey,hx,hy in [
        ('seek',0,1,look,9,-10,6,-10),('bend',1,2,'blink',9,-8,4,-7),
        ('pinch',1,2,look,8,-7,2,-6),('take',1,2,look,8,-8,2,-7),
        ('raise',1,1,look,9,-9,5,-10),
        ('turn',1,0,look,10,-11,8,-14),('check',0,-1,look,10,-13,10,-17),
        ('squint',1,0,'blink',10,-13,10,-17),('show',1,0,look,11,-12,12,-15),
        ('reach',2,1,look,12,-11,14,-13),('open',2,1,look,12,-10,15,-13),
        ('back',1,0,'joy',10,-10,10,-11)]:
        pose='seed_'+look+'_'+key
        hand=(side*ex,ey,side*hx,hy)
        other=(-side*8,-8,-side*6,-9)
        neighbour(pose,False,dx*side,dy,mood,*((hand,other) if side<0 else (other,hand)))
        seed_grips[pose]=[side*(hx+(-2 if key=='pinch' else 2)),hy-(0 if key=='pinch' else 2)]
# Steps around the far end of the bench. The bun, shawl, flower print and
# alternating sandal soles remain visible as she turns away from the path.
for way in ('up','down','across'):
    for j,(stride,lift) in enumerate(((0,0),(2,1),(3,0),(0,0),(-2,1),(-3,0))):
        key='lola_walk_'+way+str(j)
        start(key,42,47,21,41)
        x,y=21,41-lift
        for sign in (-1,1):
            u=x+sign*(3 if way!='across' else 2)+stride*sign
            v=41-(2*lift if (stride>0)==(sign>0) else 0)
            box(u-2,v-6,5,7,ink);box(u-1,v-5,3,4,'da794b');box(u-2,v-1,4,1,'ab4c39')
        poly(ink,x-7,y-16,x+6,y-16,x+9,y-3,x-9,y-3)
        poly('de5074',x-6,y-15,x+5,y-15,x+7,y-4,x-7,y-4)
        for i in (-6,-1,4):
            box(x+i,y-6,3,2,'ff9a82');box(x+i+1,y-6,1,1,cream)
        box(x-6,y-10,13,1,'93234a')
        for side in (-1,1):
            u=x+side*8+stride
            line(x+side*6,y-13,u,y-7,ink,5);line(x+side*6,y-13,u,y-7,'ed685d',3)
            box(u-1,y-9,3,3,'ffc080')
            line(x+side*5,y-14,x,y-11,cream)
        if way=='down':face_pixels(False,x,y-32,'front')
        else:
            oval(x,y-22,8,8,ink);oval(x,y-22,7,7,'898197')
            oval(x,y-25,6,4,'c9c2bc');box(x-4,y-28,6,2,'efe0bc')
            if way=='across':
                box(x-8,y-23,5,7,'ffc080');box(x-8,y-22,2,2,ink);box(x-7,y-20,3,1,'ed8661')
                box(x-4,y-18,2,2,cream)
            q=x+(4 if way=='across' else 0)
            oval(q,y-28,5,5,ink);oval(q,y-28,4,4,'aca6a6')
            box(q-2,y-31,4,2,'efe0bc');box(q-4,y-26,9,2,'994858')
            box(q+3,y-26,3,1,'ffc363')
        trim(key,21,41)
rng.setstate(saved_rng)


# Cora's rain stall, aligned to her feet at the left of the store.
# The red fly extends the existing striped canvas, clear of the doorway.
saved_rng=rng.getstate()
rng.seed(651)
start('rainFly',76,88,43,80)
pole(8,26,54,True,4)
for j in (36,39,66,69):
    box(7,j,6,2,bark[1]);box(8,j,4,1,bark[5])
line(11,49,32,27,ink,5);line(11,49,32,27,bark[3],3)
line(11,49,32,27,bark[5])
pole(7,28,55,False,4)
for i in range(7):
    a=10+i*8
    u=5+i*9
    base,mid,lit,dark=('b23436','ec5635','ff9452','8c2e40') if i%2==0 else ('db965d','ffe399','fff6c8','a55742')
    poly(ink,a-1,7,a+9,7,u+10,30,u-1,30)
    poly(base,a,8,a+7,8,u+8,29,u,29)
    poly(mid,a+2,9,a+7,9,u+7,27,u+2,27)
    line(a+3,10,u+3,25,lit,2)
    box(u,25,9,2,lit)
    oval(u+4,30,5,4,ink);oval(u+4,30,4,3,dark)
    box(u,28,9,3,mid);box(u+1,31,7,1,base)
    box(u+2,29,5,1,lit)
pole(10,6,56,False,2,clay)
# A dangling lamp and green glass beads sewn onto the corners.
for x in (8,62):
    line(x,34,x,38,ink);oval(x,39,2,2,ink);box(x-1,38,3,2,teal[3]);box(x-1,38,1,1,cream)
line(54,33,54,39,ink,2)
box(50,39,9,12,ink);box(51,40,7,9,'cc4630')
box(52,40,5,8,'ff9f35');box(53,41,3,6,'ffde67');box(53,41,1,6,cream)
for j in (38,48):box(49,j,11,2,ink);box(51,j,7,1,bark[4])
trim('rainFly',43,80)

# A crate of pan de sal behind a rolled oilcloth, with a dry ledge in front.
start('breadStand',33,40,35,36)
box(3,6,25,31,ink);box(5,7,21,27,'682f32')
for u in (4,24):pole(u,6,30,True,3)
for u,v in ((10,14),(16,13),(21,14),(12,18),(19,18)):
    oval(u,v,4,4,ink);oval(u,v,3,3,'cc642c')
    oval(u,v-1,3,2,'ffb648');line(u-2,v,u,v-2,'ffefa2',2)
pole(4,20,23,False,3)
for i in range(5):
    box(6+i*4,27,3,8,bark[3]);box(6+i*4,27,1,7,bark[5])
pole(5,30,22,False,3)
trim('breadStand',35,36)
for j in range(6):
    key='oilcloth'+str(j)
    start(key,30,25,34,34)
    v=6+j*3
    box(2,3,26,v-2,ink);box(3,3,24,v-3,teal[1])
    for i in (4,10,16,22):
        box(i,3,4,v-3,teal[2]);box(i,3,1,v-3,teal[3])
    if j>=3:
        box(3,6,24,1,teal[4])
        for i in (7,15,23):
            poly('67d4bd',i,7,i+3,10,i,13,i-3,10)
            box(i-1,9,3,3,'fff2ac');box(i,10,1,1,'ff8d39')
    pole(2,v,26,False,2,teal)
    for i in (4,24):box(i,v,2,3,bark[2]);box(i,v,1,2,'ffce72')
    trim(key,34,34)
start('stockCrate',19,20,-5,17)
box(2,5,15,13,ink);box(3,6,13,10,bark[1])
for i in (3,8,13):box(i,12,3,5,bark[3])
pole(2,14,15,False,2)
trim('stockCrate',-5,17)
for k,n,x in [('ledge',23,32),('crateRim',15,-5)]:
    start(k,n+6,10,x,9)
    pole(2,3,n,False,3)
    for i in (3,n-1):box(i,2,2,5,bark[2]);box(i,2,1,4,'ffdf7b')
    trim(k,x,9)
# Distinct silhouettes and marks. A dark coffee bean and a pale milk drop.
for k,p in [('coffee',['912638','e64330','ff9162']),('milk',['245598','309bd1','89e3eb'])]:
    start(k,11,14,5,7)
    box(1,1,9,12,ink);box(2,2,7,10,p[0]);box(2,3,6,7,p[1])
    box(2,3,1,6,p[2]);box(2,2,7,1,'ffecb0');box(2,10,7,1,p[2])
    if k=='coffee':
        oval(5,6,2,2,'ffbf49');line(5,5,4,7,ink,2);line(6,5,5,7,cream)
    else:
        poly('fffada',5,4,7,7,6,8,4,8,3,7);box(4,7,1,1,'ffcc65')
    trim(k,5,7)
for key,top in [('paperBag',3),('foldBag',6),('wrapBag',6),('tiedBag',6)]:
    start(key,22,23,11,21)
    poly(ink,2,top,19,top,17,21,4,21)
    poly('b95629',3,top+1,18,top+1,16,20,5,20)
    poly('f5ac49',4,top+1,15,top+1,14,19,5,19)
    box(6,top+2,2,18-top,'ffcd67');box(5,18,10,1,'d78734')
    if key=='paperBag':
        box(2,top,18,5,ink);box(3,top+1,16,3,'7e3631');box(3,top+3,16,1,cream)
    else:
        box(2,top,18,5,ink);box(3,top+1,16,3,'ffcb5c');box(3,top+1,16,1,cream)
    if key in ('wrapBag','tiedBag'):
        box(9,top,2,15,'933530');box(4,12,14,2,'bd3934')
    if key=='tiedBag':
        for x in (7,13):
            oval(x,11,3,2,ink);oval(x,11,2,1,'f65740');box(x-1,10,2,1,'ffab66')
        box(9,11,3,3,'ffef82')
    trim(key,11,21)
start('bagLip',22,14,11,21)
box(3,7,16,5,'b95629');box(4,7,12,5,'f5ac49');box(6,7,2,5,'ffcd67')
box(2,6,18,1,ink);box(3,5,16,1,cream)
trim('bagLip',11,21)

# Elbows lead the packet. Keep the sole fixed through a two-handed pass.
# Coordinates here are in the same native pixels as the shelves.
stock_grips={}
for name,dx,dy,mood,elbow,palm,item in [
    ('left',-2,0,'left',(-10,-10),(-10,-11),(-13,-12)),
    ('near',-3,1,'left',(-11,-9),(-10,-10),(-13,-10)),
    ('far',-6,3,'left',(-14,-8),(-20,-10),(-23,-10)),
    ('draw',-4,1,'left',(-12,-10),(-16,-12),(-19,-12)),
    ('lift',-1,-1,'study',(-10,-13),(-9,-15),(-12,-17)),
    ('read',-1,0,'study',(-10,-13),(-9,-18),(-12,-20)),
    ('centre',0,0,'front',(-9,-10),(-6,-12),(-8,-13)),
    ('right',2,0,'right',(9,-10),(9,-12),(12,-13)),
    ('hold',1,-1,'right',(9,-12),(9,-15),(12,-17)),
    ('pick',3,2,'right',(10,-8),(11,-10),(14,-10)),
    ('offer',1,0,'front',(9,-9),(5,-12),(7,-13)),
    ('receive',0,1,'front',(-8,-10),(-4,-12),(-4,-12)),
    ('pass',0,1,'front',(-8,-9),(-4,-10),(0,-11)),
    ('pack',0,1,'blink',(-9,-8),(-4,-7),(0,-7)),
    ('knot',0,2,'joy',(-9,-8),(-2,-7),(0,-8))]:
    arm=elbow+palm
    other=(7,-9,4,-9)
    left,right=(arm,other) if palm[0]<0 else ((-8,-9,-5,-9),arm)
    if name in ('pass','pack','knot'):right=tuple(-v if i%2==0 else v for i,v in enumerate(arm))
    neighbour('stock_'+name,True,dx,dy,mood,left,right)
    stock_grips['stock_'+name]=item
for j in range(6):
    # Catch the toggle with the near hand. The raised shoulder follows
    # the elbow as the blind rolls up, then relaxes under its own weight.
    y=-26+j*3
    neighbour('shade'+str(j),True,-2,-1 if j<3 else 0,
              'blink' if j==4 else 'left',(-14,-18+j,-16,y),(7,-10,3,-11))
rng.setstate(saved_rng)


# Rain at the carinderia. The outer roof and both ties meet the old
# eatery's beam, leaving the stairs clear. Origin at Lila's sandals.
start('lugawRoof',72,80,29,76)
# A woven roll-up blind behind the cook keeps spray off the charcoal.
box(11,22,52,33,ink)
for j in range(12):
    y=23+2*j
    box(12,y,50,1,'934e37' if j%2 else 'ac6241')
    for u in (15,33,54):box(u,y,1,2,'d18a51')
box(12,47,50,7,'622f2d')
box(11,53,52,2,bark[2]);box(11,53,52,1,bark[4])
for x in (16,20,24):
    box(x,49,3,4,teal[1]);box(x+1,48,1,2,teal[3])
    box(x,50,2,2,cream)
# Bamboo upright, diagonal brace and the crossbar for the lid.
for x,y,h in [(61,19,56),(8,20,17)]:
    box(x-1,y,6,h,ink);box(x,y,4,h-1,bark[2])
    box(x,y,2,h-2,bark[4]);box(x,y,1,h-3,bark[5])
    for v in range(y+6,y+h-2,11):
        box(x-1,v,6,2,bark[1]);box(x,v,3,1,bark[5])
for x,u in [(7,19),(62,52)]:
    line(x,36,u,23,ink,5);line(x,36,u,23,bark[2],3);line(x,35,u,22,bark[5])
box(41,44,22,5,ink);box(42,45,20,2,bark[3]);box(42,45,20,1,bark[5])
for x in (45,59):
    box(x,44,2,5,'d99647');box(x,45,1,2,'fff2a0')
box(47,42,3,5,ink);box(47,42,2,2,cream)
box(59,72,8,4,ink);box(60,72,6,2,stone[2])
# Split-bamboo rain hood with overlapping scalloped green and gold hems.
poly(ink,(0,23),(9,3),(60,3),(71,23),(70,26),(0,26))
for i in range(10):
    x=1+7*i
    y=10+5*i
    cols=[teal[1],teal[2],teal[3],teal[4]] if i%2==0 else ['9c4630','de7b24','ffba43','ffeb92']
    poly(cols[1],(x,22),(y,5),(y+4,5),(x+7,22))
    poly(cols[2],(x,20),(y,5),(y+2,5),(x+4,20))
    line(x+1,18,y+1,6,cols[3]);line(x+1,21,x+6,21,cols[0])
    oval(x+3,25,4,4,ink);oval(x+3,25,3,3,cols[0])
    box(x,23,7,3,cols[1]);box(x,23,5,2,cols[2])
    box(x+1,23,2,1,cols[3]);box(x+2,26,2,1,cols[2])
box(9,4,51,2,teal[0]);box(9,4,51,1,teal[4])
box(1,21,70,2,ink);box(2,21,68,1,bark[4])
lamp(5,39)
# Lidded red enamel pot. The knob remains the shared grip while the
# lid rocks up from the rim and turns face out on the bamboo peg.
for i,h in enumerate([3,4,6,8]):
    start('takip'+str(i),21,21,10,10)
    oval(10,10,10,h+1,ink);oval(10,10,9,h,'b03933')
    oval(10,9,8,h-1,'f35c35')
    line(4,9-h//2,8,9-h,cream,2)
    box(14,9-h//2,2,1,'ffaf52')
    if i<2:
        box(3,11+h-2,15,1,'ffd880');box(7,10-h-3,7,4,ink)
        box(8,10-h-3,5,1,bark[5])
    else:
        oval(10,8,4,3,clay[1]);oval(10,7,3,2,ink)
        box(9,6,3,1,bark[5])
# Two little condiment tins and individual crunchy flakes.
for kind,light,mid,deep in [('garlic','ffeb77','f19821','a83e1f'),('onion','cdf150','52b637','126049')]:
    start('tin_'+kind,9,9,4,7)
    box(0,3,9,4,ink);box(1,5,7,4,ink);box(2,5,5,3,'5896a2')
    box(2,6,2,2,'b7dcd0');box(1,4,7,1,cream)
    oval(4,3,4,2,ink);oval(4,3,3,1,deep)
    for x,y in [(2,2),(4,1),(5,3)]:
        box(x,y,2,2,mid);box(x,y,1,1,light)
    start('pinch_'+kind,7,4,3,2)
    for x,y in [(0,1),(3,0),(5,2)]:
        box(x,y,2,2,deep);box(x,y,2,1,mid);box(x,y,1,1,light)
    start('flake_'+kind,2,2,1,1)
    box(0,0,2,2,mid);box(0,0,1,1,light)
start('tinRack',22,6,11,3)
box(0,0,22,5,ink);box(1,1,20,3,bark[2]);box(1,1,20,1,bark[5])
for x in (2,18):box(x,0,2,6,bark[3]);box(x,1,1,2,bark[6])
start('ricePot',15,5,7,2)
oval(7,2,7,2,'d1813c');oval(7,2,6,2,'ffda80')
for x,y in [(3,2),(7,1),(10,3),(4,4),(5,1),(11,2)]:
    box(x,y,2,1,'fff6d3')
start('riceCup',5,3,2,1)
box(0,1,5,2,'f4b754');box(1,0,3,2,cream)
start('riceDrop',3,2,1,1)
box(0,0,3,1,cream);box(1,1,2,1,'f7c253')
start('riceBowl',9,4,4,3)
box(0,2,9,2,'ffda80');box(1,1,7,2,'fff8d1')
box(2,0,2,2,'ffecab');box(6,1,1,1,'e8a14c')
# The ladle rests in the pot while Lila pinches the garnish.
start('restLadle',9,12,1,10)
line(2,10,7,1,ink,3);line(2,9,6,1,bark[5]);box(5,0,3,2,ink)
oval(2,10,2,1,'91b7ad')
# Extra poses share the old cook's wrist and bowl conventions.
for i,(dx,dy,m,u,v) in enumerate([
    (0,0,'right',8,-10),(1,0,'right',11,-13),(2,1,'right',14,-16),
    (2,2,'blink',16,-19),(2,1,'right',16,-21),(2,0,'right',16,-24),
    (3,-1,'right',17,-26),(3,-1,'right',18,-27),(3,-1,'right',19,-29),
    (3,0,'right',17,-24),(2,0,'right',14,-20),(1,0,'front',12,-16)]):
    lila('lid'+str(i),dx,dy,m,hand=(u,v),bowl=(-8,-7))
for k,dx,dy,m,wrist,bowl in [
    ('free',0,0,'right',(11,-15),(-5,-8)),
    ('reach',1,1,'right',(11,-10),(-5,-8)),
    ('pluck',2,2,'right',(9,-6),(-6,-8)),
    ('green',3,2,'right',(16,-6),(-6,-8)),
    ('green_lift',2,1,'right',(13,-10),(-6,-8)),
    ('raise',1,0,'right',(8,-12),(-5,-8)),
    ('cross',0,-1,'front',(4,-16),(-4,-8)),
    ('pinch',-1,0,'left',(0,-18),(-3,-8)),
    ('dust',-1,1,'blink',(-2,-17),(-3,-8)),
    ('pat',-1,0,'left',(0,-16),(-3,-8)),
    ('show',0,-1,'joy',(5,-12),(-4,-9)),
    ('pass',-1,1,'hello',(6,-10),(-8,-8)),
    ('serve',-2,2,'joy',(5,-9),(-12,-7)),
    ('collect',-1,1,'blink',(6,-10),(-11,-7))]:
    lila('rice_'+k,dx,dy,m,hand=wrist,bowl=bowl)


# A rain shop that folds out around the existing trestle. Use a separate
# random stream so the surrounding garden and ground stay byte identical.
shop_rng=random.Random(629)
start('workshop',86,77,31,73)
# Dark sawali screen and alternating diagonal slats under the eaves.
box(10,23,66,39,ink)
for j in range(9):
    for i in range(15):
        x=13+i*4
        y=25+j*4
        c=('825137','995937','714233')[(i*3+j+i//2)%3]
        box(x,y,4,4,c)
        if (i+j)%2:
            line(x,y+3,x+3,y,'ad7045',2)
        else:line(x,y,x+3,y+3,'623539',2)
box(11,55,64,8,ink);box(11,56,64,3,bark[2]);box(11,56,64,1,bark[4])
# Uprights, knee braces, pegs and ties.
for x in [10,72]:
    box(x-1,21,6,51,ink);box(x,24,4,47,bark[1])
    box(x,24,3,46,bark[3]);box(x,25,1,44,bark[5])
    for y in (30,41,53,65):
        box(x-1,y,6,2,bark[1]);box(x,y,3,1,'ffe39e')
    box(x-2,69,8,5,ink);box(x-1,70,6,3,stone[1]);box(x-1,70,5,1,stone[3])
    u=x+(13 if x<20 else -12)
    line(x+2,40,u,27,ink,5);line(x+2,40,u,27,bark[2],3)
    line(x+1,39,u,26,bark[5])
# Pegboard. Try square, tenon saw, spare hanks of cord and a small lamp.
box(13,42,59,4,ink);box(14,43,57,1,bark[3])
box(15,44,3,11,ink);box(16,45,1,9,'f7c774')
box(14,45,8,3,ink);box(15,45,6,1,'96c4c2')
poly(ink,(44,45),(64,45),(57,51),(44,51))
poly('85a7ab',(46,46),(61,46),(56,50),(45,50))
line(46,46,60,46,'fffad6')
for x in range(46,57,3):box(x,50,1,2,ink)
box(41,45,6,7,ink);box(42,46,4,5,'dc7532');box(43,47,2,3,ink)
for x,c,b in [(64,'3397af','a4ecde'),(70,'c64537','ff9971')]:
    oval(x,43,4,5,ink);oval(x,43,3,4,c);oval(x,43,1,2,ink)
    box(x-2,40,3,1,b);box(x+1,46,1,4,b)
    box(x-1,37,2,3,bark[5])
lamp(13,35)
# Three staggered rows of damp nipa shingles over a dark fascia.
poly(ink,(1,26),(13,4),(69,4),(85,26),(83,30),(2,30))
for j in range(3):
    y=7+j*7
    a=13-j*4
    for x in range(a,72+j*5,4):
        v=y+6+shop_rng.randrange(3)
        dx=round((x-41)/14)
        k=shop_rng.randrange(3)
        poly('603538',(x,y),(x+4,y),(x+5+dx,v),(x+dx,v+1))
        poly(['9e4a2f','af5730','8f442e'][k],(x,y),(x+3,y),(x+4+dx,v-1),(x+dx,v))
        line(x+1,y,x+1+dx,v-2,['eda045','ffb957','d78335'][k],2)
        box(x+1+dx,v-3,1,2,'ffdb84')
box(11,3,61,5,ink);box(12,4,59,3,'944532');box(12,4,59,1,'ffcf69')
for x in range(15,71,11):
    box(x,2,3,7,ink);box(x,3,2,5,teal[2]);box(x,3,1,3,teal[4])
for x in (6,74):
    box(x,27,5,4,ink);box(x+1,27,3,3,bark[3]);box(x+1,27,2,1,bark[5])
# An oilcloth and chisel. Handle pivot at the left fist, cutting edge
# pointing away from his body. Expose polished steel after each pass.
for k in range(4):
    start('steel'+str(k),23,7,4,3)
    box(0,1,10,5,ink);box(1,2,8,3,'9e4435');box(1,2,7,1,'ffa755')
    box(8,1,2,5,'e4a04d');box(8,1,1,2,cream)
    box(10,1,13,5,ink);box(11,2,11,3,'705869')
    box(11,2,11,1,'b69e8d');box(21,2,1,3,'ddc8a2')
    if k:
        box(11,2,k*3+2,3,'518598');box(11,2,k*3+2,1,'bdf6e6')
        box(12,3,k*3,1,'96c4cd')
    if k==3:line(19,4,21,2,'fffad6')
for i in range(3):
    start('rag'+str(i),11,11,5,4)
    poly(ink,(0,3),(2,0),(8,0),(10,4),(9-i,10),(4,9),(1,7))
    poly('167579',(1,3),(3,1),(7,1),(9,4),(8-i,9),(4,8),(2,6))
    box(2,3,6,3,'3bc1b0');box(2,2,5,1,'a6f4d8')
    line(2+i,4,4+i,8,'20898b');box(6-i,7,2,1,'e3ffcb')
start('shopHand',5,5,2,2)
oval(2,2,2,2,ink);box(1,1,3,3,'e88448');box(1,1,3,1,'ffd287');box(0,2,2,1,'ffad5b')
start('oilGlint',7,7,3,3)
line(0,3,6,3,'ffe681');line(3,0,3,6,'fff5c7');box(2,2,3,3,'fffdf1')
# Split tube and support. The old trestle feet do not shift in the rain.
start('railStand',32,14,16,9)
im.alpha_composite(frames['bench'][0].crop((0,8,30,19)),(1,3))
box(0,1,32,5,ink);box(1,2,30,3,bark[2]);box(1,2,30,1,bark[5])
for x in (4,26):
    box(x,0,3,6,ink);box(x+1,1,1,4,'ed9755')
start('cane',32,9,16,4)
box(0,0,29,8,ink);box(1,1,28,6,'567735')
box(1,1,28,4,'b1b237');box(1,1,28,1,'fff491')
box(2,4,22,1,'8d9d29');box(3,5,13,1,'738823')
for x in (3,23):
    box(x,0,3,8,'4e4d27');box(x+1,1,1,5,'f1dc6f')
oval(28,4,3,4,ink);oval(28,4,2,3,'ffe282');oval(28,4,1,2,'803735')
line(7,5,10,3,bark[1]);line(10,3,13,4,ink)
line(13,4,15,2,bark[1]);box(11,5,2,1,'ffe282')
# Each extra wrap covers part of the split. A contrasting overhand knot
# finishes the binding. The matching ties mark both rails on the bridge.
for colour,dark,mid,light in [('blue','203455','1589bf','76f2f6'),('red','71253e','ee4231','ffb079')]:
    for i in range(1,5):
        start('wrap_'+colour+str(i),15,13,7,5)
        for j in range(min(i,3)):
            x=3+3*j
            line(x+1,1,x-1,8,ink,4);line(x+1,1,x-1,8,mid,2)
            line(x+1,1,x,4,light);box(x-1,7,2,2,dark)
        if i==4:
            line(1,3,11,7,dark,3);line(2,2,11,6,light)
            line(12,3,3,7,dark,3);line(12,2,3,6,mid,2)
            box(5,3,5,5,ink);box(6,4,3,3,mid);box(6,4,3,1,light)
            line(8,6,10,11,dark,2);line(8,6,10,10,light)
    start('cord_'+colour,9,9,4,4)
    oval(4,4,4,4,ink);oval(4,4,3,3,mid);oval(4,4,1,1,dark)
    box(2,2,4,1,light);box(2,5,1,2,light)
    start('strand_'+colour,2,2,0,0)
    box(0,0,2,2,dark);box(0,0,1,2,light)
# Nestor's gaze and planted boots come from the dry workshop. The new
# elbows follow the rag, the string and the lift rather than the hammer.
for k,dx,dy,mood,elbow,hand,left in [
    ('cloth',0,1,'aim',(9,-10),(5,-9),(-10,-10,-7,-7)),
    ('hold',0,0,'front',(8,-11),(3,-12),(-10,-12,-7,-11)),
    ('rub0',0,0,'aim',(8,-11),(0,-13),(-10,-13,-7,-12)),
    ('rub1',1,1,'shut',(8,-10),(3,-13),(-10,-12,-7,-12)),
    ('rub2',1,0,'aim',(9,-10),(6,-13),(-10,-12,-7,-12)),
    ('rub3',2,0,'aim',(10,-11),(9,-13),(-9,-12,-7,-12)),
    ('edge',2,-1,'sight',(11,-13),(13,-15),(-9,-13,-7,-13)),
    ('check',0,-1,'joy',(9,-11),(11,-10),(-10,-14,-7,-14)),
    ('stow',0,1,'front',(9,-10),(9,-8),(-10,-10,-7,-9)),
    ('twine',1,0,'aim',(9,-11),(10,-14),(-9,-11,-4,-10)),
    ('lead',2,0,'aim',(12,-13),(15,-17),(-7,-11,0,-11)),
    ('over',3,1,'aim',(14,-13),(19,-15),(-6,-10,2,-10)),
    ('round',4,2,'sight',(15,-10),(21,-10),(-6,-9,3,-9)),
    ('tuck',4,2,'shut',(14,-8),(18,-5),(-6,-9,3,-10)),
    ('under',3,2,'aim',(11,-7),(13,-7),(-6,-8,1,-10)),
    ('draw',2,0,'aim',(11,-12),(12,-14),(-7,-10,-1,-10)),
    ('pull',-1,-1,'shut',(9,-15),(9,-19),(-11,-10,-6,-11)),
    ('lock',4,2,'sight',(14,-10),(18,-10),(-6,-9,3,-10)),
    ('test',3,1,'joy',(12,-8),(15,-10),(-7,-9,0,-9)),
    ('shelf',4,0,'aim',(14,-14),(19,-18),(-7,-10,1,-10)),
    ('store',4,-1,'sight',(14,-16),(18,-22),(-7,-11,1,-11))]:
    carpenter('wet_'+k,dx,dy,mood,elbow+hand,left=left)


def pack():
    # Single PNG; DOM background positions and canvas use the very same metadata.
    atlas=Image.new('RGBA',(512,2032))
    meta={}
    # First-fit shelves, tallest first. Smaller frames fill the gaps so
    # the atlas can grow vertically without changing the UI scale.
    shelves=[]
    height=0
    for key,(pic,ax,ay) in sorted(frames.items(),key=lambda pair:-pair[1][0].height):
        w,h=pic.size
        row=next((s for s in shelves if s[0]+w<=atlas.width),None)
        if row is None:
            row=[0,height]
            shelves.append(row)
            # Keep separation around small CSS icons. Larger frames are
            # drawn at integer source pixels with smoothing disabled.
            height+=h+int(15<=h<=18)
        x,y=row
        assert y+h<=atlas.height,(key,y,h)
        atlas.alpha_composite(pic,(x,y));meta[key]=[x,y,w,h,ax,ay]
        row[0]+=w+int(15<=h<=18)
    atlas.save(ROOT/'lane.png',optimize=True)
    (ROOT/'frames.js').write_text('// Generated by art/build.py • x, y, width, height, pivotX, pivotY\nconst FRAMES='+json.dumps(meta,separators=(',',':')).replace('],','],\n')+';\nconst ROD_GRIPS='+json.dumps(grips)+';\nconst SEED_GRIPS='+json.dumps(seed_grips,separators=(',',':'))+';\nconst STOCK_GRIPS='+json.dumps(stock_grips,separators=(',',':'))+';\nconst JUN_HANDS='+json.dumps(jun_hands,separators=(',',':'))+';\nconst PAROL_GRIPS='+json.dumps(parol_grips,separators=(',',':'))+';\n')
if __name__=='__main__':pack()


# Static terrain is baked once. No procedural painting or texture fetches per frame.
def terrain():
    start('ground',1088,800)
    sin=math.sin
    grass=['57934c','76ac4d','8abc50','99c955','a3ce59','b9dc64','d6e979']
    box(0,0,1088,800,grass[3])
    def patch(x,y,r,c):
        oval(x,y,r,r//2,c)
        for i in range(8):
            w=rand(r//4,r//2)
            oval(x+rand(-r,r),y+rand(-r//3,r//3),w,w//2,c)
    for i in range(600):
        x=rand(0,1088)
        patch(x,rand(150,800),rand(6,42),grass[rand(1,4) if x<835 else rand(0,2)])
    for i in range(4700):
        x,y=rand(0,1088),rand(145,800)
        c=pick(grass[1:6])
        box(x,y,rand(2,6),1,c);box(x+4,y+2,2,1,c)
    for i in range(1800):
        x,y=rand(0,1088),rand(160,800)
        h=rand(2,5)
        box(x-2,y,6,1,grass[1])
        for j in [-1,0,1]:
            line(x+j*2,y-1,x+j*3,y-h+abs(j),grass[rand(0,2)])
            box(x+j*3,y-h+abs(j),1,1,grass[6])
        if i%6==0:
            for j in range(3):
                u=x+rand(-6,6);v=y+rand(-5,2)
                line(u,v,u+1,v+3,grass[0])
                box(u-1,v,3,2,pick([cream,cream,'ffae3c','fc7261']))
                box(u,v,1,1,'ffc65a')
    box(0,0,1088,115,'a6dcd5')
    for x in range(1088):
        for i,c in enumerate(['7ec1ad','549e91','307b70']):
            y=int(47+i*24+13*sin(x*.026+i)+7*sin(x*.045)+2*sin(x*.15))
            line(x,y,x,130,c)
    for i in range(250):
        x=rand(0,1088);y=rand(95,120)
        patch(x,y,rand(8,25),pick(leaf[1:4]))
    for j in range(4):
        for x in range(1088):
            y=round(108+14*j+6*sin(x*.023+j*.3)+2*sin(x*.046))
            box(x,y,1,18,leaf[1]);box(x,y,1,16,leaf[3])
            box(x,y,1,13,['b2cf51','99c33f','d5d952','adce46'][j])
            box(x,y+11,1,2,'eced7a')
            if x%4==0:
                for h in [2,7]:
                    u=y+h+rand(0,2)
                    line(x,u,x-1,u-3,'83ae39');line(x,u,x+2,u-2,'f1ed7c')
    # Distance to sampled path centrelines, with successive worn shoulders.
    routes=[(28,[(x,327+round(5*sin(x*.025))) for x in range(100,994,3)]),
            (21,[(559+round(6*sin(y*.04)),y) for y in range(328,560,3)]),
            (15,[(730+round(4*sin(y*.03)),y) for y in range(328,510,3)]),
            (10,[(x,493+round(4*sin(x*.06))) for x in range(166,351,3)])]
    for x,y in [(139,240),(278,260),(524,258),(659,261)]:
        routes.append((17,[(x+round(3*sin(u*.06)),u) for u in range(y,329,3)]))
    sand=['97b849','c4bd56','d49d52','e8b563','f5c679','f9d085']
    for j,c in enumerate(sand):
        for r,points in routes:
            for x,y in points:
                w=r+rand(0,3)-j*2
                if w>1:oval(x,y,w,round(w*.82),c)
    for r,points in routes:
        for x,y in points:
            for _ in range(4):
                u=x+rand(-r,r);v=y+rand(-r,r)
                if im.getpixel((u,v))[:3] in [(249,208,133),(245,198,121)]:
                    box(u,v,rand(1,5),rand(1,2),pick(['eaae5d','ffdf94','f5c679']))
            if rand(0,3)==1:
                u=x+rand(-r,r);v=y+rand(-r,r)
                if im.getpixel((u,v))[:3]==(249,208,133):
                    oval(u,v,3,1,'dba558');box(u-2,v-1,4,1,'ffe499')
    for i in range(25):
        x=rand(190,430);y=pick([rand(281,299),rand(354,359)])
        if abs(x-278)>25 and abs(x-340)>14:
            oval(x,y,4,2,grass[1]);spray(x,y,4)
    for r,c in [(66,'b27848'),(64,'ffdc8b'),(59,'c38b56'),(56,'ebb46b')]:
        oval(563,330,r,r//2,c)
    for y in range(-22,26,8):
        for x in range(-50,52,14):
            if x*x+4*y*y<2250:
                u=x+563+(y//8%2)*6
                box(u,y+330,12,6,pick(['ffd182','f9c579','f8c982']))
                box(u,y+330,11,1,'ffdd94')
    for i in range(6):
        x=274+rand(-4,5);y=284+i*6
        oval(x,y,8,3,'c3874d');oval(x,y-1,7,3,'e5bb82');line(x-5,y-2,x+2,y-3,'ffe09a')
    for x,y in [(187,254),(210,277),(200,286),(346,258),(364,267),(397,242),
                (417,208),(460,237),(337,212),(176,367),(202,387),(193,443),
                (354,454),(365,464),(216,472),(331,475),(410,425),(434,417),
                (89,268),(92,435),(481,397),(617,410),(641,402),(703,365),
                (704,189),(677,174),(508,161),(459,170),(131,532),(415,590)]:
        patch(x,y,22,grass[1])
        if x in (397,364,410,190,434,617,459,354,210):
            for a in [-10,0,10]:spray(x+a,y,9)
        else:stamp('shrub',x,y)
    for x,y in [(221,210),(328,226),(190,270),(417,251),(354,435),(431,395),(479,245),(176,419)]:
        spray(x,y,18)
        for a in [-1,1]:
            for j in range(3):frond(x,y-6,x+a*(12-j*3),y-9-j*6,5,leaf,1+j)
    # Garden compost border and interrupted bamboo rails leave a central gate.
    for i,c in enumerate(['698535','ab7239','d6974b','e9ac5c']):
        box(216+i*2,362+i*2,113-i*4,108-i*4,c)
    for i in range(550):
        box(rand(220,323),rand(364,466),rand(1,4),1,pick(bark[3:6]))
    for x in [232,312]:
        for y in [366,473]:stamp('fence',x,y)
    for x in [214,330]:
        for y in [374,401,435,463]:spray(x,y,4)
    # Shallows echo inRiver; varied bank cut, exposed stones, reflected leaves.
    for y in range(105,800):
        x=round(760+sin(y*.015)*12)
        for sign,a in [(-1,x),(1,x+64)]:
            for w,c in [(16,grass[1]),(13,'756442'),(10,'b2804c'),(8,'ffd889'),(4,'ffedac')]:
                line(a,y,a+sign*(w+round(2*sin(y*.1))+rand(-1,1)),y,c)
        for w,c in [(0,'f3f4b2'),(1,'89e0b8'),(4,'5ccfba'),(8,'32b7b3'),(14,'209dab'),(20,'208fa5')]:
            k=w+round(w*.2*sin(y*.085))+rand(0,1)
            line(x+k,y,x+64-k,y,c)
    for i in range(470):
        y=rand(125,794);x=round(760+sin(y*.015)*12)+rand(4,53)
        box(x,y,rand(2,9),1,pick(['4ac4bf','33afb4','43b8bc']))
    banks=[]
    for y in range(165,790,11):
        if abs(y-329)<26:continue
        side=pick([-1,1]);x=round(792+sin(y*.015)*12)
        if rand(0,1):
            u=x+side*rand(22,30)
            oval(u,y,7,3,'238e95');line(u-7,y+3,u+5,y+3,'b6f6d6')
            if rand(0,1):stamp('rock',u,y+2)
        u=x+side*rand(39,48)
        spray(u,y,9)
        if rand(0,2)==1:
            banks.append([u,y])
    im.convert('RGB').save(ROOT/'ground.png',optimize=True)
    with (ROOT/'frames.js').open('a') as meta:
        meta.write('const BANKS='+json.dumps(banks,separators=(',',':'))+';\n')
if __name__=='__main__':terrain()
