#!/usr/bin/env python3
"""Sync checked-in inline game adapters. Inline keeps single-file ZIPs and offline workers self-contained."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

BASE=Path(__file__).resolve().parents[1]
CONFIG=json.loads((BASE/'tools/mobile-touch-targets.json').read_bytes())
JS=(BASE/'shared/ronin-mobile-input.js').read_bytes().decode().strip()
SUFFIX='-input2'
START='<!-- ronin-touch:start -->'
END='<!-- ronin-touch:end -->'
CHECK=argparse.ArgumentParser()
CHECK.add_argument('--check',action='store_true')
CHECK.add_argument('--only',nargs='*',help='optional list of top-level games')
OPTS=CHECK.parse_args()
out={}
def read(path):
    return out[path] if path in out else (BASE/path).read_bytes().decode()
def set_(path,value):
    out[path]=value
def suffix(s,revision=SUFFIX): return re.sub(r'-(?:touch1|input[0-9]+)$','',s)+revision

# Include the optional surface handlers only in opted-in builds. Other games
# keep their existing inline scripts, cache versions and content hashes.
def adapter(config):
    feature=r'(?m)(?:^ +)?/\* surface-gestures:start \*/\n?(.*?)(?:^ +)?/\* surface-gestures:end \*/\n?'
    return re.sub(feature,lambda m:m[1] if config.get('protectSurfaceGestures') else '',JS,flags=re.S)

def digest(path): return sha256(read(path).encode()).hexdigest()
def one(rx,t,fn):
    value,n=re.subn(rx,fn,t,count=1,flags=re.M)
    if n!=1: raise ValueError('Missing asset/worker marker: '+rx)
    return value
picked={f:c for f,c in CONFIG.items() if not OPTS.only or f.split('/')[0] in OPTS.only}
if not picked: raise SystemExit('No configured games matched')
for f,c in picked.items():
    t=read(f)
    assert '</script' not in JS.lower()
    block=START+'\n<script type="application/json" id="ronin-touch-config">'+json.dumps(c,separators=(',',':'))+'</script>\n<script>\n'+adapter(c)+'\n</script>\n'+END
    # Keep a real charset declaration in the first 1024 bytes, even in file://
    # and ZIP/itch builds that do not send an HTTP charset.
    t=re.sub(r'\n'+re.escape(START)+r'[\s\S]*?'+re.escape(END)+r'\n?', '',t,count=1)
    charset=r'(?i)<meta\b[^>]*\bcharset\b[^>]*>'
    opening=charset if re.search(charset,t[:1024]) else (
        r'(?i)<head\b[^>]*>' if re.search(r'(?i)<head\b',t) else (
        r'(?i)<html\b[^>]*>' if re.search(r'(?i)<html\b',t) else r'(?i)<!doctype html>'))
    t=one(opening,t,lambda m:m[0]+'\n'+block+'\n')
    # Restore browser zoom outside gameplay, including menus and text fields.
    def viewport(m):
        def unclamp(c):
            props=[p.strip() for p in c[3].split(',')]
            props=[p for p in props if p.split('=')[0].strip().lower() not in ('maximum-scale','user-scalable')]
            return c[1]+c[2]+', '.join(props)+c[2] if len(props)!=len(c[3].split(',')) else c[0]
        return re.sub(r"""(\bcontent\s*=\s*)(["'])(.*?)\2""",unclamp,m[0],flags=re.I|re.S)
    t=re.sub(r'<meta\b[^>]*\bname=["\']?viewport\b[^>]*>',viewport,t,flags=re.I)
    if f.startswith(('jeepney-city-living-city/','jeepney-city-ubelt/')):
        t=one(r'(data-build=")([^"]+)(")',t,lambda m:m[1]+suffix(m[2])+m[3])
    if f=='monsterborn/index.html':
        t=one(r'(name="monsterborn-build" content=")([^"]+)(")',t,lambda m:m[1]+suffix(m[2])+m[3])
    set_(f,t)

worker_versions={
 'roots-of-the-barrio':'CACHE',
 'parramatta-park-25d':'CACHE',
 'ronin-crossroads':'CACHE',
 'run-baboy-run':'CACHE',
 'run-baboy-run-v02-preview':'CACHE',
 'path-of-the-ronin':'CACHE',
 'bantay-and-me':'CACHE',
 'bantay-and-me-scent':'CACHE',
 'claw-kingdom':'CACHE',
 'bible-stories':'CACHE','bloomwater':'version','bubble-reef':'CACHE','crayon-corner':'CACHE',
 'crimson-dragon':'name','cube-quest':'version','detective-pip':'CACHE','eurasian-wolf':'name',
 'greed-and-graves-0.9.1':'cacheName','greed-and-graves-17c':'cacheName','greed-and-graves-18':'cacheName',
 'greed-and-graves-intelligence':'cacheName', 'greed-and-graves-19':'cacheName','guildbound':'CACHE','jeepney-city':'CACHE','jeepney':'CACHE',
 'little-doctor':'CACHE','pandesal':'CACHE','pip-stars':'version','ronin-converter':'cacheName',
 'sari-sari':'CACHE','skyfold-art':'CACHE','skyfold':'CACHE','sunny-isle':'CACHE',
 'through-wild-eyes-25d':'CACHE','through-wild-eyes-anime':'CACHE','through-wild-eyes':'name','through-wild-eyes-beta':'name','wild-parramatta-park':'name',
}
for game in {p.split('/')[0] for p in picked}:
    worker=f'{game}/sw.js' if game!='stillwater' else 'stillwater/index.service.worker.js'
    if not (BASE/worker).exists(): continue
    text=read(worker)
    if game in ('jeepney-city-living-city','jeepney-city-ubelt'):
        text=one(r'(const RELEASE = ")([^"]+)(")',text,lambda m:m[1]+suffix(m[2])+m[3])
        text=one(r'("index\.html"\s*:\s*")[0-9a-f]{64}(")',text,lambda m:m[1]+digest(f'{game}/index.html')+m[2])
        p=f'{game}/build.json'
        b=json.loads(read(p));b['build']=suffix(b['build'])
        changed_files=['index.html']+(['game.js','style.css'] if game=='jeepney-city-ubelt' else [])
        for f in changed_files:
            content=read(f'{game}/{f}').encode();h=sha256(content).hexdigest()
            if isinstance(b['assets'][f],dict):b['assets'][f].update(sha256=h,bytes=len(content))
            else:b['assets'][f]=h
            text=one(r'("'+re.escape(f)+r'"\s*:\s*")[0-9a-f]{64}(")',text,lambda m:m[1]+h+m[2])
        set_(p,json.dumps(b,indent=2)+'\n')
    elif game=='tideborn':
        text=one(r'(^\}\)\(")([^"]+)(")',text,lambda m:m[1]+suffix(m[2])+m[3])
        text=one(r'("index\.html"\s*:\s*")[0-9a-f]{64}(")',text,lambda m:m[1]+digest(f'{game}/index.html')+m[2])
    elif game in ('through-wild-eyes-v3','through-wild-eyes-definitive','through-wild-eyes-visual-overhaul','through-wild-eyes-powerhouse','parramatta-park-v3'):
        # Keep BUILD unchanged: original JS modules import each other with this ID.
        # Give the page-update cache a new revision without breaking offline imports.
        text=re.sub(r"(\|\|\s*')dev-touch1(')",r"\1dev\2",text,count=1)
        text=one(r"(const CACHE = '[^']+' \+ BUILD)(?: \+ '-(?:touch1|input2)')?(;)",text,lambda m:m[1]+" + '"+SUFFIX+"'"+m[2])
    elif game=='embervault':
        text=one(r"(caches\.open\(')(embervault-[^']+)(')",text,lambda m:m[1]+suffix(m[2])+m[3])
        text=re.sub(r"caches\.open\('(embervault-[^']+)'\)",lambda m:"caches.open('"+suffix(m[1])+"')",text)
    elif game=='parramatta-park-v2':
        text=one(r'(cacheName\s*=\s*prefix\s*\+\s*")([^"]+)(")',text,lambda m:m[1]+suffix(m[2])+m[3])
    elif game in ('bush-guardians','bush-guardians-v3'):
        text=one(r"(version=prefix\+')([^']+)(')",text,lambda m:m[1]+suffix(m[2],'-input4')+m[3])
    elif game=='monsterborn':
        text=one(r"(const VERSION\s*=\s*PREFIX\s*\+\s*')([^']+)(')",text,lambda m:m[1]+suffix(m[2])+m[3])
    elif game=='stillwater':
        text=one(r"(const CACHE_VERSION\s*=\s*')([^']+)(')",text,lambda m:m[1]+suffix(m[2])+m[3])
    elif game in ('unicorn-mysteries-preview','little-giants'):
        # The preview precaches its full release. Refresh it when any input changes.
        assets=sorted(p for p in (BASE/game).rglob('*') if p.is_file() and p.name!='sw.js')
        content=sha256()
        if game=='little-giants':
            # The park loader keys requests with the shared manifest's build.
            park=json.loads((BASE/'parramatta-park-v3/data/manifest.json').read_bytes())['build']
            text=re.sub(r'(\?v=)[0-9a-f]+(?=")',lambda m:m[1]+park,text)
            content.update(park.encode())
        for asset in assets:
            path=asset.relative_to(BASE).as_posix()
            content.update(path.encode()+b'\0')
            content.update(read(path).encode() if path in out else asset.read_bytes())
        text=one(r'(version=")[^"]+(")',text,lambda m:m[1]+content.hexdigest()[:14]+SUFFIX+m[2])
    elif game in worker_versions:
        k=worker_versions[game]
        text=one(r'(\b'+k+r'''\s*=\s*['"])([^'"]+)(['"])''',text,lambda m:m[1]+suffix(m[2])+m[3])
    else:
        raise ValueError('Missing worker version rule: '+worker)
    # Keep similarly named games' offline caches when these workers activate.
    if game=='jeepney' and 'startsWith("jeepney-city-")' not in text:
        text=one(r'([a-z]\.startsWith\(PREFIX\))',text,lambda m:m[1]+'&&!'+m[1][0]+'.startsWith("jeepney-city-")')
    if game=='skyfold' and 'startsWith("skyfold-art-")' not in text:
        text=one(r'([a-z]\.startsWith\(PREFIX\))',text,lambda m:m[1]+' && !'+m[1][0]+'.startsWith("skyfold-art-")')
    set_(worker,text)

if 'guildbound/party/index.html' in picked:
    p='guildbound/party/sw.js'
    set_(p,one(r'(key=prefix\+")([^"]+)(")',read(p),lambda m:m[1]+suffix(m[2])+m[3]))

changed=[]
for path,t in sorted(out.items()):
    f=BASE/path;raw=t.encode()
    if f.read_bytes()==raw:continue
    changed.append(path)
    if not OPTS.check:f.write_bytes(raw)
if OPTS.check and changed:raise SystemExit('Generated touch assets out of date: '+', '.join(changed))
print(f'{len(picked)} playable entry points; {len(changed)} files to sync')
