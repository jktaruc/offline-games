"""Startup and recovery on a loopback copy. Optional TWE_SHOTS writes review JPEGs."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
url = "http://localhost:3000/through-wild-eyes/"
key = "through-wild-eyes.v2"
shots = os.getenv("TWE_SHOTS")
errors = []


def capture(page, name):
    if shots:
        out = Path(shots)
        out.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out / f"{engine}-{name}.jpg"), quality=86, scale="css")


def profile(browser):
    page = browser.new_context(
        is_mobile=True, has_touch=True, viewport=dict(width=390, height=844),
        device_scale_factor=1, service_workers="block",
    ).new_page()
    page.set_default_timeout(60000)
    page.on("pageerror", lambda e: errors.append(e.stack or str(e)))
    return page


def failure(page, reason):
    page.wait_for_selector("#error")
    assert page.get_attribute("#error", "data-reason") == reason, page.inner_text("#error")
    assert page.inner_text("#ok") == "Retry" and page.is_visible("#low")
    assert page.is_hidden("#loading") and page.is_visible("#error a")
    print(reason, page.inner_text("#error h2"))


def recover(page, button):
    with page.expect_navigation():
        page.tap(button)
    page.wait_for_selector("#hud[data-state=Swimming],#error")
    assert page.is_hidden("#error"), page.inner_text("#diagnostic")
    assert page.evaluate("active && !failed && !sessionStorage.getItem(restartKey)")


def boot_cases(browser):
    for file in ["game.js", "progression.js", "startup.js", "flight.css"]:
        p = profile(browser)
        p.route("**/" + file, lambda route: route.abort())
        p.goto(url)
        p.wait_for_selector("#boot button")
        assert file in p.inner_text("#boot p") and p.is_hidden("#menu")
        if file == "game.js":
            capture(p, "bootstrap")
            p.unroute("**/" + file)
            with p.expect_navigation():
                p.tap("#boot button")
            p.wait_for_selector("#cockatoo")
        p.context.close()
    print("Menu resource failures and Retry PASS")


def timeouts(browser):
    # Leave one request outstanding for the actual production deadline.
    for file in ("game.js", "duck.js"):
        p = profile(browser)
        stalled = []
        p.route("**/" + file, lambda route: stalled.append(route))
        p.goto(url, wait_until="domcontentloaded")
        if file == "game.js":
            p.wait_for_selector("#boot button")
            assert "took too long" in p.inner_text("#boot")
        else:
            p.tap("#duck")
            p.wait_for_function("document.querySelector('progress').value>0")
            failure(p, "timeout")
            assert "duck.js" in p.text_content("#diagnostic")
        assert stalled
        stalled[0].abort()
        p.context.close()
    print("Menu and asset deadlines PASS")


def failures(browser):
    p = profile(browser)
    p.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...opts){
        return type.startsWith("webgl") ? null : get.call(this,type,...opts)
      }""")
    p.goto(url)
    p.tap("#fox")
    failure(p, "no-context")
    capture(p, "no-webgl")
    with p.expect_navigation():
        p.tap("#low")
    failure(p, "no-context")
    assert p.input_value("#quality") == "0"
    assert p.evaluate("sessionStorage.getItem(restartKey)===null")
    p.context.close()

    p = profile(browser)
    p.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...opts){
        if (type==="webgl2") return null;
        const gl=get.call(this,type,...opts);
        if(type==="webgl" && gl) gl.getExtension=()=>null;
        return gl;
      }""")
    p.goto(url)
    p.tap("#cockatoo")
    failure(p, "unsupported")
    assert "ANGLE_instanced_arrays" in p.text_content("#diagnostic")
    assert "OES_element_index_uint" in p.text_content("#diagnostic")
    p.context.close()

    for file, reason, body in [
        ("relief.bin", "asset", b"short"),
        ("motion.js", "asset", b"/* incomplete */"),
        ("habitat.js", "renderer", b'function habitat(){throw Error("Renderer failed")}'),
    ]:
        p = profile(browser)
        p.route("**/" + file, lambda r: r.fulfill(body=body, content_type="application/javascript"))
        p.goto(url)
        p.tap("#duck")
        failure(p, reason)
        assert p.evaluate("key=>localStorage.getItem(key)===null", key)
        if reason == "asset":
            assert file in p.text_content("#diagnostic")
        if file != "motion.js":
            p.unroute("**/" + file)
            capture(p, reason)
            recover(p, "#ok" if reason == "asset" else "#low")
            assert p.evaluate("loadedQuality") == (1 if reason == "asset" else 0)
        p.context.close()
    print("Asset retry and renderer Low restart PASS")


def loss(browser):
    p = profile(browser)
    p.on("console",lambda msg: errors.append(msg.text) if msg.type=="error" else None)
    p.goto(url)
    p.tap("#duck")
    p.wait_for_selector("#hud[data-state=Swimming]")
    p.tap("#cue")
    p.wait_for_function("guide.escorting && book.duck.meals===1")
    p.keyboard.down("w")
    p.wait_for_function("book.duck.swim > 0.1")
    p.keyboard.up("w")
    real = p.evaluate("""()=>{
      window.ext=park.renderer.getContext().getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      else world.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
      return !!ext;
    }""")
    failure(p, "context-lost")
    assert p.evaluate("""()=>{const saved=JSON.parse(localStorage.getItem(prefKey));
      return !active && saved.progression.duck.meals===1 &&
        saved.progression.duck.swim===book.duck.swim && book.duck.swim>0}""")
    assert p.is_visible("#recoveryStatus") and "Progress saved" in p.inner_text("#recoveryStatus")
    capture(p, "interrupted")
    p.evaluate("""()=>{if(ext) ext.restoreContext();
       else world.dispatchEvent(new Event('webglcontextrestored'))}""")
    p.wait_for_function("document.getElementById('ok').textContent==='Resume'")
    p.tap("#ok")
    p.wait_for_function("active && !failed && park.renderer.info.render.frame>2")
    assert p.evaluate("guide.escorting && book.duck.meals===1")
    capture(p, "resumed")
    print("WebGL_lose_context" if real else "Synthetic loss", "and in-place family resume PASS")

    p.tap("#pause")
    p.evaluate("world.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
    failure(p, "context-lost")
    p.evaluate("world.dispatchEvent(new Event('webglcontextrestored'))")
    p.tap("#ok")
    assert p.is_visible("#paused")
    p.tap("#ok")
    p.evaluate("world.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
    recover(p, "#low")
    assert p.evaluate("book.duck.meals===1 && book.duck.swim>0 && loadedQuality===0")
    print("Pause and checkpoint reload PASS")

    # A second tab can save a newer family achievement while this session runs.
    other = p.context.new_page()
    other.goto(url)
    other.wait_for_selector("#duck")
    newer = other.evaluate("""()=>{
        book.duck.family = true;
        save();
        return localStorage.getItem(prefKey);
    }""")
    assert other.evaluate("JSON.parse(localStorage.getItem(prefKey)).progression.duck.family")
    p.bring_to_front()
    p.evaluate("world.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
    failure(p, "context-lost")
    assert p.is_visible("#recoveryExport") and "Could not save" in p.inner_text("#recoveryStatus")
    assert p.evaluate("localStorage.getItem(prefKey)") == newer
    if engine == "chromium":
        with p.expect_download() as event:
            p.tap("#recoveryExport")
        backup = event.value.path().read_text()
        assert p.evaluate("raw=>readBackup(raw).progression.duck.meals", backup) == 1
    other.close()
    p.context.close()
    print("Stale recovery did not overwrite a newer family achievement PASS")


def protected_saves(browser):
    p = profile(browser)
    p.goto(url)
    for existing in ['{"version":3}', '{broken']:
        p.evaluate("raw => localStorage.setItem(prefKey,raw)", existing)
        p.reload()
        p.tap("#roam")
        assert p.evaluate("localStorage.getItem(prefKey)") == existing
    p.context.close()
    print("Future and malformed save protection PASS")


with sync_playwright() as api:
    browser = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    print(engine, browser.version)
    if "--loss-only" not in sys.argv:
        boot_cases(browser)
        failures(browser)
        protected_saves(browser)
        if engine == "chromium":
            timeouts(browser)
    loss(browser)
    assert not errors, errors
    print(engine, "PASS")
    browser.close()
