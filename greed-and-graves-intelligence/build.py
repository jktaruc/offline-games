"""Rebuild this isolated preview from the pinned 0.9.1 sibling build."""
from pathlib import Path

here = Path(__file__).resolve().parent
s = (here.parent / 'greed-and-graves-0.9.1' / 'index.html').read_text()
def patch(old, new):
    global s
    if s.count(old) != 1:
        raise ValueError((old, s.count(old)))
    s = s.replace(old, new, 1)

s = s.replace('ronin.greeds-19.', 'ronin.greeds-intelligence.')
start = s.index('  function Me() {\n    try {\n      const keys = Object.keys(gameStorage);')
end = s.index('  function Ee(', start)
s = s[:start] + '  function Me() {} // No automatic import into the isolated preview.\n' + s[end:]
patch('<div id="actions"><button', '<div id="actions"><button id="lastIntel" hidden>Last battle</button><button')
patch('</style><link rel="preload" as="image" href="art/00.webp">','''
.intel-tabs{display:flex;flex-wrap:wrap;gap:.35rem}.intel-tabs button{min-height:44px}
.intel-tabs button[aria-pressed="true"]{border-color:#f6d69b;color:#ffe0ac;background:#493326}
.intel-map{display:block;width:min(100%,420px);height:auto;margin:0 0 .75rem;touch-action:manipulation}
.intel-panel details{margin:.7rem 0}.intel-panel summary{cursor:pointer;padding:.6rem 0;color:#ffe0ac}
.intel-panel label{display:block}.intel-panel select{max-width:100%;min-height:44px;margin:.3rem}
.intel-panel .statline p{margin:.4rem 0}.intel-panel li{margin:.28rem 0}
#intel-details>summary{cursor:pointer;padding:.65rem 0;color:#ffe0ac}
</style><script src="./intelligence.js"></script><link rel="preload" as="image" href="art/00.webp">
''')
patch('function os(D, O, U, W = "Hit") {','''function os(D, O, U, W = "Hit", intelSource, intelTile) {
    D.intel?.hit(U,D,Math.min(D.hp,O),intelTile,intelSource,W);''')
patch('function Ei(D, O, U) {\n    let W = Math.min(O, D.health - D.hp);','''function Ei(D, O, U, intelSource, intelTile) {
    let W = Math.min(O, D.health - D.hp);
    D.intel?.heal(U,D,W,intelTile,intelSource);''')
patch('deal(O, U, W, p) {','deal(O, U, W, p, placement) {')
patch('O === "fire" ? "Fire" : O === "spikes" ? "Spikes" : "Poison",','O === "fire" ? "Fire" : O === "spikes" ? "Spikes" : "Poison", placement,')
patch('poison(O, U, W, p = "spider") {','poison(O, U, W, p = "spider", placement) {')
patch('        source: p,\n        next: U + vt.poisonPeriod,','        source: p,\n        ...(this.intel && placement !== undefined ? {placement} : {}),\n        next: U + vt.poisonPeriod,')
patch('this.deal(U.source, U.victim, vt.poisonDamage, O)', 'this.deal(U.source, U.victim, vt.poisonDamage, O, U.placement)')
patch('      let t = (this.triggers.get(O) ?? 0) + 1;', '''      this.intel?.trigger(W,O,U==="door"?"door opened":at[U].group==="Traps"?"trap triggered":"reward collected");
      let t = (this.triggers.get(O) ?? 0) + 1;''')
patch('this.deal(U, y, spike, W)', 'this.deal(U, y, spike, W, O)')
patch('this.poison(y, W, familiar ? vt.dartTicks - 1 : vt.dartTicks, U)', 'this.poison(y, W, familiar ? vt.dartTicks - 1 : vt.dartTicks, U, O)')
patch('this.deal(U, a, c, W)', 'this.deal(U, a, c, W, O)')
patch('Ei(l, 30, W)', 'Ei(l, 30, W, O, O)')
patch('Ei(a, 25, W)', 'Ei(a, 25, W, O, O)')
patch('constructor(O, U, W = !1, p = 1, y = !1, t = 0, l = []) {','constructor(O, U, W = !1, p = 1, y = !1, t = 0, l = [], intelWave = null) {')
patch('        (this.observe(), Ci(this, O.entry, this.homes));','''        if(intelWave!==null){
          const ledger=this.intel=new GravesIntelligence.Ledger(O,intelWave,at,this);
          this.tactics.intel=ledger;
          this.party.forEach((u,i)=>{u.intel=ledger;ledger.bind(u,"raider",i);});
          for(const [tile,u] of this.guards){u.intel=ledger;ledger.bind(u,"guard",tile);}
          this.core.intel=ledger;ledger.bind(this.core,"core","core");
          ledger.event(0,"invasion started",O.entry);
        }
        (this.observe(), Ci(this, O.entry, this.homes));''')
patch('      observe() {\n        (this.vision.advance(this.route, this.index),','''      observe() {
        if(this.intel){
          const tile=this.route[this.index];
          if(this.index) this.intel.event(this.elapsed,"exit",this.route[this.index-1]);
          this.intel.visit(this.elapsed,tile,this.party.filter(u=>u.hp).length);
        }
        (this.vision.advance(this.route, this.index),''')
patch('          this.done && this.record(this.result));','''          this.done && this.record(this.result));
        if(this.intel&&this.done)this.intel.event(this.elapsed,"invasion completed",this.route[this.index]);''')
patch('        let p = W.path;\n        (this.route.splice(','''        this.intel?.event(this.elapsed,"path changed",W.tile);
        let p = W.path;
        (this.route.splice(''')
patch('        this.guards.set(spot, minion);','''        if(this.intel){minion.intel=this.intel;this.intel.bind(minion,"summon",spot);}
        this.guards.set(spot, minion);''')
patch('os(hero, hit, this.elapsed, "Burn")','os(hero, hit, this.elapsed, "Burn", u, cell)')
patch('          Math.min(5, 35 - (guard.healed || 0)),\n          this.elapsed,','          Math.min(5, 35 - (guard.healed || 0)),\n          this.elapsed, guard,')
patch('Ei(e, Lt.healHP, this.elapsed)','Ei(e, Lt.healHP, this.elapsed, O)')
patch('                      : "Hit",\n          ),\n          this.lastVictim', '''                      : "Hit", O,
          ),
          this.lastVictim''')
patch('this.tactics.poison(U, this.elapsed, O.monster.effective.venom)','this.tactics.poison(U, this.elapsed, O.monster.effective.venom, "spider", this.intel ? this.homes.get(O) : undefined)')
patch('                  this.ability("Disarmed " + at[e].name))','''                  this.intel?.trigger(this.elapsed,n,"disarm"),
                  this.ability("Disarmed " + at[e].name))''')
patch('        this.combatMs += de;\n        let y;','''        this.combatMs += de;
        this.intel?.situation(this,p,this.route[this.index],de);
        let y;''')
patch('                zi(ht),\n              )\n            : new Fi', '                zi(ht),\n                !U && !showcaseDev ? ht.wave : null,\n              )\n            : new Fi')
patch('    court?.observe(q);','''    court?.observe(q);
    if(q instanceof Ct && q.done && !q.invalid && !Dt && q.intel && !q.intel.saved){
      q.intel.saved=true;
      const receipt=Court.results.get(q);
      if(receipt) q.intel.credits=receipt.bonus;
      lastBattle={kind:ht.kind, seed:it.seed, summary:q.intel.summary(q,it)};
    }''')
patch('  function si() {','''  let lastBattle;
  function intelKey() { return lastBattle?.kind===ht.kind && lastBattle.seed===it.seed && lastBattle.summary.width===it.width && lastBattle.summary.height===it.height; }
  function showLastBattle() {
    if(q || !intelKey()) return;
    j("reroll").hidden=true;ct("close","Back to dungeon");
    const body=j("sheetBody");body.replaceChildren();
    const h=document.createElement("h2");h.textContent="Last battle · "+lastBattle.summary.result;body.append(h);
    const panel=document.createElement("section");panel.className="intel-panel";body.append(panel);
    GravesIntelligence.render(panel,lastBattle.summary);
    pt.showModal();pt.scrollTop=0;
  }
  ft("lastIntel",showLastBattle);
  function si() {''')
# The first boot calls me() before the analysis handlers are set up; use var for the snapshot.
s=s.replace('  let lastBattle;','  var lastBattle;')
patch('  function me() {\n    (re(),','''  function me() {
    (re(),''')
patch('      (Ht = Yt(it, ht.tutorial ? ht.wave : 0, ei(ht), zi(ht))),\n      Ve());','''      (Ht = Yt(it, ht.tutorial ? ht.wave : 0, ei(ht), zi(ht))),
      Ve());
    j("lastIntel").hidden=!intelKey();''')
patch('      (q = void 0),\n      (Le = void 0),','''      (q = void 0),
      (j("lastIntel").hidden = D || !intelKey()),
      (Le = void 0),''')
patch('      let U = j("resultActions"),\n        W = (p, y, t) => {','''      let U = j("resultActions");
      if(D.intel)queueMicrotask(()=>{
        if(j("resultActions")!==U)return;
        const old=document.createElement("details");old.id="intel-details";
        const label=document.createElement("summary");label.textContent="Original combat breakdown";old.append(label);
        for(const node of [...U.parentNode.children])
          if(node.matches("details,.outcome")||(!sandboxLesson&&node.matches(".takeaway")))old.append(node);
        U.parentNode.append(old);
        for(const button of U.querySelectorAll("button"))
          if(button.textContent==="Timeline")button.addEventListener("click",()=>{old.open=true;},{capture:true});
        const panel=document.createElement("section");panel.className="intel-panel";
        U.after(panel);GravesIntelligence.render(panel,D.intel.summary(D,it));
      });
      let W = (p, y, t) => {''')
patch('      Rn(j("sheetBody"), () => {\n        (Mt.motion && pe(!1), (ui = Mt.captions), Fe(), q && Vt());\n      }),','''      Rn(j("sheetBody"), () => {
        (Mt.motion && pe(!1), (ui = Mt.captions), Fe(), q && Vt());
      }),
      !q && addPreviewImport(j("sheetBody")),''')
patch('  ft("settings", () => {','''  function addPreviewImport(root){
    const button=document.createElement("button");
    button.textContent="Copy v19 / 0.9.1 saves into preview";
    button.id="intel-import";
    button.onclick=()=>{
      const source="ronin.greeds-19.", dest="ronin.greeds-intelligence.";
      try{
        const keys=Object.keys(gameStorage).filter(k=>k.startsWith(source)&&/^(v1\\.|modes\\.|master\\.v1(\\.legacy)?$)/.test(k.slice(source.length)));
        if(!keys.length){Ot("No compatible v19 or 0.9.1 saves on this browser");pt.close();return;}
        if(!confirm("Copy these saves into the preview? Matching preview saves will be replaced. The original saves stay unchanged."))return;
        const written=[];
        try{
          for(const key of keys){
            const target=dest+key.slice(source.length);
            written.push([target,gameStorage.getItem(target)]);
            gameStorage.setItem(target,gameStorage.getItem(key));
          }
          gameStorage.setItem(dest+"entered","1");
        }catch(error){
          for(const [target,prior] of written.reverse()) if(prior===null) gameStorage.removeItem(target); else gameStorage.setItem(target,prior);
          throw error;
        }
        location.reload();
      }catch{pt.close();Ot("The saves could not be copied");}
    };
    root.append(button);
  }
  ft("settings", () => {''')
patch('        let W = this.elapsed < this.tactics.trappedUntil,\n          p = this.target;', '''
        let W = this.elapsed < this.tactics.trappedUntil,
          p = this.target;
        if(this.intel){
          const tile=this.route[this.index];
          if(this.intel.target!==p){
            this.intel.target=p;
            this.intel.event(this.elapsed,"target changed",tile,null,p?.name??null);
          }
          if(W&&this.intel.trap?.until===this.tactics.trappedUntil)
            this.intel.trap.p.control+=de;
          if(!W&&this.intel.snared)this.intel.event(this.elapsed,"snare ended",tile);
          this.intel.snared=W;
        }''')
patch('      let t = (this.triggers.get(O) ?? 0) + 1;','      let t = (this.triggers.get(O) ?? 0) + 1;\n      const beforeSnare=this.trappedUntil;')
patch('                this.ability("Sol · Unbinding ring shortens the snare");','                if(this.intel?.trap?.p.tile===n)this.intel.trap.until=this.tactics.trappedUntil;\n                this.ability("Sol · Unbinding ring shortens the snare");')
patch('            ((this.healing += l), this.note("Fountain +" + l + " HP"));\n            break;\n          }\n        }\n    }', '''
            ((this.healing += l), this.note("Fountain +" + l + " HP"));
            break;
          }
        }
      if(this.intel && this.trappedUntil>beforeSnare){
        const piece=this.intel.byTile.get(O);
        if(piece)this.intel.trap={p:piece,until:this.trappedUntil};
        this.intel.event(W,"snare applied",O,O,null,this.trappedUntil-W);
      }
    }''')
patch("    this.venom.push({", """    this.intel?.event(U,"poison applied",this.intel.battle.route[this.intel.battle.index],placement,null,W);
      this.venom.push({""")
patch('<title>Greed &amp; Graves', '<title>Dungeon Intelligence · Greed &amp; Graves')
(here/'index.html').write_text(s)
