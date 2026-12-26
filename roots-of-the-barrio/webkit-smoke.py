"""Production WebKitGTK smoke test. Run on a display or with xvfb-run.
Requires Python 3, PyGObject, GTK 3 and WebKit2 4.1. No game dependencies.
GTK has no iOS digitizer. Two synthetic DOM contacts exercise the Ronin binder.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
import sys
import time

import gi
gi.require_version('Gtk', '3.0')
gi.require_version('WebKit2', '4.1')
from gi.repository import GLib, Gtk, Gdk, WebKit2

profiling = sys.argv[1:2] == ['--profile']
# An optional repository root lets the same WebKit probe sample an archived build.
repository = Path(sys.argv[2]).resolve() if profiling and len(sys.argv)>2 else Path(__file__).resolve().parent.parent

class GameFiles(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(repository), **kwargs)

    def log_message(self, *args):
        pass

def wait_until(predicate, seconds=12):
    limit = time.monotonic() + seconds
    loop = GLib.MainContext.default()
    while not predicate():
        if time.monotonic() > limit:
            raise TimeoutError('WebKit did not reach expected game state')
        loop.iteration(False)
        time.sleep(.004)

def js(expression):
    answers = []
    def read(view, result):
        try:
            answers.append(json.loads(view.evaluate_javascript_finish(result).to_string()))
        except Exception as error:
            answers.append(error)
    view.evaluate_javascript('JSON.stringify((' + expression + ') ?? null)', -1, None, None, None, read)
    wait_until(lambda: answers)
    if isinstance(answers[0], Exception):
        raise RuntimeError(expression) from answers[0]
    return answers[0]

def expect(condition):
    try:
        wait_until(lambda: js(condition))
    except TimeoutError:
        print('Observed', js('[innerWidth,innerHeight,document.readyState,window.faults,location.href]'))
        raise AssertionError(condition) from None

def snapshot(name):
    if len(sys.argv) < 2:
        return
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    # Allow the compositor to present the new orientation or dialogue.
    settle = time.monotonic() + .35
    wait_until(lambda: time.monotonic() >= settle)
    width, height = window.get_size()
    image = Gdk.pixbuf_get_from_window(window.get_window(), 0, 0, width, height)
    image.savev(str(folder / ('webkit-'+name+'.png')), 'png', [], [])


def choice(prefix):
    js(f"Array.from(document.querySelectorAll('.choice')).find(b=>b.textContent.startsWith({json.dumps(prefix)})).click()")

def profile(base):
    view.load_uri(base)
    wait_until(lambda: view.get_uri() == base and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && lowEffects && zoom===2')
    loop = GLib.MainLoop()
    manager.register_script_message_handler('profileDone')
    manager.connect('script-message-received::profileDone', lambda *_: loop.quit())
    for width,height in [(768,1024),(1024,768)]:
        window.resize(width,height)
        expect(f'vw==={width} && vh==={height}')
        js("""(()=>{
          window.profileResult=null;
          Object.assign(s,{weather:'rain',day:4,bridge:true,metLola:true,time:525});
          player.x=561;player.y=402;air.rain=1;
          resetLola();resetBank();resetVillage();resize();updateHUD();
          const intervals=[],durations=[],original=draw;
          let remaining=30,previous,menuFrames=0,paintCount=0;
          draw=()=>{
            const start=performance.now();
            original();
            if(uiOpen)paintCount++;
            else if(remaining<=0)durations.push(performance.now()-start);
          };
          const stats=arr=>{
            arr.sort((x,y)=>x-y);
            return [.5,.95,1].map(p=>+arr[Math.ceil(arr.length*p)-1].toFixed(2));
          };
          function measure(t){
            if(remaining>0)remaining--;
            else if(intervals.length<180){
              intervals.push(t-previous);
              if(intervals.length===180)menu();
            }else if(++menuFrames===1)paintCount=0;
            else if(menuFrames===91){
              draw=original;closePanel();
              window.profileResult={frames:stats(intervals),paint:stats(durations),menuPaints:paintCount};
              window.webkit.messageHandlers.profileDone.postMessage('done');
              return;
            }
            previous=t;requestAnimationFrame(measure);
          }
          requestAnimationFrame(measure);
        })()""")
        # Keep GTK dispatching normally while measuring. Polling JS once per
        # event contends with the very frames we are sampling.
        timer = GLib.timeout_add_seconds(40,lambda: loop.quit() or False)
        loop.run()
        assert js('!!window.profileResult'), 'WebKit frame sample timed out'
        GLib.source_remove(timer)
        assert not js('window.faults')
        print('WebKitGTK',width,height,json.dumps(js('window.profileResult')),flush=True)

def run(base):
    view.load_uri(base)
    wait_until(lambda: view.get_uri() == base and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && vw===768 && vh===1024')
    expect("lowEffects && !Object.hasOwn && zoom===2 && !saveWarning")
    print('WebKitGTK', WebKit2.get_major_version(), WebKit2.get_minor_version(),
          WebKit2.get_micro_version(), 'portrait', js('[vw,vh,typeof navigator.serviceWorker]'), flush=True)
    expect('!!navigator.serviceWorker?.controller')
    snapshot('arrival')
    # Walk by tapping the visible flowerpot, then greet Lola.
    js('tapAt(397,318)')
    expect('s.metLola && conversation?.id==="lola" && conversation.ms>180')
    js('$("closeBtn").click()')
    # Keep one contact on each control. Changing orientation cancels both.
    js('contact("joystick","pointerdown",11,14)')
    js('contact("actionBtn","pointerdown",12)')
    expect('joyPointer===11 && pressedAction?.id===12')
    window.resize(1024, 768)
    expect('vw===1024 && vh===768 && zoom===2 && joyPointer===null && !pressedAction && !uiOpen')
    # Safari toolbars can resize the viewport without rotating the device.
    js('contact("joystick","pointerdown",13,14)')
    js('contact("actionBtn","pointerdown",14)')
    expect('joyPointer===13 && pressedAction?.id===14')
    window.resize(1024,648)
    expect('vh===648 && !joy.x && !joy.y && joyPointer===null && !pressedAction && !uiOpen')
    js('contact("actionBtn","pointerup",14)')
    js('contact("joystick","pointerup",13)')
    expect('!work && !uiOpen && !window.faults.length')
    snapshot('bars-released')
    window.resize(1024,768)
    expect('vh===768')
    snapshot('landscape')
    js('tapAt(240,385)')
    expect('s.harvested===1 && amt("pechay")===1 && !work && s.energy===97')
    js('tapAt(495,268)')
    expect('conversation?.id==="cora"')
    snapshot('talk')
    choice('Visit sari-sari')
    window.resize(1024, 620)
    expect("vh===620 && document.querySelector('.panel').scrollHeight>document.querySelector('.panel').clientHeight")
    js("document.querySelector('.panel').scrollTop=200")
    expect("document.querySelector('.panel').scrollTop>0 && getComputedStyle(document.querySelector('.panel')).touchAction==='auto'")
    choice('Sell produce')
    choice('Pechay')
    expect('s.coins===172 && !amt("pechay") && !s.carried')
    js('$("closeBtn").click()')
    js('$("menuBtn").click()')
    choice('Low effects')
    expect('!lowEffects')
    choice('Low effects')
    expect('lowEffects')
    choice('Save progress')
    expect('!uiOpen && load().coins===172 && window.faults.length===0')
    # Removing the actual loopback server verifies the worker owns the query reload.
    server.shutdown()
    server.server_close()
    window.resize(768, 1024)
    view.load_uri(base+'?v=offline')
    wait_until(lambda: view.get_uri() == base+'?v=offline' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && !saveWarning && vw===768 && vh===1024')
    expect('s.metLola && s.trust.cora===1 && s.coins===172 && s.harvested===1 && !amt("pechay") && lowEffects')
    js('tapAt(495,268)')
    expect('conversation?.id==="cora" && conversation.ms>=300 && window.faults.length===0')
    js('$("closeBtn").click()')
    # The actual workshop is visible from the shop in portrait. Start the
    # walk by tapping the beam rather than Mang Nestor's body.
    js('tapAt(613,379)')
    expect('conversation?.id==="nestor" && conversation.ms>300 && s.trust.nestor===1')
    expect('document.querySelector(".choice").disabled && !s.bridge && amt("bamboo")===0')
    snapshot('carpenter')
    js('$("closeBtn").click()')
    expect('!uiOpen && gardenTarget()?.id==="nestor" && window.faults.length===0')
    expect('residentPose("nestor").pose==="strike"')
    expect('residentPose("nestor").pose==="drive"')
    # Approach the pot offline. Use the actual recipe buttons and render loop.
    js('tapAt(707,277)')
    expect('conversation?.id==="lila" && conversation.ms>180 && s.trust.lila===1')
    js('add("fish")')
    js('add("pechay")')
    choice('Cook a meal')
    expect('kitchen?.context && !kitchen.cook.disabled')
    choice('Cook sinigang')
    expect('kitchen.order && kitchen.cook.disabled && !s.cooked')
    expect('s.cooked===1 && amt("meal")===1 && !amt("fish") && !amt("pechay")')
    snapshot('serving')
    choice('Eat sinigang')
    expect('!amt("meal") && load().cooked===1 && kitchen.eat.disabled && !window.faults.length')
    js('$("closeBtn").click()')
    expect('!uiOpen && !kitchen && !joyPointer && !pressedAction')
    # Both lines stay playable on the cached riverbank. Start with empty hands.
    js('tapAt(740,450)')
    expect('conversation?.id==="jun" && conversation.ms>150 && s.trust.jun===1')
    choice('Fish beside Jun')
    expect('!uiOpen && !path.length && selected==="rod" && gardenTarget()?.id==="fish"')
    expect('residentPose("jun").stage==="held"')
    snapshot('jun')
    expect('s.fishCaught===0 && !amt("fish") && !work')
    window.resize(1024, 768)
    expect('vw===1024 && vh===768 && lowEffects && !joyPointer && !pressedAction')
    js('$("actionBtn").click()')
    expect('readyToReel() && inZone(work.pos) && (contact("actionBtn","pointerdown",20), pressedAction?.id===20)')
    expect('pressedAction?.cast===work && inZone(pressedAction.pos)')
    js('contact("actionBtn","pointerup",20)')
    expect('!work && !pressedAction && s.fishCaught===1 && amt("fish")===1 && load().carried==="fish"')
    snapshot('jetty')
    # Return by map, turn a page with the server still stopped, then water
    # the plot by hand after the walk. Changing orientation keeps the page.
    js('$("journalBtn").click()')
    js('Array.from($("mapList").children).find(b=>b.textContent.startsWith("Mika")).click()')
    expect('!uiOpen && !path.length && gardenTarget()?.id==="mika"')
    js('tapAt(444,500)')
    expect('conversation?.id==="mika" && conversation.ms>150 && s.trust.mika===1')
    choice('Read Mika')
    expect('fieldbook?.index===0 && $("fieldName").textContent==="Pechay"')
    choice('Next')
    expect('fieldbook?.index===1 && !fieldbook.turn && $("fieldBed").textContent.includes("Water before bed")')
    snapshot('notes')
    window.resize(768, 1024)
    expect('vw===768 && vh===1024 && fieldbook?.index===1 && !joyPointer && !pressedAction')
    choice('Walk to sitaw')
    expect('!uiOpen && !path.length && gardenTarget()?.index===2 && !work && !s.plots[2].watered')
    js('document.querySelector("[data-tool=water]").click()')
    js('$("actionBtn").click()')
    expect('!work && load().plots[2].watered && load().trust.mika===1 && !window.faults.length && !saveWarning')
    snapshot('garden')
    # From the same offline session, let Tomas guide us to the nearest
    # grove. Walking alone must leave the bamboo untouched.
    js('$("journalBtn").click()')
    js('Array.from($("mapList").children).find(b=>b.textContent.startsWith("Tomas")).click()')
    expect('!uiOpen && !path.length && gardenTarget()?.id==="tomas"')
    js('$("actionBtn").click()')
    expect('conversation?.id==="tomas" && conversation.ms>150 && s.trust.tomas===1')
    choice('Community projects')
    choice('Walk to bamboo')
    expect('!uiOpen && !path.length && !work && !amt("bamboo") && gardenTarget()?.type==="bamboo"')
    js('document.querySelector("[data-tool=hand]").click()')
    js('$("actionBtn").click()')
    expect('!work && amt("bamboo")===1')
    window.resize(1024, 768)
    expect('vw===1024 && vh===768 && lowEffects && !joyPointer && !pressedAction')
    js('tapAt(582,539)')
    expect('conversation?.id==="tomas"')
    choice('Community projects')
    choice('Donate 1')
    expect('porch?.job?.tied && s.donations===1 && !amt("bamboo")')
    snapshot('tied')
    expect('!porch.job && load().donations===1 && !s.projects && !s.carried && !saveWarning && !window.faults.length')
    js('$("closeBtn").click()')
    view.load_uri(base+'?v=lantern')
    wait_until(lambda: view.get_uri() == base+'?v=lantern' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && s.donations===1 && !amt("bamboo") && s.trust.tomas===1 && !window.faults.length')
    snapshot('hall')
    # Still offline, approach the school, try a moving light and rotate.
    js('$("journalBtn").click()')
    js('Array.from($("mapList").children).find(b=>b.textContent.startsWith("Bea")).click()')
    expect('!uiOpen && !path.length && gardenTarget()?.id==="bea"')
    js('$("actionBtn").click()')
    expect('conversation?.id==="bea" && s.trust.bea===1')
    choice('Look with Bea')
    choice('Reeds')
    expect('sighting?.job?.hit && !s.beaLight && s.trust.bea===1')
    window.resize(768, 1024)
    expect('vw===768 && vh===1024 && !joyPointer && !pressedAction && sighting && !sighting.job')
    snapshot('sighting')
    choice('Roots')
    expect('sighting.solved && load().beaLight && s.trust.bea===2 && !s.spirit')
    js('$("closeBtn").click()')
    view.load_uri(base+'?v=sighting')
    wait_until(lambda: view.get_uri() == base+'?v=sighting' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && s.beaLight && s.trust.bea===2 && s.donations===1 && !saveWarning && !window.faults.length')
    snapshot('bea')
    # Stay offline. Stage the restored bridge, then walk there through
    # the map and exercise the real wait, promise and offering controls.
    js('(()=>{s.bridge=true;s.projects++;s.energy=45;s.time=1040;add("flower",1);save();$("journalBtn").click()})()')
    js('Array.from($("mapList").children).find(b=>b.textContent.includes("Balete")).click()')
    expect('!path.length && gardenTarget()?.id==="tree" && !uiOpen')
    js('$("actionBtn").click()')
    choice('Wait here until dusk')
    js('$("actionBtn").click()')
    expect('vigil && !vigil.job && !s.spirit && !amt("charm")')
    window.resize(1024, 768)
    expect('vw===1024 && vh===768 && vigil.ms>=1400 && lowEffects')
    snapshot('diwata')
    choice('Promise to care')
    expect('vigil.job.hit && load().spirit && amt("charm")===1 && s.energy===75')
    snapshot('blessing')
    choice('Back to the grove')
    view.load_uri(base+'?v=blessing')
    wait_until(lambda: view.get_uri() == base+'?v=blessing' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && s.spirit && s.beaLight && amt("charm")===1')
    js('$("actionBtn").click()')
    choice('Leave an offering')
    expect('vigil.job.hit && !amt("flower") && load().energy===95 && s.time===1110')
    choice('Back to the grove')
    expect('!uiOpen && !joyPointer && !pressedAction && !saveWarning && !window.faults.length')
    snapshot('keeper')
    # Sample the rain fading in after a genuine day change, then warm
    # start offline with the same full rain and a different orientation.
    js('(()=>{s.day=3;sleep()})()')
    expect('s.day===4 && s.weather==="rain" && air.rain===1 && lowEffects')
    js('(()=>{player.x=746;player.y=424;s.time=830;resize();updateHUD();save()})()')
    expect('vw===1024 && vh===768 && air.ms>1500 && !window.faults.length')
    snapshot('rain-river')
    window.resize(768, 1024)
    view.load_uri(base+'?v=riverlight')
    wait_until(lambda: view.get_uri() == base+'?v=riverlight' and not view.is_loading())
    expect('typeof air==="object" && air.ms>0 && air.rain===1 && vw===768 && vh===1024 && lowEffects && s.bridge && s.spirit && amt("charm")===1 && !joyPointer && !pressedAction && !window.faults.length')
    snapshot('rain-portrait')
    expect('bank.position===0 && !walkingBank()')
    js('$("journalBtn").click()')
    js('Array.from($("mapList").children).find(b=>b.textContent.includes("River shelter")).click()')
    expect('!path.length && gardenTarget()?.id==="jun"')
    js('$("actionBtn").click()')
    expect('conversation?.id==="jun" && $("panelContent").textContent.includes("Tuloy ka")')
    snapshot('silong-talk')
    choice('Fish beside Jun')
    expect('!uiOpen && bank.guide && bank.position>0')
    window.resize(1024,768)
    expect('vw===1024 && !path.length && gardenTarget()?.id==="fish" && selected==="rod"')
    expect('residentPose("jun").stage==="guide"')
    snapshot('silong-point')
    expect('!walkingBank() && bank.position===0 && !work && !pressedAction && !joyPointer')
    js('tapAt(728,406)')
    expect('conversation?.id==="jun" && !window.faults.length')
    js('$("closeBtn").click()')
    print('PASS rainy shelter map, walk, pointing, rotation, jetty access and basket talk')
    js('(()=>{s.time=1092;s.weather="sun";updateHUD()})()')
    expect('air.rain===0 && bank.position===walkBank && s.energy===100 && !saveWarning && !window.faults.length')
    snapshot('fireflies')
    # Still offline. Start the next rainy day from the lane and let Lola
    # reach the porch. Try the wrong bowl and rotate during the handoff.
    js('(()=>{s.day=7;sleep()})()')
    expect('s.weather==="rain" && lolaTravel===porchMs && air.rain===1')
    before = js('amt("seed_sitaw")')
    js('tapAt(355,270)')
    expect('conversation?.id==="lola"')
    choice('Sort seeds')
    choice('Red bowl')
    expect('seedLesson && !seedLesson.moving && $("seedNote").textContent.includes("blue")')
    choice('Blue bowl')
    window.resize(768,1024)
    expect('vw===768 && !seedLesson.right && !seedLesson.moving')
    snapshot('lola-bean')
    choice('Red bowl')
    expect('seedLesson?.done && load().seedDay===8 && !window.faults.length')
    choice('Thank Lola')
    expect('!uiOpen && !pressedAction && !joyPointer && !saveWarning')
    window.resize(1024,768)
    view.load_uri(base+'?v=seed-porch')
    wait_until(lambda: view.get_uri() == base+'?v=seed-porch' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && vw===1024 && lowEffects && lolaTravel===porchMs && s.seedDay===8')
    assert js('amt("seed_sitaw")') == before+1
    snapshot('lola-porch')
    js('tapAt(355,256)')
    expect('conversation?.id==="lola" && !$("panelContent").textContent.includes("Sort seeds") && !window.faults.length')
    print('PASS porch, two seed handoffs, retry, rotation and single reward through offline reload')
    # Visit Cora on the same wet day, still served entirely from cache.
    js('$("closeBtn").click()')
    js('tapAt(473,264)')
    expect('conversation?.id==="cora" && s.weather==="rain" && lowEffects')
    snapshot('cora-rain')
    trust=js('s.trust.cora')
    old=js('[s.energy,s.time,s.coins,s.inv,s.seedDay]')
    choice('Help pack')
    choice('Hold the bag')
    window.resize(768,1024)
    expect('vw===768 && !parcel.moving && parcel.ms===bagReady')
    snapshot('cora-order')
    choice('Fold and tie')
    expect('parcel?.done && load().parcelDay===8 && !window.faults.length')
    assert js('s.trust.cora') == min(10,trust+1)
    assert js('[s.energy,s.time,s.coins,s.inv,s.seedDay]') == old
    choice('Back to the stall')
    expect('!gratitude && !uiOpen && !joyPointer && !pressedAction')
    snapshot('cora-bow')
    window.resize(1024,768)
    view.load_uri(base+'?v=tindahan')
    wait_until(lambda: view.get_uri() == base+'?v=tindahan' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && vw===1024 && lowEffects && s.parcelDay===8 && s.seedDay===8')
    js('tapAt(465,275)')
    expect('conversation?.id==="cora" && !$("panelContent").textContent.includes("Help pack")')
    js('$("closeBtn").click()')
    js('tapAt(524,276)')
    expect('uiOpen && !conversation && $("panelContent").textContent.includes("Rain will water")')
    assert js('s.trust.cora') == min(10,trust+1)
    js('$("closeBtn").click()')
    expect('!uiOpen && !saveWarning && !window.faults.length')
    print('PASS rainy stall, packing, rotation, trust, both saved activities and direct shop entry offline')
    # Lila's rain pot on the same offline walk. Keep the doorway independent.
    js('tapAt(707,274)')
    expect('conversation?.id==="lila" && s.weather==="rain" && !saveWarning')
    trust=js('s.trust.lila')
    old=js('[s.energy,s.time,s.coins,s.inv,s.seedDay,s.parcelDay]')
    choice('Season the lugaw')
    expect('lugaw?.ctx && !lugaw.kind')
    snapshot('lugaw-choice')
    choice('Spring onions')
    window.resize(768,1024)
    expect('vw===768 && lugaw?.done && lugaw.pose==="rice_serve" && !window.faults.length')
    snapshot('lugaw-onion')
    assert js('s.trust.lila') == min(10,trust+1)
    assert js('[s.energy,s.time,s.coins,s.inv,s.seedDay,s.parcelDay]') == old
    choice('Back to the carinderia')
    expect('!uiOpen && !lugaw && !pressedAction && !joyPointer')
    view.load_uri(base+'?v=lugaw')
    wait_until(lambda: view.get_uri() == base+'?v=lugaw' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && lowEffects && todayGarnish()==="onion" && load().lugaw.day===8')
    js('tapAt(690,269)')
    expect('conversation?.id==="lila" && !$("panelContent").textContent.includes("Season the lugaw") && $("panelContent").textContent.includes("green rings")')
    assert js('s.trust.lila') == min(10,trust+1)
    snapshot('lugaw-remembered')
    js('$("closeBtn").click()')
    window.resize(1024,768)
    expect('vw===1024 && !uiOpen')
    js('tapAt(659,276)')
    expect('kitchen?.context && !conversation && !saveWarning && !window.faults.length')
    js('$("closeBtn").click()')
    print('PASS rainy lugaw, native choices, rotation, spring onions, friendship, offline reopen, remembered topping and sinigang access')
    js('tapAt(613,376)')
    expect('conversation?.id==="nestor" && s.day===8 && s.bridge && s.weather==="rain"')
    trust = js('s.trust.nestor')
    before_rail = js('[s.energy,s.time,s.coins,s.inv,s.seedDay,s.parcelDay,s.lugaw,s.projects]')
    choice('Help at the workbench')
    choice('Pass the oilcloth')
    window.resize(768,1024)
    expect('vw===768 && workshop?.stage==="choose" && !s.binding && !joyPointer && !pressedAction')
    snapshot('workshop-choice')
    choice('Bind with blue')
    expect('workshop?.stage==="done" && load().binding.day===8 && s.binding.cord==="blue"')
    assert js('s.trust.nestor') == min(10,trust+1)
    assert js('[s.energy,s.time,s.coins,s.inv,s.seedDay,s.parcelDay,s.lugaw,s.projects]') == before_rail
    snapshot('workshop-knot')
    choice('Back to the plaza')
    window.resize(1024,768)
    expect('vw===1024 && !uiOpen && !workshop')
    view.load_uri(base+'?v=workshop')
    wait_until(lambda: view.get_uri() == base+'?v=workshop' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && lowEffects && s.binding?.cord==="blue" && s.bridge && s.spirit && !saveWarning && !window.faults.length')
    js('tapAt(613,376)')
    expect('conversation?.id==="nestor" && $("panelContent").textContent.includes("blue ties") && !$("panelContent").textContent.includes("Help at the workbench")')
    assert js('s.trust.nestor') == min(10,trust+1)
    assert js('[s.energy,s.time,s.coins,s.inv,s.seedDay,s.parcelDay,s.lugaw,s.projects]') == before_rail
    snapshot('workshop-remembered')
    print('PASS rainy workshop, chisel, rotation, blue cord, friendship, bridge, offline reload and remembered knot')
    js('$("closeBtn").click(),tapAt(444,500)')
    expect('conversation?.id==="mika" && s.weather==="rain"')
    choice('Check the drainage')
    choice('Clear a channel')
    window.resize(768,1024)
    expect('vw===768 && drainLesson?.done && load().drain===8')
    choice('See the sitaw page')
    expect('fieldbook?.index===1 && $("fieldTip").textContent.includes("channel")')
    snapshot('mika-channel')
    js('$("closeBtn").click(),$("journalBtn").click()')
    choice('South market')
    expect('uiOpen && $("panelContent").textContent.includes("Set posts")')
    js('add("bamboo",2),marketPanel()')
    choice('Set posts')
    expect('!uiOpen && stage("market")===1 && load().drain===8 && !window.faults.length')
    window.resize(1024,768)
    view.load_uri(base+'?v=homecoming')
    wait_until(lambda: view.get_uri() == base+'?v=homecoming' and not view.is_loading())
    expect('typeof elapsed==="number" && elapsed>0 && lowEffects && s.drain===8 && stage("market")===1 && s.spirit && s.binding?.cord==="blue" && !window.faults.length')
    snapshot('market')
    print('PASS rain drainage, field note, market construction, landscape and offline reload')
    print('PASS day change, rain, offline tablet rotation, fireflies and clearing')
    print('PASS offline wait, guardian, rotation, blessing, preserved charm and offering')
    print('PASS Bea, retry, portrait rotation, clue and offline v1 reload')
    print('PASS low effects, two contacts, rotation, harvest and sale, scrolling, save, offline reload, bench, cooking, Jun’s basket, a player catch, Mika’s notes, watering, Tomas, bamboo donation and offline reload')

server = ThreadingHTTPServer(('127.0.0.1', 0), GameFiles)
Thread(target=server.serve_forever, daemon=True).start()
manager = WebKit2.UserContentManager()
manager.add_script(WebKit2.UserScript.new("""
delete Object.hasOwn;
Object.defineProperty(navigator,'maxTouchPoints',{value:5});
Object.defineProperty(navigator,'hardwareConcurrency',{value:2});
window.faults=[];
window.addEventListener('error',e=>faults.push(e.message));
window.addEventListener('unhandledrejection',e=>faults.push(String(e.reason)));
window.tapAt=(x,y)=>document.getElementById('world').dispatchEvent(new MouseEvent('click',{
 bubbles:true,clientX:Math.round((x-camera.x)*zoom),clientY:Math.round((y-camera.y)*zoom)
}));
window.contact=(id,type,pointerId,shift=0)=>{
 const target=document.getElementById(id), r=target.getBoundingClientRect();
 target.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId,bubbles:true,
 cancelable:true,buttons:1,clientX:r.x+r.width/2+shift,clientY:r.y+r.height/2}));
};
""", WebKit2.UserContentInjectedFrames.TOP_FRAME, WebKit2.UserScriptInjectionTime.START, None, None))
window = Gtk.Window()
window.set_default_size(768, 1024)
view = WebKit2.WebView.new_with_user_content_manager(manager)
window.add(view)
window.show_all()
try:
    check = profile if profiling else run
    check('http://127.0.0.1:'+str(server.server_port)+'/roots-of-the-barrio/')
finally:
    window.destroy()
    server.shutdown()
    server.server_close()
