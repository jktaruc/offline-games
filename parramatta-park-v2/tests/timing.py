"""Cold synthetic Chromium lab sample. CPU WebGL is not an iPhone proxy."""

import os
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    browser = api.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
    )
    page = browser.new_page(has_touch=True, is_mobile=True, viewport={"width": 390, "height": 844})
    cdp = page.context.new_cdp_session(page)
    cdp.send("Network.enable")
    cdp.send(
        "Network.emulateNetworkConditions",
        dict(offline=False, latency=80, downloadThroughput=1250000, uploadThroughput=250000),
    )
    page.add_init_script("""new MutationObserver(()=>{
      if(document.body?.dataset.ready && !window.measurements){
        window.measurements=[performance.now()];
        function frame(){
          measurements.push(performance.now());
          if(measurements.length<8)requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }
    }).observe(document,{attributes:true,subtree:true,attributeFilter:['data-ready']})""")
    page.set_default_timeout(120000)
    page.goto("http://127.0.0.1:3000/parramatta-park-v2/?view=path")
    page.wait_for_function("window.measurements?.length===8")
    t = page.evaluate("measurements")
    print("Submission timestamps (ms)", t, "short RAF rate", 6000 / (t[-1] - t[1]))
    print(
        "Completed resource bytes by ready flag, excluding worker and document",
        page.evaluate(
            "performance.getEntriesByType('resource').filter(r=>r.responseEnd<=measurements[0]).reduce((s,r)=>s+r.encodedBodySize,0)"
        ),
    )
    browser.close()
