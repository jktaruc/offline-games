'use strict';
const W=820,H=630,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),len=Math.hypot,dist=(a,b)=>len(a.x-b.x,a.y-b.y);
const timeText=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const heroes=[
 ['wombat','Wombat','Front line',12,109,.63,4,79,6,'Quake','battle','#ffaf52',0,'Sweep a flaming sword. Quake repels enemies and briefly shields you.',[
 ['Iron Fortress','shield','Gain 5 HP. Reflect 10 damage (10/8/6/4 by region in normal Expedition). Quake restores a shield once per wave in Quick Hunt and after the grove in campaigns. Assist restores it every cast.'],['Magma Burrower','ember','Ignite enemies and leave a trail of lava whenever you dodge.'],['Earth Titan','claw','Every sword swing fires three piercing rock waves.']]],
 ['roo','Kangaroo','Skirmisher',10,132,.71,3.0,208,5.5,'Burst','swirl','#a4ffd2',0,'Throw a boomerang that hits twice. Burst throws ten in a circle.',[
 ['Thunder Striker','bolt','Throw twin boomerangs. Each third throw calls lightning.'],['Wind Dancer','bolt','Dodges end with a 14-damage kick. Dodge twice as often.'],['Sun Champion','sun','Returning blades explode on impact.']]],
 ['cockatoo','Cockatoo','Storm caller',10,138,.74,3.55,161,6.5,'Storm','bolt','#9ae6ff',0,'Chain lightning through three foes. Storm strikes the entire arena.',[
 ['Stormcaller','bolt','Lightning chains to five more targets.'],['Frostwing','frost','Lightning slows targets. Storm freezes them for 3 seconds.'],['Solar Phoenix','sun','Strike twice. Revive once in a blaze of fire with half HP.']]],
 ['platypus','Platypus','Venom caster',11,119,.64,3.6,184,7,'Riptide','frost','#66f8e5',40,'Fire venom bubbles that poison foes. Riptide sends out a slowing tidal wave.',[
 ['Venom Lord','leaf','Bubbles burst in a poison cloud.'],['Tidal Guardian','frost','Triple venom damage. Riptide creates a whirlpool.'],['Abyss Walker','moon','Fire three bubbles and cloak yourself for longer on a dodge.']]],
 ['koala','Koala','Gum weaver',11,100,.87,3,181,8,'Bloom','leaf','#aafa7d',65,'Launch a pair of enchanted leaves. Bloom restores 1 HP and snares nearby enemies.',[
 ['Ancient Druid','leaf','Fire four leaves. Bloom creates a thorn garden.'],['Moon Healer','heart','Heal 1 HP every 7 seconds and gain 3 max HP.'],['Eucalyptus Sage','fang','Leaves pierce enemies and summon thorns.']]],
 ['echidna','Echidna','Quill knight',13,99,.92,3.4,152,6,'Bristle','shield','#ffd875',85,'Fire quills all around you. Bristle grants armour and releases a heavy volley.',[
 ['Thorn Titan','claw','Double quills. Bristle plants a ring of thorns.'],['Crystalback','shield','Gain 6 HP and reflect 12 damage. Freeze attackers.'],['Spike Reaper','claw','Quills pierce foes and deal 60% more damage.']]],
 ['devil','Tasmanian devil','Berserker',11,138,.42,3.2,74,6,'Frenzy','claw','#ff776a',110,'Rake enemies with your claws. Frenzy doubles attack speed and caps contact damage at 1 for 3 seconds.',[
 ['Blood Moon','moon','Recover 1 HP every 10 defeats.'],['Infernal Beast','ember','Slash a full circle with extra reach and ignite foes.'],['Shadow Berserker','ember','Frenzy lasts longer. Critical hits deal triple damage.']]],
 ['quokka','Quokka','Sun keeper',9,119,.59,3.4,184,7,'Daybreak','sun','#ffe476',135,'Fire bouncing sunbeams. Daybreak pulls in drops and blasts nearby foes.',[
 ['Spirit Keeper','sun','Sunbeams bounce to four more enemies.'],['Golden Guardian','wing','Three orbiting stars guard you and intercept projectiles.'],['Swarm Master','wing','Faster Daybreak launches sparks. Heal 1 HP up to once every 7 seconds.']]],
 ['cassowary','Cassowary','Wind blade',11,143,.66,4.1,135,5,'Stampede','boots','#77c3ff',160,'Slice lines of enemies with wind blades. Stampede launches a flurry of kicks.',[
 ['Blade Runner','crown','Launch a second, wider blade.'],['Jungle King','wing','Stampede becomes a 360° kick with double force.'],['Tempest Knight','bolt','Double damage up close. Dodging summons a lightning strike.']]],
 ['thylacine','Thylacine','Ghost hunter',11,132,.49,4.1,94,6,'Blink','claw','#71ffe4',400,'Sweep with ghost claws. Blink through enemies in your movement direction to strike them.',[
 ['Dusk Prowler','moon','Stay invulnerable for 1.35 seconds after Blink.'],['Echo Hunter','star','Blink leaves an echo that explodes after a short delay.'],['Sun Phantom','sun','Fire twelve sun shards when you emerge from Blink.']]]
].map(([id,name,role,hp,speed,rate,power,range,cd,skill,ico,color,cost,info,evos],index)=>({id,name,role,hp,speed,rate,power,range,cd,skill,ico,color,cost,info,evos,index}));
const biomes=[
 ['Gumlight Grove','shade','Hollow Diprotodon','The grove has fallen silent. Follow the last fireflies and free its heart.','The gum trees bloom again. Orange dust drifts in from the west.','#94eba4'],
 ['Redstone Range','scorpion','Infernal Megalania','Cross the red dunes before the last spring dries up.','Rain reaches the range. The river is flowing back to the wetlands.','#ffb270'],
 ['Rainveil Marsh','serpent','Billabong Leviathan','Trace the poisoned current to the crocodile in the reeds.','Clean water reaches the roots. One last shadow remains.','#74e4ee'],
 ['Moonfall Vale','stag','Hollow Gum King','The last heart beats beneath the roots of the Hollow Gum King.','Light returns to the vale. The four hearts are beating as one.','#d7acff']
].map(([name,boss,title,story,end,color])=>({name,boss,title,story,end,color}));
const enemies={
 wisp:['Wisp','Drifts straight towards you. Keep moving and let it follow you into your attacks.',3,40,22,11],
 bat:['Duskwing','Weaves from side to side. Turn sharply to shake it off.',2.4,74,22,11],
 thorn:['Briarback','Shoots a fan of three thorns. Step between the pink shots.',8,28,29,15],
 moth:['Moon moth','Hovers at range and fires aimed volleys. Close in or sidestep.',5,47,26,13],
 snapper:['Reed snapper','Waits, then lunges along a marked path. Dodge sideways.',10,43,30,15],
 shade:['Hollow Diprotodon','A giant marsupial. Sidestep its charge and dodge each new row of tremors.',155,43,74,27],
 scorpion:['Infernal Megalania','A goanna that leaves flames in its wake. Step across its path before it charges.',222,46,82,27],
 serpent:['Billabong Leviathan','Vanishes underwater. Leave the ripples before its jaws snap shut.',298,51,86,29],
 stag:['Hollow Gum King','An ancient gum tree. Circle its roots and clear the summoned shadows before its last stand.',438,53,90,31]
};
const pals=[
 ['Sugar glider','wing','Fires a homing spark every 1.6 s.','#ffde8a'],
 ['Fairy wren','frost','Slows nearby enemies with a gust every 4 s.','#76e4ff'],
 ['Honey possum','heart','Heals 1 HP every 14 s.','#ff8e92'],
 ['Firefly','star','Strikes with a flash every 3 s.','#fffd8d']
];
const buildings=[
 ['Heartwood','heart','Start with 1 more HP per level.',[60,195,340,560]],
 ['Forge','battle','Add 6% attack damage per level.',[75,200,390,615]],
 ['Windmill','wing','Charge specials 5% faster per level.',[90,255,440]],
 ['Seed store','seed','Earn 15% more seeds per level.',[100,260,450]],
 ['Watchtower','book','Gain an extra gift reroll per level.',[95,355]],
 ['Spring','leaf','Heal 1 extra HP per level after every even wave.',[145,475]]
];
const gifts={
 returner:['River boomerang','wing','Throw a returning blade every 4.2 seconds.',1],
 might:['Flame edge','battle','Deal 18% more attack damage.',5],
 speed:['Quick strikes','bolt','Attack 13% faster.',4],
 reach:['Long reach','wing','Extend attack range by 16%.',3],
 life:['Ironbark','heart','Gain 3 max HP and recover 4 HP.',4],
 focus:['Wild energy','star','Reduce special cooldown by 15%.',3],
 orbit:['Orbiting embers','ember','Add a circling fireball that burns enemies.',4],
 regen:['Gum nectar','leaf','Heal 1 HP every 13 seconds per rank.',2],
 swift:['Swift paws','boots','Move 12% faster and heal 2 HP.',3],
 crit:['Keen eye','claw','Gain 12% critical chance.',4],
 frost:['Cold snap','frost','Every fourth strike slows surrounding foes.',2],
 suck:['Seed magnet','magnet','Pick up drops from 50 pixels farther away.',2],
 blast:['Wildfire','sun','Every fifth defeat triggers a fiery blast.',3],
 venom:['Adder fang','fang','Attacks leave a damaging poison.',3],
 ward:['Shell ward','shield','Block one hit at the start of each wave per rank.',3],
 moon:['Moonstep','moon','Dodge 20% sooner and burn a path behind you.',3]
};
const combos=[
 ['orbit','frost','Frostfire','Your fireballs freeze on contact.'],
 ['crit','venom','Night venom','Critical strikes spread venom nearby.'],
 ['blast','reach','Fire front','Wildfire explosions double in radius.'],
 ['swift','moon','Star trail','Dodges fire sparks in every direction.'],
 ['suck','regen','Sweet harvest','Every sixth seed restores 1 HP.']
];
const modes={
 story:['Expedition','20 waves · about 10–12 min','Choose a route after each boss. Find companions and lost treasure.'],
 quick:['Quick hunt','Five waves · about 2 min','Battle the Hollow Gum King in a short run.'],
 wild:['Wildfire','Hard mode · 20 waves','Tougher enemies, faster attacks and double seeds.'],
 daily:['Daily trail','Five waves · fixed hero and seed','Compete against your best score with a fresh challenge each day.'],
 weekly:['Weekly boss','One boss · fixed guardian','Beat the clock and earn 3 stars on your first win each week.'],
 endless:['Endless','Survive as long as you can','A stronger boss every five waves. Bank your seeds when you retire.'],
 legend:['Legendary','Extreme · 20 waves','Armoured bosses, denser waves and triple seeds.'],
 trial:['Guardian trial','Recruit a guardian','Pass the guardian’s trial.']
};
function fresh(){return {v:1,seeds:0,unlocked:[0,1,2],levels:buildings.map(()=>0),runs:0,kills:0,wins:0,quick:0,wild:0,record:0,seen:{},saved:[],cleared:[],masters:[],last:0,mode:'story',guide:true,run:null,achieved:[],forms:[],synergy:[],bestWave:0,daily:{},bestChain:0,target:'',board:null,works:[],paths:[],weekStars:0,passedTrials:[],legend:0,forged:[],trials:{},settings:{trail:'off',lootLabels:true,quality:1,haptic:false,solo:false,layout:{},music:true,sfx:true,shake:true,assist:false,left:false,large:false}}}
