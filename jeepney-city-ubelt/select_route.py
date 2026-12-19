import xml.etree.ElementTree as E,math,heapq,collections
R=E.parse('map.osm').getroot()
def point(lat,lon):return [round((float(lon)-120.99084)*107740,1),round((14.60842-float(lat))*110660,1)]
N={e.get('id'):point(e.get('lat'),e.get('lon')) for e in R.findall('node')}
tags=lambda e:{v.get('k'):v.get('v') for v in e.findall('tag')}
HW={'primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified','living_street','service'}
G=collections.defaultdict(list); RN=collections.defaultdict(set); nodes=collections.defaultdict(set)
def inside(p,m=0):return -790-m<=p[0]<=260+m and -360-m<=p[1]<=870+m
ways=[]
for e in R.findall('way'):
 t=tags(e); name=t.get('name',''); ids=[x.get('ref') for x in e.findall('nd') if x.get('ref') in N];ways.append((e.get('id'),t,ids))
 if t.get('highway') not in HW or t.get('motor_vehicle')=='no' or t.get('access') in ['private','no'] or t.get('service') in ['driveway','parking_aisle'] or t.get('bridge')=='yes' and t.get('layer','0')!='0':continue
 for a,b in zip(ids,ids[1:]):
  if not (inside(N[a]) and inside(N[b])):continue
  d=math.dist(N[a],N[b]); q=d*(1 if 'España' in name else 1.09 if t.get('highway') in ('primary','secondary') else 1.24)
  if t.get('oneway')!='-1':G[a].append((b,q,name))
  if t.get('oneway') not in ('yes','-1'):G[b].append((a,q,name))
  RN[name].update([a,b]);nodes[a].add(name);nodes[b].add(name)
def nearest(p, name=None):return min(RN[name] if name else G,key=lambda x:math.dist(p,N[x]))
def path(a,b):
 q=[(0,a)]; seen=set(); D={a:0}; P={}
 while q:
  c,n=heapq.heappop(q)
  if n in seen:continue
  seen.add(n)
  if n==b:break
  for x,d,name in G.get(n,[]):
   if c+d<D.get(x,math.inf): D[x]=c+d;P[x]=(n,name);heapq.heappush(q,(c+d,x))
 if b not in P:raise ValueError((a,b,N[a],N[b]))
 r=[(b,'')];n=b
 while n!=a:
  f,nm=P[n];r.append((f,nm));n=f
 return r[::-1]
def route(ps):
 ids=[nearest(p,n) for p,n in ps]; out=[]
 for a,b in zip(ids,ids[1:]+ids[:1]):
  p=path(a,b);out.extend(p[:-1])
 return [[N[i],name] for i,name in out]
if __name__=='__main__':
 for name, opts in [('Espana',[(p,nodes[i]) for i,p in N.items() if i in RN['España Boulevard'] and len(nodes[i])>1])]:
  print(name,sorted(opts,key=lambda o:o[0][0]))
 for coords in [
 [([-303,345],'España Boulevard'),([204,-145],'España Boulevard'),([221,-143],'España Boulevard'),([-314,333],'España Boulevard')],
 [([-303,345],'España Boulevard'),([204,-145],'España Boulevard'),([221,-143],'España Boulevard'),([-341,474],'Nicanor Reyes Street'),([-402,696],'C. M. Recto Avenue')]]:
  try:
   rr=route(coords); print('LENGTH',sum(math.dist(a[0],b[0]) for a,b in zip(rr,rr[1:]+rr[:1])), 'SEQ',[(p,n) for i,(p,n) in enumerate(rr) if i==0 or n!=rr[i-1][1]]);print(rr[:5])
  except Exception as e: print(e)
