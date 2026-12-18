"""Compare uninterrupted attacks over 12 seconds, in a prepared browser scene."""
from feedback import case, run, game, ThreadingHTTPServer, threading, sync_playwright, shutil


@case(21)
def measure(fresh, js, page, **kw):
    damage = []
    for unit in ['alpha', 1, 2, 3]:
        actor = """delete target.boss
            const f=addFol('alpha','Alpha',1);f.x=P.x+90;f.y=P.y""" if unit == 'alpha' else f'G.gear={unit}'
        # Prevent player knockback from pushing the practice target out of range.
        fresh("""G.q=7;P.lv=9;Object.assign(P,tp([96,58]),{atk:26,crit:0});qT=spawnT=1000
            doEvolve('hob');G.bld.forge=1
            window.target=mkMob('novice',P.x+51,P.y,{boss:'dummy',scd:100,cd:100,hp:5000,max:5000,spd:0})
            """ + actor + """
            Math.random=rng(212);window.swings=0
            const orig=hit;window.revert=()=>{hit=orig}
            hit=(m,d,o)=>{if(m===target)swings++;orig(m,d,o)}
        """)
        if unit != 'alpha':
            page.keyboard.down('j')
        js('for(let i=0;i<300;i++)update(.04)')
        if unit != 'alpha':
            page.keyboard.up('j')
        sample = js('[swings,5000-target.hp,defence()]')
        print(unit, sample)
        damage.append(sample[1])
        js('revert()')
        if unit == 'alpha':
            assert 8 <= sample[0] <= 11
    assert 0 < damage[0] < damage[1] < damage[2] < damage[3], damage


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), game.Server)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    game.URL = f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        run(p.chromium.launch(executable_path=shutil.which('chromium')), '21')
