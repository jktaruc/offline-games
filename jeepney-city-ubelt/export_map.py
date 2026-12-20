"""Export geographic gameplay data from OpenStreetMap API XML (ODbL)."""
from select_route import *
import json,pathlib,re,sys
D=pathlib.Path(sys.argv[1]); bbox=R.find('bounds').attrib
A=([-303,345],'España Boulevard');B=([222,-143],'España Boulevard');C=([-269,297],'España Boulevard');D1=([-402,696],'C. M. Recto Avenue');E1=([-553,610],'C. M. Recto Avenue')
a=route((A,B,C));b=route((A,B,C,D1,E1))
bounds=[-1040,420,-540,1110]
def inside(p,m=0):return bounds[0]-m<=p[0]<=bounds[1]+m and bounds[2]-m<=p[1]<=bounds[3]+m
local=route((([90.3,-20.6],'España Boulevard'),([202.9,100.4],'S. H. Loyola Street'),
 ([-88.7,372.7],'S. H. Loyola Street'),([-199.8,252.1],'G. Tolentino Street')))
roads=[];footprints=[];rail=[];greens=[]; barriers=[]; heritage={}
def squash(s):
 a=[]
 for p in s:
  if not a or math.dist(a[-1],p)>.1:a.append(p)
 return a
def area(ps):return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(ps,ps[1:]+ps[:1])))/2
for ident,t,ids in ways:
 ps=squash([N[i] for i in ids]);name=t.get('name','')
 h=t.get('highway',''); lanes=t.get('lanes','')
 if len(ps)<2:continue
 if h in HW and t.get('access') not in ('private','no') and t.get('motor_vehicle')!='no' and t.get('service') not in ('driveway','parking_aisle') and t.get('area')!='yes':
  ok=any(inside(p,50) for p in ps)
  if not ok:continue
  major=h in ('primary','secondary')
  w=(10.4 if major else 7 if h in ('tertiary','primary_link','secondary_link') else 5.7)
  if lanes.isdigit(): w=max(w if major else 5.7,min(17,int(lanes)*3.25+.5))
  if name in ('España Boulevard','Lerma Street','A. H. Lacson Avenue','C. M. Recto Avenue','Nicanor Reyes Street'):w=max(w,11.9)
  # Allow turning clearance for a full-length jeep while preserving OSM street alignments.
  # Prefer a mapped lane count, but keep missing widths explicit approximations.
  if name in ('Dapitan Street','Legarda Street','Mendiola Street'):w=max(w,8.8)
  if name in ('Florentino Cayco Street','S. H. Loyola Street','G. Tolentino Street'):w=max(w,9.2)
  roads.append([name,h,round(w,2),ps,int(lanes) if lanes.isdigit() else 0,t.get('oneway') in ('yes','-1')])
 # Reuse the tagged Jersey barriers that form the España median; omit nearby turn lanes and unrelated barriers.
 if ident == '604094387' and t.get('barrier')=='jersey_barrier':
  barriers.append(ps)
 if t.get('railway') in ('subway','light_rail','monorail','rail') and t.get('bridge')=='viaduct' and any(inside(p,60) for p in ps):
  rail.append([ps,1 if t.get('layer')=='1' else 2])
 if len(ps)<4 or ps[0]!=ps[-1] or any(not inside(p,65) for p in ps) or area(ps)<21:continue
 ps=ps[:-1]; x=sum(p[0] for p in ps)/len(ps);z=sum(p[1] for p in ps)/len(ps)
 if ident in ('353786663','34366389','34366381','179246611','119985346','18585108'):
  heritage[ident]=ps
  continue
 if 'building' in t and all(math.dist([x,z],m)>r for m,r in [([-180,-205],53),([-1,-1],13)]):
  h=t.get('height','');lv=t.get('building:levels','')
  ht=float(h) if re.fullmatch(r'\d+(\.\d+)?',h) else float(lv)*3.25 if re.fullmatch(r'\d+(\.\d+)?',lv) else 5.3+int(ident)%7*1.25
  footprints.append([round(max(3,min(80,ht)),1),int(ident)%12,ps])
 if t.get('leisure') in ('park','garden','pitch') or t.get('landuse')=='grass':greens.append(ps)
def mark_nodes():
 result=[]
 for e in R.findall('node'):
  t=tags(e);p=N[e.get('id')]
  if not inside(p) or t.get('highway')!='crossing' or t.get('crossing') in ('no','unmarked'):continue
  if t.get('crossing') in ('traffic_signals','zebra','marked') or t.get('crossing:markings') in ('yes','zebra','lines'):
   if all(math.dist(p,q)>5 for q in result):result.append(p)
 return result
station_ids={'179240108':'Recto','28788659':'Legarda'}
stations=[]
for i,t,refs in ways:
 if i in station_ids:
  row=squash([N[n] for n in refs])
  if len(row)>3 and row[-1]==row[0]:row=row[:-1]
  stations.append([station_ids[i],row])
assert {x[0] for x in stations}==set(station_ids.values())
peace=next(squash([N[n] for n in refs]) for i,t,refs in ways if i=='595356825')
data={'bounds':bounds,'stations':stations,'peaceArch':peace,'crossings':mark_nodes(),'origin':[14.60842,120.99084],
 'roads':roads,'footprints':footprints,'greens':greens,'rail':rail,'barriers':barriers,'heritage':heritage,'paths':[a,b,local],
 'landmarks':[
  ['Arch of the Centuries',point(14.60843,120.99083)],
  ['UST Main Building',point(14.61028,120.98917)],
  ['FEU · Morayta',point(14.60422,120.98717)],
  ['University of the East · Recto',[-117,762]]],
 'source':{'attribution':'© OpenStreetMap contributors','license':'https://www.openstreetmap.org/copyright','retrieved':'2026-12-20','bbox':bbox,'source':'https://api.openstreetmap.org/api/0.6/map','processing':'Local metre projection; adjacent extracts merged with the previous University Belt extract. Lane widths are estimated from OSM lane counts and street classes, not field measurements. Marked crossings and station footprints are mapped; architecture and game boarding zones are approximate.'}}
assert len(roads)>200 and len(footprints)>1000 and len(rail)>2
s=json.dumps(data,separators=(',',':'),ensure_ascii=False)
(D/'ubelt-map.json').write_text(s)
(D/'ubelt-map.js').write_text('window.UBELT_MAP='+s+';\n')
print(len(roads),len(footprints),len(rail),len(a),len(b),len(s))
