"""Cold Medium touch sample. Use fresh contexts. Measure simulated networking separately from local suite."""

from playwright.sync_api import sync_playwright
import os, sys

with sync_playwright() as api:
    browser = api.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
    )
    page = browser.new_page(
        is_mobile=True,
        has_touch=True,
        viewport=dict(width=390, height=844),
        device_scale_factor=3,
        service_workers="block",
    )
    page.set_default_timeout(85000)
    session = page.context.new_cdp_session(page)
    session.send("Network.enable")
    session.send("Network.setCacheDisabled", {"cacheDisabled": True})
    session.send(
        "Network.emulateNetworkConditions",
        dict(
            offline=False,
            latency=80,
            downloadThroughput=1250000,
            uploadThroughput=250000,
        ),
    )
    page.add_init_script("""addEventListener("DOMContentLoaded",()=>{
        const hud=document.querySelector('#hud');
        new MutationObserver(()=>{
            if (!window.firstHUD && hud.dataset.state) window.firstHUD=performance.now();
        }).observe(hud,{attributes:true});
    });""")
    page.goto("http://localhost:3000/through-wild-eyes/", wait_until="domcontentloaded")
    animal = "duck" if "--duck" in sys.argv else "cockatoo" if "--pip" in sys.argv else "fox"
    page.locator("#" + animal).tap()
    page.wait_for_function("window.firstHUD>0")
    print(
        page.evaluate("""async()=>{
        const times=[];
        for(let i=0;i<11;i++)times.push(await new Promise(requestAnimationFrame));
        const canvas=park.renderer.domElement;
        return {quality:loadedQuality, buffer:[canvas.width,canvas.height],
          calls:park.renderer.info.render.calls,triangles:park.renderer.info.render.triangles,
          firstHUDms:Math.round(firstHUD), shortHz:10000/(times[10]-times[0]),
          bodyBytes:performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0)};
    }""")
    )
    if animal == "cockatoo":
        page.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
    page.locator("#flap").tap()
    page.wait_for_selector("#hud[data-state=Gliding]")
    print("Flight input OK")
    browser.close()
