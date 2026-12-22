from draw import *
ink='372035'
dark='844131'
sh='b1572d'
tan='e28639'
gold='ffb654'
sun='ffcd77'
milk='fff2ce'
shade='efbc8c'
pink='ff7666'
def dog(mode,f,face):
    a=f*pi/4
    side=face in (1,3)
    back=face==2
    moving=mode in ('walk','run')
    run=mode=='run'
    sit=mode in ('sit','paw','pet','treat')
    flat=mode in ('down','sleep')
    bow=mode in ('bow','stretch','dig')
    nose=mode in ('sniff','drink','dig')
    happy=mode in ('pet','jump','bow','wag','paw')
    blink=(mode in ('pet','sleep','shake') or (mode=='idle' and f==6))
    jump=round(10*sin(pi*f/7)) if mode=='jump' else 0
    bob=round((1 if run else .65)*cos(2*a)) if moving else int(f>=4)
    base=54-jump
    i=canvas(64,64)
    y=base-19+bob+int(flat)*13+int(sit)*6
    hip=y+int(sit)*7
    chest=y+9*int(bow)+6*int(nose)-int(sit)*2
    tx,ty=(44,hip-2) if side else (32,y-3 if not back else y+2)
    # curved, cream-tipped tail
    s=1 if side or sin(a)>=0 else -1
    sway=round((5 if happy else 3)*sin(a))
    if flat or sit: path=[(tx,ty),(tx+5,base-4),(tx+10,base-2),(tx+15,base-3),(tx+18,base-5+sway//2)]
    elif side:path=[(tx,ty),(49,ty-1),(53,ty-5),(54,ty-10+sway),(51+sway,ty-13+sway),(48+sway,ty-13+sway)]
    else:path=[(tx,ty),(tx+6,ty-2),(tx+10,ty-8),(tx+10+sway,ty-13),(tx+7+sway,ty-15)]
    def tail():
        for j,(x,z) in enumerate(path[:-1]):
            u,v=path[j+1]
            l(sh,x,z,u,v,w=4)
            l(gold if j<3 else milk,x,z-1,u,v-1,w=3)
            e(gold if j<3 else milk,u,v-1,1,1)
    if not back:tail()
    def leg(x,hind,far):
        t=a+pi*(far+hind+(not side and x>32))
        stride=(6 if run else 4)
        dx=round(stride*(2*abs((t/pi)%2-1)-1)) if moving else 0
        lift=round(max(0,sin(t))*(4 if run else 3)) if moving else 0
        if (bow or flat) and not hind:dx=-6
        z=base-int(far)*2-lift
        b=hip if hind else chest
        k=sh if far else tan
        if mode=='paw' and not hind and not far:
            z-=6+int(sin(a)*2)
            dx=-7
        if side:
            knee=x+dx//2+(2 if hind else 1)
            if hind and (sit or flat):
                e(k,x-1,base-5,6,4)
                e(sh,x-3,base-3,5,2)
                e(shade,x-7,base-1,3,1)
                return
            foot=x+dx
            l(k,x,b,knee,b+5,foot,z-1,w=4)
            l(dark if far else sh,x+2,b,knee+2,b+5,foot+1,z-2)
        else:
            foot=x
            if not flat:z+=(dx if back else -dx)//2
            if mode=="paw" and x>32:z=base
            if not hind and (flat or bow):z+=2
            l(k,x,b,foot,z-1,w=4)
        r(shade if far else milk,foot-2,z-3,foot+1,z)
        e(shade if far else milk,foot-int(side),z-1,2,1)
    if side:
        leg(39,True,True);leg(23,False,True)
        e(sh,33,y,13,6)
        e(tan,40,hip,7,7)
        p(tan,22,chest-7,39,hip-7,40,hip+3,25,chest+5)
        e(tan,26,chest,8,8)
        l(gold,24,chest-7,39,hip-7,44,hip-5,w=2)
        e(sh,36,hip+4,6,1)
        leg(42,True,False);leg(27,False,False)
        p(milk,18,chest-6,26,chest-4,23,chest,26,chest-1,25,chest+5,27,chest+6,23,chest+8,19,chest+5,18,chest+1)
    else:
        for x in (25,39):leg(x,not back,True)
        e(sh,32,y,10,10)
        e(tan,32,y-3,9,9)
        if not back:e(milk,32,chest+2,6,7)
        for x in (27,37):leg(x,back,False)
        if back:e(tan,32,y+3,9,6)
    # independently animated head and ears
    hx=18 if side else 32
    hy=chest-9+(4 if flat else 0)+(10 if nose else 0)+(2 if mode=='sleep' else 0)
    if mode=='bark':hy-=3*int(f in (2,3,4))
    if mode=='shake':hx+=round(3*sin(a*2))
    if mode=='look':hx+=round(2*sin(a))
    if mode=='startle':hy-=3
    if mode=='jump':hy-=2
    if mode=='sniff':hy+=round(sin(2*a))
    if back:hy-=4
    head=canvas(32,32)
    ear=(f//3)%2
    if happy:ear+=3
    p(sh,9,13,6-ear,4+ear,7-ear,2+ear,14,7)
    p(dark,9,10,8-ear,5+ear,12,8)
    e(tan,15,14,9,8)
    e(gold,14,12,8,6)
    p(gold,8,15,6,18,9,18,9,20,15,22,22,20,25,17,22,15)
    if not back:
        x=13 if side else 15
        p(milk,x-1,8,x,8,x+1,13,x+5,17,x+7,17,x+5,21,x,23,x-6,21,x-7,17,x-3,16,x-1,13)
        for u in (x-5,x+5):
            l(sun,u-1,10,u+1,10)
            if blink:l(ink,u-1,14,u,13,u+2,14)
            else:
                r(ink,u-1,12,u+1,15)
                dot(milk,u-1,12)
                dot(dark,u+1,15)
            l('f59154',u-1,16,u+1,16)
        x-=2*int(side)
        if side:e(milk,x-1,19,7,3)
        x-=2*int(side)
        if happy or mode in ('bark','run','treat','drink','idle','play'):
            e(ink,x+1,21,3,2)
            if mode!='treat' or f%2:e(pink,x+1,22,2,2)
            dot('ffb78b',x,21)
        else:l(dark,x-2,20,x,19,x+2,20)
        e(ink,x,18,2,1);l(ink,x-2,17,x+2,17);dot('977575',x-1,17)
    p(sh,18,8,23+ear,5+ear,28+ear,9+ear,26,15,23,17,21,11)
    p(dark,20,8,24+ear,7+ear,27+ear,10+ear,24,16)
    l(gold,18,8,23+ear,5+ear)
    if mode in ('tilt','look','pet'):head=head.rotate((12 if mode=='tilt' else 7)*sin(f*pi/7))
    if back:i.alpha_composite(head,(hx-15,hy-14))
    else:i.alpha_composite(border(head,ink),(hx-15,hy-14))
    if back:
        import draw
        draw.d=ImageDraw.Draw(i)
        tail()
    if face==3:i=i.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return border(i,ink)
modes='idle walk run sit down sleep stretch sniff dig bark wag tilt bow jump paw treat drink pet shake look startle'.split()
def sheet(name,fn,rows):
    atlas=Image.new('RGBA',(8*64,4*64*len(rows)))
    for m,mode in enumerate(rows):
        for face in range(4):
            for f in range(8):atlas.paste(fn(mode,f,face),(f*64,(m*4+face)*64))
    atlas.save('public/'+name+'.png')
sheet('bantay',dog,modes)
def child(mode,f,face):
    side=face in (1,3)
    back=face==2
    walk=mode=='walk'
    pet=mode=='pet'
    a=f*pi/4
    b=(int(f>4) if not walk else -round(1.4*cos(a*2)))+int(pet)*7
    darkhair='291e33'
    hair='432739'
    hairlit='643944'
    skin='ffb16c'
    shadow='cf6844'
    red='e83e37'
    redsh='a72635'
    blue='374063'
    i=canvas(64,64)
    for j in (-1,1):
        step=round(6*j*cos(a)) if walk else 0
        x=32+(step if side else 5*j)
        z=54-(round(max(j*sin(a),0)*5) if walk else 0)
        if not side:z+=step//3
        l(shadow,32+j*4,38+b,x,z-3,w=6)
        r(skin,x-2,z-8,x+2,z-5)
        r(milk,x-2,z-5,x+2,z-3)
        e(ink,x-int(side),z-2,4,2)
        r(red if j>0 else redsh,x-3,z-4,x+2,z-2)
        l(shade,x-4,z,x+2,z)
        l(blue,32+j*3,36+b,(32+step//2) if side else x,43+b,w=8)
        l('6383a2',x-3,43+b,x+2,43+b)
    x=32
    y=33+b
    def pack(x):
        e('812e32',x,y-1,7,9)
        r('ffab26',x-6,y-6,x+5,y+6)
        r('ffda57',x-5,y-7,x+4,y)
        r('c7502c',x-5,y+1,x+5,y+2)
        r(milk,x-1,y-1,x+1,y+2)
    r(redsh,24,y-8,40,y+5)
    r(red,24,y-9,38,y+3)
    r('ff6842',25,y-7,29,y+2)
    r(milk,24,y-1,38,y)
    for j in (-1,1):
        u=x+j*9
        if side:u=x+j*2
        v=u+(-11 if pet and side else round(4*j*cos(a)) if side and walk else 0)
        z=y+6-(round(j*cos(a)*4) if not side and walk else 0)
        if pet:z-=4
        l(shadow,u,y-4,v,z,w=5)
        e(skin,v,z,2,3)
        l(redsh,u,y-6,u+(v-u)//2,y,w=6)
        l(red,u,y-6,u+(v-u)//2-1,y-2,w=5)
        if not side:l(gold,32+6*j,y-7,32+6*j,y,w=2)
    if back or side:pack(40 if side else 32)
    x-=int(side)*(2+int(pet)*3)
    y=16+b
    e(darkhair,x,y,12,12)
    e(hair,x,y-2,12,10)
    if not back:
        e(shadow,x,y+3,11,9)
        e(skin,x-1,y+4,10,8)
        r(skin,x-7,y+9,x+5,y+11)
        for j in (-1,1):
            u=x+j*5-int(side)*4
            if pet:l(ink,u-1,y+5,u,y+4,u+1,y+5)
            else:
                r(ink,u-1,y+2,u+1,y+6)
                dot(milk,u-1,y+2)
            l('f57a58',u-2,y+7,u+1,y+7)
        l(dark,x-2-int(side)*4,y+8,x-int(side)*4,y+8)
        e(shadow,x+10,y+5,2,3);e(skin,x+10,y+4,2,2)
        p(hair,x-11,y,x-10,y-8,x+9,y-8,x+10,y+5,x+6,y-2,x+4,y+1,x,y-4,x-6,y+1,x-5,y-3)
    p(hair,x-13,y,x-11,y-6,x-14,y-7,x-8,y-8,x-5,y-12,x+1,y-12,x+4,y-15,x+4,y-12,x+10,y-11,x+9,y-8,x+13,y-5,x+12,y+2,x+9,y-3,x,y-6)
    l(hairlit,x-10,y-5,x-5,y-10,x+1,y-10,w=2)
    l('86504c',x-8,y-6,x-5,y-8)
    l(hairlit,x+6,y-8,x+10,y-5,w=2)
    if face==3:i=i.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return border(i,ink)
sheet('child',child,['idle','walk','pet'])
