from PIL import Image,ImageDraw,ImageFilter
from math import sin,cos,pi
def canvas(w,h):
    global im,d
    im=Image.new('RGBA',(w,h))
    d=ImageDraw.Draw(im)
    return im
def c(v):return '#'+v if isinstance(v,str) else v
def p(k,*a):d.polygon(a,fill=c(k))
def l(k,*a,w=1):d.line(a,fill=c(k),width=w)
def r(k,x,y,u,v):d.rectangle((x,y,u,v),fill=c(k))
def e(k,x,y,a,b):d.ellipse((x-a,y-b,x+a,y+b),fill=c(k))
def dot(k,x,y):d.point((x,y),fill=c(k))
def border(i,col):
    o=Image.new('RGBA',i.size,c(col))
    o.putalpha(i.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    o.alpha_composite(i)
    return o
