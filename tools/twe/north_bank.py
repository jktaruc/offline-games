"""Bake the northern riverfront from a local OSM 0.6 map XML. No network at runtime.
Input https://api.openstreetmap.org/api/0.6/map?bbox=150.998,-33.814,151.008,-33.805
© OpenStreetMap contributors, ODbL. Requires Python 3 and Shapely 2.
"""
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from shapely import LineString, Polygon, Point, box, get_parts

ROOT = Path(__file__).resolve().parents[2]
DISTRICT = ROOT / 'shared/ronin-parramatta'
ref = json.JSONDecoder().raw_decode((DISTRICT / 'riverfront-data.js').read_text().split('export default ')[1])[0]
park = json.loads((ROOT / 'parramatta-park-v3/data/features.json').read_text())
used = {r[0] for r in ref['buildings']} | {b['id'] for b in park['buildings']}
streets = {r[0] for r in ref['paths']} | {b['id'] for b in park['paths']}
src = ET.parse(sys.argv[1]).getroot()
def project(n):
    return [round((float(n.get('lon'))-150.995)*111320*math.cos(math.radians(33.81)),1),
            round((-float(n.get('lat'))-33.81)*110950,1)]
nodes = {int(n.get('id')):project(n) for n in src.findall('node')}
def tags(n):
    return {c.get('k'):c.get('v') for c in n.findall('tag')}
ways = {int(n.get('id')):(tags(n),[nodes[int(c.get('ref'))] for c in n.findall('nd')]) for n in src.findall('way')}
# Centre of the two surveyed carriageways. The road terminates at O'Connell.
border = [[617.8,-197.2],[695,-187.1],[765,-176],[815,-168.1],[864,-161],[964,-147.4],[1108,-128.5],[1225,-110.5]]
district = Polygon(border+[[1225,112],[1140,79],[1096,53],[1010,68],[919,41],[855,28],[767,43],[692,63],[624,66],[556,74],[508,47],[337,5],[307,-160],[372,-373],[537,-387]])
# Service courts and footways around the arena. Public paths inside the
# cathedral and gardens are drawn with the dedicated landmark geometry.
square = Polygon(ways[562339073][1])
cathedral = Polygon([[740,-165],[799,-155],[779,-83],[749,-91],[759,-128],[731,-137]])
bowl = Polygon(ways[683932191][1])
walkable = district.difference(square.buffer(.8)).difference(cathedral).difference(bowl.buffer(1.6))
out = dict(border=border,buildings=[],roads=[],paths=[],tracks=[],lots=[],trees=[])
for kind,key in [('stadium',683932191),('pitch',683932190),('square',562339073),('cathedral',955227002)]:
    out[kind]=ways[key][1][:-1]
def coords(seq):
    return [[round(a,1),round(b,1)] for a,b in seq]
def add_lines(name,k,style,geom):
    for part in get_parts(geom):
        if part.geom_type=='LineString' and part.length>1.5:
            out[name].append([k,style,coords(part.simplify(.23).coords)])
for i,(t,p) in sorted(ways.items()):
    if len(p)<2:continue
    line=LineString(p)
    if not district.buffer(10).intersects(line):continue
    if 'building' in t and i not in used|{955227002,914277256,562339074,1560138897,1560138895,1234162107,1234162108,919867245,919867246}:
        if p[0]!=p[-1] or len(p)<4:continue
        poly=Polygon(p).buffer(0)
        if poly.area<40 or not district.contains(poly.centroid) or poly.intersects(bowl):continue
        if not poly.geom_type=='Polygon':continue
        if poly.centroid.x<550 or poly.centroid.y>60:continue
        levels=t.get('building:levels','').split(';')[0]
        height=t.get('height','').rstrip(' m')
        h=float(height) if height.replace('.','',1).isdigit() else 3.1*(int(levels) if levels.isdigit() else (1 if poly.area<260 else 2))+1.4
        if i==955273570:h=11
        out['buildings'].append([i,round(h,1),coords(poly.simplify(.23).exterior.coords[:-1])])
    if t.get('amenity')=='parking' and p[0]==p[-1] and len(p)>3 and min(x for x,z in p)<601:
        for poly in get_parts(Polygon(p).buffer(0).intersection(walkable)):
            if poly.geom_type=='Polygon' and poly.area>400:
                out['lots'].append([i,coords(poly.simplify(.6).exterior.coords[:-1])])
    if t.get('railway')=='light_rail' and not t.get('disused'):
        add_lines('tracks',i,1,line.intersection(district).intersection(box(905,-175,990,24)))
    if i in streets or t.get('bridge')=='yes' or t.get('tunnel')=='yes':continue
    hw=t.get('highway')
    if hw in ['primary','secondary','tertiary','residential','unclassified','living_street','service']:
        if t.get('name')=='Victoria Road':continue
        if hw=='service' and (t.get('service') in ('parking_aisle','driveway') or line.length<20):continue
        width={'primary':8.7,'tertiary':10,'service':4.4}.get(hw,7)
        add_lines('roads',i,width,line.intersection(district if hw!='service' else walkable))
    if hw in ['footway','pedestrian','cycleway','path'] and t.get('footway')!='crossing' and not t.get('area') and i not in {314333220,562339075}:
        if line.length<14:continue
        add_lines('paths',i,3 if hw in ['pedestrian','cycleway'] else 1.8,line.intersection(walkable))
for n in src.findall('node'):
    if tags(n).get('natural')!='tree':continue
    p=project(n)
    if walkable.contains(Point(p)):out['trees'].append(p)
head = """// Local metres. Derived from © OpenStreetMap contributors, ODbL 1.0.
// https://www.openstreetmap.org/copyright · Regenerate with tools/twe/north_bank.py.
// Heights without survey tags are estimates. Never request map tiles at runtime.
export default """
text=json.dumps(out,separators=(',',':')).replace('],"','],\n"').replace(']],[' ,']],\n[')
(DISTRICT/'north-data.js').write_text(head+text+';\n')
print({k:len(v) for k,v in out.items()})
