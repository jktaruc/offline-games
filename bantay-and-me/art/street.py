from yard import *
from PIL import ImageFont
def lettering(x,y,words,k):
    # Pillow's built-in face at a fixed pixel grid.
    font=ImageFont.load_default(size=15)
    draw.d.fontmode='1'
    draw.d.text((x,y),words,fill=c(k),font=font,anchor='mm',stroke_width=0)
def store(x,y):
    rect(x,y-132,175,132,ink,'be6138','eea955')
    roof(x-9,y-165,193,38)
    for j in range(8):
        window(x+10+j*20,y-116,14,24)
    rect(x+7,y-78,162,70,wood,ink)
    for v in [y-51,y-34,y-16]:
        rect(x+14,v,144,4,wood,mud)
        for a in range(x+15,x+154,6):
            k=pick(['d43b38','289471','eea832','d9582b','418a98'])
            r(k,a,v-10,a+4,v-1)
            r(cream,a,v-7,a+4,v-5)
            l(k,a+2,v-13,a+2,v-10,w=2)
            dot(light,a+2,v-13)
    for a in range(x+9,x+169,9):
        k=pick(['ee3534','ffd839','3ba658','4eaadb'])
        for t in range(n(1,3)):
            rect(a,y-73+t*10,7,11,ink,k)
            streak(a+1,y-71+t*10,cream,5)
            e(light,a+4,y-66+t*10,1,2)
    rect(x+1,y-19,172,18,wood,mud)
    rect(x-3,y-23,180,6,ink,'fab261',cream)
    for u in range(x+7,x+60,13):
        rect(u,y-34,10,10,ink,'bde1cf')
        r(pick(['ef6353','f7aa42']),u+2,y-30,u+8,y-26)
        streak(u,y-35,wood,10)
    for j in range(16):
        a=x-9+12*j
        k,h=('de4531','b43834') if j%2 else ('fff1bc','ffa947')
        r(k,a,y-93,a+11,y-76)
        e(h,a+6,y-76,6,4)
        streak(a,y-92,light,11)
    rect(x+17,y-118,142,26,ink,'c6432f',cream,'ffe2a3')
    lettering(x+88,y-105,'SARI-SARI STORE',wood)
    pot(x,y+9,11);pot(x+174,y+9,8,True)
def grill(x,y):
    l(ink,x,y-110,x,y-13,w=4)
    for j in range(6):
        k=['f36430','fac537','e93e2f'][j%3]
        p(k,x,y-114,x-63+21*j,y-89,x-42+21*j,y-89)
        e(k,x-53+21*j,y-89,10,5)
    rect(x-45,y-29,90,22,ink,'bd3430','e4482c')
    rect(x-47,y-32,94,6,ink,'98948b','d5bc8d')
    for u in [x-34,x+34]:
        e(ink,u,y-6,9,9);e('bd9f8a',u,y-6,5,5);e(ink,u,y-6,3,3)
    for u in range(x-39,x+25,6):
        l(wood,u,y-34,u+8,y-44)
        for v in range(3):
            e('94312b',u+v*2,y-35-2*v,2,2)
            dot('ffa94c',u+v*2,y-36-2*v)
    for j,k in enumerate(['f1bc21','e44121']):
        rect(x+24+8*j,y-41,6,8,ink,k)
        streak(x+26+8*j,y-42,cream,2)
    lettering(x,y-17,'BBQ',light)
def hoop(x,y):
    l(ink,x,y,x,y-93,w=5)
    rect(x-28,y-104,56,38,ink,'ea7041',cream)
    rect(x-11,y-86,22,17,'e6422f',cream)
    for j in range(-11,12,4):
        l(light,x+j,y-71,x+j//2,y-55)
    for j in [0,4,8]:streak(x-9+j//2,y-69+j,light,18-j)
    rect(x-13,y-72,26,3,wood,'ec391f')
def trike(x,y):
    e('996b54',x,y-3,66,8)
    for u in (-44,13,48):
        e(ink,x+u,y-12,13,13);e('928487',x+u,y-12,8,8);e(ink,x+u,y-12,5,5)
    for u in (-59,-18,32):l(ink,x+u,y-72,x+u+5,y-23,w=3)
    rect(x-61,y-55,49,40,ink,'00899a','00b2bc')
    rect(x-57,y-52,39,21,ink,'74bfcd')
    for j in [0,6,10]:l(cream,x-43+j,y-51,x-55+j,y-33,w=2)
    rect(x-64,y-67,102,9,ink,'00ada8',sea)
    rect(x-62,y-29,52,10,'27637e','f7cd48')
    l(ink,x-17,y-20,x+10,y-22,x+36,y-43,x+49,y-12,w=5)
    l('c0c3a9',x+36,y-43,x+49,y-12,w=2)
    rect(x+5,y-33,27,11,ink,'d0361b')
    rect(x-8,y-37,27,6,ink,wood)
    e(ink,x+41,y-38,7,7);e(cream,x+42,y-39,5,5)
    e(light,x+44,y-41,2,2)
for west in [True,False]:
    tile=canvas(512,H+64)
    # re-use the base road but vary the pavement shadows and foreground
    tile.paste(scene.crop((60 if west else 105,0,572 if west else 617,H+64)))
    tile.paste(scene.crop((0,0,512,40)),(0,0))
    gradient(40,65,'83d1e8','afe1da')
    for a in (110,545):
        b=a-(60 if west else 105)
        tile.paste(scene.crop((305,248,399,284)),(b-47,248))
    r('afe1da',0,76,512,218)
    for j in range(14):foliage(j*41,n(125,166),38,39,far)
    for x in [54,342,405,478]:palm(x,n(84,115),44)
    r('97b93f',0,208,512,248)
    grass(0,200,512,44,450)
    wall(0,241,510)
    if west:
        house(294,215,186,'f6b052','ffd472')
        tree(240,231,37)
        store(32,238)
        grill(351,254)
        tree(503,240,34)
        for x in (3,216,438,463):plant(x,250,15,True)
    else:
        house(56,226,203,'ee986f','ffbf86')
        tree(23,249,34)
        tree(295,226,30)
        for x in [68,84,104,221,239,255]:pot(x,247,9,True)
        for x in range(116,185,24):rect(x,240,22,15,mud,cream)
        l(wood,206,163,308,182)
        for j,k in enumerate(['fffae1','ed5345','ffae2f','5e9ed6','fff6c8']):
            u=217+j*18;v=165+j*3
            p(k,u,v,u+11,v,u+15,v+9,u+11,v+10,u+10,v+20,u,v+20,u,v+10,u-4,v+9)
            dot(ink,u,v);dot(ink,u+10,v)
        r('c5764a',325,253,511,364)
        rect(324,252,187,112,cream,'be6947')
        rect(386,254,68,65,cream,'a74935')
        draw.d.ellipse((380,297,460,343),outline=c(cream),width=2)
        for _ in range(260):
            u,v=n(327,506),n(256,360)
            if u<379 or u>463:streak(u,v,pick(["cd7551","ab583d"]),n(1,4))
        tree(510,240,31)
        hoop(421,250)
        plant(12,244,20,True)
    for j in range(512):
        y=65+int(19*sin(j*.011))
        dot(ink,j,y)
        if j%18==0:p(pick(['fa4a32','ffcb25','00a99c']),j,y+1,j+14,y+1,j+7,y+14)
    tile.save('public/'+('west' if west else 'east')+'.png')
def person(j,frame):
    i=canvas(48,72)
    h=['3a2430','45273a','493141','b2a59a','321f2b'][j]
    s=['ec9360','f9aa66','cf7442','faad72','df8657'][j]
    k=['f5ae25','e14b52','26869d','9564a9','45a485'][j]
    z=frame%2
    for a in [17,30]:
        r('473552',a-3,46,a+3,65)
        e(ink,a,65,4,2);streak(a-3,66,cream,6)
    e(h,23,24+z,14,15)
    if j in (1,3):e(h,32,11+z,7,7)
    if j==0:e(h,19,11+z,9,5)
    for a in [13,34]:
        l('a85942',a,34+z,a+(a-24)//3,49,w=6)
        e(s,a+(a-24)//3,48,3,3)
        e(k,a,35+z,5,6)
    rect(13,32+z,21,18,wood,k)
    if j in (0,1,3):
        p('3d5261',14,45,33,45,37,60,10,60)
        r('fff2c9',16,37,31,53)
        r(k,19,42,28,46)
    for a in [12,35]:e(s,a,23+z,2,3)
    e(s,23,23+z,11,11)
    l(wood,20,28+z,23,30+z,26,28+z)
    for a in [18,28]:
        l(ink,a,21+z,a,25+z,w=2)
        if j in (0,3):draw.d.ellipse((a-4,19+z,a+4,26+z),outline=c(ink))
    if j in (2,4):
        e('dd3c2e' if j==2 else '39a5c5',23,12+z,13,6)
        r(ink,9,14+z,38,16+z)
    else:
        p(h,10,23+z,12,11+z,20,9+z,34,13+z,36,25+z,26,14+z)
        l('e3bd8c' if j==3 else '865249',13,15+z,19,11+z,w=2)
    return border(i,ink)
i=Image.new('RGBA',(96,360))
for j in range(5):
    for f in range(2):i.paste(person(j,f),(f*48,j*72))
i.save('public/people.png')
i=canvas(144,90)
trike(72,79)
i.save('public/trike.png')
