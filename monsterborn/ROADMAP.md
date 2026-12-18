# MONSTERBORN · Ronin Lab development roadmap

Greenmire starts with a goblin who fears a wolf. Each new capability should change what that goblin can survive, whom they can protect, or how the world responds to them. Phase 1 is preserved on ronin/monsterborn-phase1. The development branch ronin/monsterborn-phases-2-9 builds on that checkpoint. See [the playtest notes](DEVELOPMENT.md) for implemented changes and checks. The gates below describe acceptance goals. The Phase 10 demo and Phase 11 warband work are in main. Phase 12 is the current playtest. See the [change log](CHANGELOG.md).

## Release process

- Inspect the relevant code and existing saves. Write a focused plan and agree on a playable outcome for the phase.
- Keep the current Canvas 2D engine, embedded pixel art, campaign, geography, controls and local saves. Add defaults when loading new fields. Preserve the campaign, woodland and field-test slots and the meaning of old counters.
- Work in small commits. Add targeted tests and rerun the Phase 1 route. Play from a fresh start and a continued campaign on desktop and touch. Inspect captures at portrait, landscape and desktop sizes. Verify the offline cache upgrade using the previous release. Record remaining risks and checkpoint on a branch.
- Human playtesting determines acceptance and release readiness. Keep main and Pages stable until release approval.

## 2 · Pixel-art consistency

Use the cave, clearing and camp as comparison scenes. Inventory atlas scale, visible bounds, shadows, animation direction, equipped poses, lighting and layering in the campaign. Compare the same location in campaign and preview. Reuse the embedded sheets, gesture, stageSprite, formSprite, spriteTop, terrainPatch and canopy. Retain approved assets and collision footprints. Move title previews behind an explicit development option and remove the public chapter synopsis and future campaign reveals while retaining the story and preview saves.

**Gate** — Inspect matching day, night, combat and walking captures in each biome. Verify crisp silhouettes and weapon motion, no navigation regressions, and a spoiler-free first visit.

## 3 · Exploration and combat

Start with a boar, a wolf and an adventurer. Tune anticipation, directional reach, recovery, flinch, impact, pursuit and retreat using MOB, doAttack, doSkill, hit, damage effects, the Alpha's routing, boss telegraphs and outfits. Give wildlife, rival goblins, tribes, humans, elites and bosses distinct decisions and readable tells. Extend seen, reveal, caches, landmarks and STRAYS with small discoverable stories such as an abandoned camp, a hidden cave, a shrine or an injured monster. Reveal hints locally.

**Gate** — A first-time player can evade a telegraph, judge attack range, find an equipment upgrade and discover an optional encounter without future objectives being revealed. Compare damage, time to defeat, escapes and discovery rates across input types.

## 4 · Evolution through behaviour

Reconcile FORMS, TRIALS, nextForms, lineage, rite and the sprite/skill tables before adding forms. Hobgoblin already leads to Warlord or Berserker, Shaman to Hexer or Stormcaller, and Sneak to Assassin or Trapmaster. The current tier-four King has no parent restriction. Leadership already contributes to Warlord and King trials. Preserve those routes, requirements and earned eligibility. Prototype optional feats alongside them, including risky weapon victories, magic used effectively, unseen exploration and loyalty earned through rescue. Reveal later choices through discovery. Test alternative end states for each branch before changing any route.

**Gate** — Reload old saves at every tier and complete existing rites. Two different play styles yield distinct viable identities, with visible forms, attributes, abilities, equipment access, authority, reputation, dialogue and faction reactions.

## 5 · Recruitment and hierarchy

Build on rescue, nameMob, bossSubmit, addFol, folXp, jobs and follow/guard orders. Start with one named companion whose food, shelter, rescue or negotiation history affects loyalty. Model strength, reputation and authority separately. Add refusal, retreat, challenge and reconciliation. Expand field roles to gathering, hunting, patrol, defence, training and scouting with role-specific experience and evolution. Persist stable identities, names and progress.

**Gate** — Recruit by combat and by helping. Observe different reactions to an unsafe order. Recover the same companions, roles, history and earned growth after defeat and offline reload.

## 6 · Tribes and territory

Start with one existing chief and a contested resource. Extend boss state, Ssarak dialogue, encounter flags, map landmarks and faction-specific spawns. Add trade, diplomacy, alliances, intimidation and challenge alongside conquest. Resolve leadership loss through surrender, integration, fragmentation or resistance. Tie territory benefits to local responsibilities.

**Gate** — Peaceful and hostile routes both change control, access and obligations. Reloading cannot duplicate rewards, leaders or followers.

## 7 · Human communities

Expand the east road, human MOB roles, supply caches, raids and totem defence. Prototype a village with a farmer, merchant, guards and a wandering party. Let reputation and witnessed actions influence avoidance, intermediary trade, negotiations, defensive escalation, hunters and military responses. Keep the original campaign playable while testing paths that avoid a forced siege.

**Gate** — Repeat the same approach as a protector and a raider. Verify different human decisions, a sustainable peaceful path and proportionate retaliation.

## 8 · Monster nation

Proceed only after playtesting supports the personal adventure, combat, evolution and recruitment loops. Extend G.vil, job production, G.acc, BLD, SLOTS, villageMenu and raid defence one field-visible change at a time. Connect population, food, housing, workshops, trade, tribal relations and military duties to visits, expeditions and defence.

**Gate** — A player can fix a shortage or defend an outpost in person, see the result in the world and resume exploring without repeated management screens.

## 9 · Living world

Use rng, zoneAt, spawnTick, time of day and raid timers as starting points. Persist a separate simulation seed and compact regional events. Test hunting, migration, travelling merchants, adventurer parties, alliances, resource competition, defensive improvements and ownership changes. Simulate nearby actors in detail and apply bounded, deterministic updates to distant regions. Avoid device-clock dependence.

**Gate** — Replay the same seed and inputs through save/load. Compare outcomes, worst-frame time, memory and save size on mobile. Ensure distant events cannot silently invalidate active story objectives.

## 10 · Commercial demo

Time a 30–60 minute route through awakening, danger, equipment, goblin contact, recruitment, a meaningful rite, a rival leader and visible settlement influence. Use the current quest callbacks, dialogue, fog, offline shell and regression route. Tune onboarding from observed confusion, then review touch comfort, input accessibility, contrast, reduced motion, audio, impact and performance. End on an earned change in status with more to discover.

**Gate** — Independent timed sessions on desktop and real mobile hardware complete the route. Verify production assets, performance, accessibility, offline launch, updates, old saves, interrupted sessions and all previous regressions. Record the tested commit and remaining release risks before publishing.

## 12 · Return to the northern trail

Work from main 3838071 (Phase 11C). Preserve the Canvas engine, map grid, all three device-local slots and embedded art. See [the Phase 12 record](PHASE12.md). Each checkpoint needs a playable browser build, control-driven checks, visual inspection and a commit.

| Checkpoint | Reuse and acceptance |
| --- | --- |
| 12A · Field fixes | Extend the worker, save routine, sprite masks, actor spacing, pathfinding and orders. A returning campaign can update safely, identify Fern, target a wolf through foliage and issue six orders without pausing. Recheck exits and intentional harvests. |
| 12B · Northern trail | Extend seeded terrain, sites, fog and map travel. A player can follow a visual clue to a lasting reward, read the map without shifting the controls and still walk every existing approach. |
| 12C · Companions | Extend the roster, duties, rescue and role AI. Show identity, milestones and individual care. Test an alternate recruit and travel, battle, save and recovery together. |
| 12D · Authority and rites | Surface standing and earned powers. Retain every original rite and prior evolution. Check alternate deeds through an actual first transformation and preserve a named companion through a personal evolution. |

**Stop after 12 for a player decision.** Check the route blind, first evolution, companion behaviour and real installed iPhone Safari before any expansion or release.

## 13–15 · Future gates

- **13 · Rival tribes and first settlement.** After approval, deepen existing border negotiations, disputes, chiefs, surrender and the village work loop. Test peaceful unification and resistance, storage, training, defence and expeditions without tying the player to camp.
- **14 · Frontier and first conquest.** Build from Eastford, the merchant, farmers and patrols. Give ranked adventurer teams distinct jobs and alternatives to fighting. Compare alliance, negotiation, intimidation and siege outcomes, including resistance, trade and guild responses.
- **15 · Living world.** Only once village conquest is enjoyable and stable, extend seeded active-play turns with selective diplomacy, migration, night events, territorial consequences, companion growth and local quests. Budget mobile frame time and verify deterministic reloads.

## Campaign expansion

Follow [the audit, acceptance checks and playtest record](CAMPAIGN.md). Preserve phase12f-01 as the reference build.
Field controls and the Phase 12f upgrade check are complete. See the campaign record for limitations.
Combat and equipment gates passed in Chromium, including the weak-kit run and a separate crafting scenario.
The original evolution tree now accepts additional campaign deeds. All six specialist routes have browser checks.
Companion duty progression and food recruitment are implemented. Longer personal stories remain open.
Work, southern treaty terms and supply-funded travel passed both campaign replays. Further expansion is optional after the ending.
The first four optional human holdings, ranked encounters, trust, supplies and a second route to the last King requirement are playable. Persistent guild politics and independent kingdoms are deferred.
The alpha retains the original art and adds reduced motion, clearer phone labels and lossless background compression. Wider animation work and physical-device performance profiling remain open.
Phase 9 covers two fresh, control-driven routes and prepared encounters. Phase 10 includes the six-file alpha, versioned caches and local offline continuation. Verify Pages separately for the released commit. Physical phones, Safari, first-time balance feedback and long-session stability remain open.
