from mesh import *

# Reusable pelvis-rooted rig. Centreline offsets also drive the collision skeleton.
for i,(skin,shirt,pants,hair) in enumerate([
    ('bf754e','ee4935','273457','261c1b'),
    ('df9564','168f96','243a48','332426'),
    ('a96141','ffbf36','923638','40312d'),
    ('cc8056','57449a','203654','24191e')]):
    m=Model()
    w=[1,.94,.96,1.19][i]
    bulk=[1,.91,.97,1.22][i]
    m.bone('pelvis',(0,.926,0))
    m.bone('chest',(0,1.035,0),'pelvis')
    m.bone('head',(0,1.49,.018),'chest')
    def blend(parent,child,t):
        t=smooth(t)
        return {parent:1-t,child:t}
    def torso(x,y,z):
        return blend('pelvis','chest',(y-.92)/.24)
    m.loft([(.79,0,0,.126*w,.092),(.865,0,-.017,.183*w,.137),(.99,0,0,.167*w,.12)],pants,'pelvis')
    def folds(x,y,z,a):
        f=.005*cos(a*11+y*7)+.004*sin(y*51+3*a)
        return x+f*cos(a),y+.005*sin(3*a),z-f*sin(a)
    def jersey(x,y,z):
        if abs(x)>.146*w and z>0 and i==0 or y<.954 or y>1.454 or i==2 and 1.225<y<1.28:
            return rgb('ffedbc')
        return rgb(shirt)*(.96+.04*sin(62*y+34*x))
    m.loft([(.939,0,0,.178*w,.137*bulk),(.972,0,.003,.188*w,.14*bulk),(1.03,0,.008,.173*w,.131*bulk),(1.124,0,.011,.162*w,.12*bulk),(1.295,0,.006,.206*w,.144*bulk),(1.388,0,-.008,.23*w,.119*bulk),(1.424,0,0,.194*w,.095),(1.46,0,0,.088,.075)],jersey,torso,26,2,folds)
    m.loft([(1.397,0,0,.115,.09),(1.49,0,.01,.064,.064),(1.584,0,.019,.069,.074)],skin,lambda x,y,z:blend('chest','head',(y-1.445)/.105))
    # Brow, cheekbones, lower lip and jaw contour.
    face=[(1.51,.03,.088,.029),(1.523,.052,.069,.055),(1.563,.078,.039,.079),(1.607,.09,.025,.098),(1.633,.089,.023,.094),(1.657,.09,.02,.104),(1.71,.084,.012,.097),(1.755,.061,.006,.07),(1.775,.012,0,.02)]
    def cheek(x,y,z,a):
        return x*w**.34,y,z+.006*np.exp(-((y-1.61)*51)**2)*abs(sin(a))
    m.loft([(y,0,z,r*(1+(w-1)*max(0,1.67-y)*6),d) for y,r,z,d in face],skin,'head',24,2,cheek)
    m.loft([(1.581,0,.123,.012,.01),(1.592,0,.129,.019,.017),(1.607,0,.126,.013,.016),(1.65,0,.111,.009,.012)],skin,'head',12)
    m.tube(lambda t:((t-.5)*.068,1.554+(.004,.006,.001,.004)[i]*cos(t*2*pi),.12+.005*sin(t*pi)),lambda t:.002+.003*sin(t*pi),'803c32','head')
    # Variable hairline, crown and temples.
    def crop(t,a):
        low=1.61-.079*sin(a)+.008*cos(5*a+i)
        if i==2:low+=.018
        amp=[.056,.07,.048,.052][i]
        r=cos(t*pi*.5)**.56
        return (.106*w**.34*r*cos(a)+(.019*t if i==1 else 0),
                low+(1.735+amp-low)*(1-(1-t)**1.65)+(.012*cos(6*a)*sin(t*pi) if i==1 else 0),
                .013-.126*r*sin(a))
    m.surface(crop,9,26,hair,'head')
    if i==2:
        m.tube(lambda t:((t-.5)*.063,1.571+.004*sin(t*pi),.124+.002*sin(t*pi)),lambda t:.003+.003*sin(t*pi),hair,'head')
    if i==0:
        m.loft([(1.663,0,.014,.111,.132),(1.688,0,.014,.111,.132)],shirt,'head',26)
    for s in [-1,1]:
        m.oval((s*.091,1.604,.013),(.018,.033,.019),skin,'head')
        m.oval((s*.034,1.628,.112),(.017,.006,.006),'ffe3cc','head')
        m.oval((s*.033,1.628,.118),(.006,.006,.004),'281d1a','head')
        m.tube(lambda t:(s*(.014+.043*t),1.647+(.004,.009,.002,.005)[i]*sin(t*3.4),.124-.023*t*t),lambda t:.004+.002*sin(t*pi),hair,'head')
        k=str(s)
        X=.103*w*s
        A=.219*w*s
        m.bone('thigh'+k,(X,.913,0),'pelvis')
        m.bone('shin'+k,(X,.51,.016),'thigh'+k)
        m.bone('foot'+k,(X,.099,0),'shin'+k)
        m.bone('arm'+k,(A,1.383,0),'chest')
        m.bone('fore'+k,(A,1.079,0),'arm'+k)
        m.bone('hand'+k,(A,.819,.016),'fore'+k)
        def leg(x,y,z):
            return blend('shin'+k,'thigh'+k,(y-.45)/.115) if y<.8 else blend('thigh'+k,'pelvis',(y-.8)/.184)
        m.loft([(y,X,z,r*bulk,d*bulk) for y,z,r,d in [(.067,0,.036,.043),(.128,-.007,.033,.039),(.23,-.011,.044,.057),(.347,-.019,.063,.078),(.441,0,.052,.059),(.51,.012,.061,.068),(.564,.012,.065,.081),(.712,0,.084,.093)]],skin,leg,12)
        m.loft([(y,X,z,r*w,d*bulk) for y,z,r,d in [(.582,0,.096,.099),(.607,0,.096,.099),(.67,0,.093,.111),(.852,-.01,.105,.139),(.954,0,.077,.109)]],lambda x,y,z:rgb('ffebcc' if y<.595 else pants),leg,16,2,folds)
        m.loft([(0,X,.058,.054,.124),(.026,X,.058,.058,.126),(.061,X,.052,.054,.12),(.099,X,.003,.046,.067),(.112,X,0,.045,.052)],lambda x,y,z:rgb('ffedd0' if y<.03 else pants),'foot'+k)
        def arm(x,y,z):
            if y>1.34:return blend('arm'+k,'chest',(.221*w-abs(x))/.114)
            if y<.907:return blend('hand'+k,'fore'+k,(y-.78)/.094)
            return blend('fore'+k,'arm'+k,(y-1.02)/.125)
        m.loft([(y,A+offset*s,z,r*bulk,d*bulk) for y,offset,z,r,d in [(.798,.053,.016,.027,.032),(.87,.053,.005,.029,.034),(.99,.044,-.007,.046,.053),(1.077,.035,-.014,.039,.047),(1.139,.032,-.004,.047,.054),(1.236,.025,.002,.053,.067),(1.325,.017,0,.064,.077),(1.383,0,0,.07,.079),(1.428,-.018,0,.047,.063),(1.439,-.04,0,.014,.03)]],skin,arm)
        if i in [1,3]:
            m.loft([(1.22,A+.029*s,0,.071*bulk,.093*bulk),(1.32,A+.018*s,0,.076*bulk,.097*bulk),(1.385,A,0,.079*bulk,.098*bulk),(1.432,A-.032*s,0,.073*bulk,.09*bulk),(1.448,A-.058*s,0,.047*bulk,.062*bulk)],shirt,arm)
        H=A+s*.053
        m.loft([(.727,H,0,.019,.04),(.765,H,.009,.026,.046),(.808,H,.012,.026,.033),(.828,H,.015,.021,.026)],skin,'hand'+k,10,1)
        for j in range(4):
            z=(j-1.5)*.021
            y=.661+(.016,.002,0,.009)[j]
            m.loft([(y,H-s*.016,z,.006,.007),(y+.025,H-.006*s,z,.01,.009),(.743,H,z,.01,.01)],skin,'hand'+k,7,1)
        m.oval((H-.015*s,.757,.052),(.012,.039,.015),skin,'hand'+k,n=8)
    m.save('runner'+str(i)+('low' if low else ''))
