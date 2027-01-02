"""Check the direct launch sound prompt on a phone and tablet without a gesture.

Serve an extracted candidate on loopback first. Invoke this script with its
edition URL, e.g. http://127.0.0.1:8796/through-wild-eyes-visual-overhaul/
and a new evidence directory. The paused scene is a geometry test only.
"""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

SIZES = [(390, 700), (320, 548), (360, 640), (390, 844), (560, 880),
         (600, 950), (768, 1024), (1024, 768), (568, 320), (667, 375), (844, 390)]
ROUTES = {'pip': 'mode=story&species=cockatoo&adventure=lostFeather',
          'night': 'mode=river&species=flyingfox'}

MEASURE = """()=>{
  const bounds=id=>{
    const r=document.getElementById(id).getBoundingClientRect();
    return [r.left,r.top,r.right,r.bottom].map(Math.round);
  };
  const [l,t,r,b]=bounds('enableSound');
  const boxes=Object.fromEntries(['obj','status','topR','tb2','spoken'].map(id=>[id,bounds(id)]));
  const hit=Object.keys(boxes).filter(id=>{
    const [x,y,a,c]=boxes[id];
    return l<a && x<r && y<b && t<c;
  });
  const fits=l>=0 && t>=0 && r<=innerWidth && b<=innerHeight && b-t>=44 && r-l>=44;
  return {button:[l,t,r,b],boxes,hit,fits};
}"""


def check(browser, options):
    context = browser.new_context(viewport={'width':390, 'height':700}, is_mobile=True,
                                  has_touch=True, device_scale_factor=1, service_workers='block')
    page = context.new_page()
    page.set_default_timeout(240000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(options.url.rstrip('/')+'/?q=low&'+ROUTES[options.story]+'&autostart=1',
              wait_until='domcontentloaded')
    page.locator('#objHead').filter(has_text='Meet Pip' if options.story=='pip' else 'Leave the colony').wait_for()
    page.evaluate('window.__twe.renderer.setAnimationLoop(null)')
    print(options.story, page.evaluate('TWE.build'), flush=True)
    for w,h in SIZES:
        page.set_viewport_size(dict(width=w,height=h))
        page.evaluate('()=>{const g=window.__twe;g.hud.acc=1;g.hud.update(.1);}')
        page.wait_for_timeout(230)
        data = page.evaluate(MEASURE)
        print(w,h,data,flush=True)
        assert data['fits'] and not data['hit'], data
        if (w,h) in {(320,548), (360,640), (390,700), (768,1024), (844,390)}:
            page.evaluate('()=>{const g=window.__twe;g.hud.acc=1;g.frame();}')
            page.wait_for_timeout(400)
            page.screenshot(path=options.output/f'{options.story}-{w}.png')
    page.locator('#enableSound').tap()
    page.locator('#enableSound').wait_for(state='hidden',timeout=30000)
    assert not errors, errors
    print('PASS sound activation and control clearance')
    context.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('output', type=Path)
    parser.add_argument('--story', choices=list(ROUTES), default='pip')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1','::1'):
        parser.error('Use a loopback rehearsal server')
    args.output.mkdir(parents=True,exist_ok=False)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('TWE_CHROMIUM'),
                    args=['--enable-unsafe-swiftshader','--use-angle=swiftshader',
                          '--disable-gpu-compositing','--autoplay-policy=user-gesture-required'])
        try:
            check(browser,args)
        finally:
            browser.close()
