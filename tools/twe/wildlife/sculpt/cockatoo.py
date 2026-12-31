# Executed in sculpt.py so that the exact same paint channels and weights
# are used for feather roots and the surface beneath them.
rings=[(-.15,.032,.006,.005),(-.127,.025,.049,.049),(-.10,.016,.067,.068),
       (-.065,.006,.080,.083),(-.022,-.004,.084,.091),(.019,-.008,.081,.086),
       (.061,-.005,.072,.074),(.100,.001,.059,.058),(.132,.006,.043,.043),
       (.160,.008,.024,.025),(.18,.005,.002,.003)]

def plumage(t,a,depth=0):
    z,y,w,r=contour(rings,t)
    x,h=cos(a),sin(a)
    flank=gauss(t,.595,.124)*gauss(h,-.46,.33)
    breast=gauss(t,.346,.206)*max(0,-h)
    w+=.006*flank+.002*breast
    r+=.002*flank+.006*breast*(1-.54*gauss(x,0,.18))+.002*gauss(t,.29,.09)*max(h,0)
    return (x*(w+depth),y+h*(r+depth),z),361+h*148+17*cos(16*t+3*a),331+263*t+13*sin(3*a),1.048-.19*t+.083*h,.125,(.96,.94,.89)

patch(42,42,lambda t,u:plumage(t,tau*u))

# Interleave short, rounded throat feathers with longer flank feathers.
# Distribute azimuths uniformly even for reduced draw ranges.
for i in range(240):
    row=i%10
    a=(i//10+(row%2)*.5)*tau/24+.026*sin(4.7*i)
    t0=.115+.065*row+rng.uniform(-.011,.011)
    length=rng.uniform(.092,.119)+.018*row/9
    sweep=-.037*cos(a)+rng.uniform(-.019,.019)
    width=rng.uniform(.148,.195)
    lift=rng.uniform(.0024,.0039)
    tone=rng.uniform(.975,1.032)
    def feather(t,u):
        side=2*u-1
        phi=a+t*sweep+width*side*math.sqrt(1-.985*t**3)
        depth=-.0009+lift*t+.0018*sin(pi*t)*(1-.59*abs(side))
        p,U,V,k,kind,tint=plumage(t0+t*length,phi,depth)
        return p,U,V,k*tone*(.86+.15*t+.04*sin(u*pi)),kind,tint
    patch(5,2,feather)
