import test from 'node:test';
import assert from 'node:assert/strict';
import {family,carryFamily,identities,bond,growthMemory} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {traitsFor,showLineage} from '../../through-wild-eyes-visual-overhaul/js/wild-lineage.js';
import {migrate,speciesRecord} from '../../through-wild-eyes-visual-overhaul/js/save.js';

const profile=id=>({
  save:{...migrate(null),created:1623400000123}, mode:'free',animal:{species:{id}},
  rec(){return speciesRecord(this.save,this.animal.species.id);}
});
const reload=g=>{g.save=migrate(JSON.parse(JSON.stringify(g.save)));};
const keys=['curiosity','confidence','endurance','sociability'];

test('Inherited traits are stable across reloads and role changes, even with no creation date',()=>{
  const g=profile('cockatoo'), pip=traitsFor(g,2);
  assert.deepEqual(Object.keys(pip),keys);
  assert.ok(Object.isFrozen(pip));
  g.save.settings.preset='high';
  g.rec().life.gen=2;
  g.mode='life';
  reload(g);
  assert.deepEqual(traitsFor(g),pip);
  g.animal.species.id='flyingfox';
  assert.notDeepEqual(traitsFor(g,2),pip);
  g.animal.species.id='cockatoo';
  assert.deepEqual(traitsFor(g),pip);
  g.save.created++;
  assert.notDeepEqual(traitsFor(g),pip);
  delete g.save.created;
  const old=traitsFor(g);
  assert.equal(g.rec().wild,undefined);
  reload(g);
  assert.deepEqual(traitsFor(g),old);
  assert.equal(g.rec().wild,undefined);
});

test('Each new animal blends the preceding profile with a bounded second parent, even after names cycle',()=>{
  const g=profile('flyingfox');
  for(const gen of [1,2,3,4,8,13,21,64,65,1001,Number.MAX_SAFE_INTEGER]) {
    const child=traitsFor(g,gen),parent=traitsFor(g,gen-1);
    assert.notDeepEqual(child,parent);
    for(const key of keys) {
      const other=2*child[key]-parent[key];
      assert.ok(other>=.099999 && other<=.900001);
      assert.ok(child[key]>.09 && child[key]<.91);
    }
  }
  assert.equal(identities(g,1).self,identities(g,13).self);
  assert.notDeepEqual(traitsFor(g,1),traitsFor(g,13));
});

function make(tag) {
  return {tag,children:[],style:{},textContent:'',attributes:{},
    setAttribute(key,value){this.attributes[key]=String(value);},
    appendChild(node){this.children.push(node);},
    replaceChildren(){this.children=[];},
    all(){return [this,...this.children.flatMap(c=>c.all())];},
    text(){return this.all().map(c=>c.textContent).join(' ');}
  };
}
globalThis.document={createElement:make};
function render(g,id='wildLineage') {
  const container=make('div');
  showLineage({g},(text,tag)=>{
    const el=make(tag);el.textContent=text;container.appendChild(el);return el;
  },true,id);
  const tree=container.children[0];
  assert.equal(tree.id,id);
  assert.equal(tree.tag,'details');
  const buttons=tree.all().filter(n=>n.tag==='button');
  assert.equal(buttons.filter(b=>b.attributes['aria-pressed']==='true').length,1);
  for(const b of buttons){
    assert.equal(b.style.minHeight,'44px');
    assert.equal(b.type,'button');
    assert.equal(b.attributes['aria-controls'],id+'Profile');
  }
  return {tree,buttons,panel:tree.all().find(n=>n.id===id+'Profile')};
}
for (const sp of ['cockatoo','flyingfox']) {
  const kind=sp==='cockatoo'?'lawn':'blossom', patch=kind+'@230/120',routeTaken=kind+'@830/120';
  function first(g,practice){
    const state={v:1,practice,gen:1,tree:'300/350',patch,routeTaken,flown:true,stage:'wild',visits:1,trips:2,kin:true};
    if(!practice) g.rec().life.ready=1;
    family(g);
    g.rec().wild.growth=state;
    g.growth={state};
  }
  test(sp+' · practice visits, kin and traits are interactive, isolated and do not change progress',()=>{
    const g=profile(sp), n=identities(g), kin=identities(g,2).young;
    first(g,true);
    const before=JSON.stringify(g.save);
    const {tree,buttons,panel}=render(g);
    assert.deepEqual(buttons.map(b=>b.children[0].textContent),[n.parent,n.self,n.young,kin]);
    assert.equal(buttons[2].attributes['aria-pressed'],'true');
    assert.ok(panel.text().includes('flew home as '+n.young));
    assert.ok(panel.text().includes('different '+(kind==='lawn'?'lawn':'flowering gum')));
    assert.ok(panel.text().includes('brought '+kin+' home'));
    assert.ok(panel.text().includes(sp==='cockatoo'?'Look':'Sniff'));
    for(const b of buttons) {
      b.onclick();
      assert.equal(b.attributes['aria-pressed'],'true');
      assert.ok(panel.text().includes(b.children[0].textContent+' · '));
      assert.equal(panel.all().filter(e=>e.className==='sk').length,4);
    }
    assert.ok(tree.text().includes('Practice'));
    assert.equal(render(g,'lifeLineage').buttons.length,2);
    assert.ok(!render(g,'lifeLineage').tree.text().includes(kin));
    assert.equal(JSON.stringify(g.save),before);
    g.growth.piloting=true;
    assert.ok(render(g).buttons[2].text().includes('Flying now'));
    g.rec().life.ready=1;carryFamily(g);
    assert.deepEqual(familyAfter(g).links,[{gen:1,home:null,patch:null}]);
  });
  test(sp+' · actual solo, taught and alternate feeding areas, grandchild and trait profile survive handover',()=>{
    const g=profile(sp), n=identities(g), young=traitsFor(g,2);
    first(g,false);
    bond(g,'young','taught');
    family(g).learned.young=patch;
    growthMemory(g,'solo');
    assert.equal(render(g,'lifeLineage').buttons.length,4);
    carryFamily(g);const f=familyAfter(g);
    assert.equal(f.gen,2);
    assert.deepEqual(f.links,[{gen:1,home:null,patch,taught:true,solo:true,flown:true,routeTaken,visits:1,kin:true}]);
    assert.equal(f.learned.parent,patch);
    assert.equal(identities(g).self,n.young);
    assert.deepEqual(traitsFor(g),young);
    const {panel,tree}=render(g);
    assert.ok(panel.text().includes('taught '+n.young));
    assert.ok(panel.text().includes('flew home as '+n.young));
    assert.ok(tree.text().includes('took the lead in generation 2'));
    assert.ok(!tree.text().includes('Practice · Child'));
  });
  test(sp+' · only valid same-species information can enter recent family history',()=>{
    const g=profile(sp);
    g.rec().life.gen=13;
    g.rec().wild={family:{gen:13,v:1,links:Array.from({length:13},(_,i)=>({
      gen:i+1,home:'<script>',patch:sp==='cockatoo'?'blossom@4/9':'lawn@4/9',
      taught:true,flown:'bad',visits:3333,routeTaken:'bad',kin:true
    }))}};
    const f=family(g);
    assert.equal(f.links.length,5);
    for (const link of f.links) assert.deepEqual(link,{gen:link.gen,home:null,patch:null});
    assert.ok(!render(g).tree.text().includes('<script>'));
  });
}
function familyAfter(g) {
  g.rec().life.gen++;
  delete g.rec().life.ready;
  g.growth=null;
  reload(g);
  return family(g);
}
