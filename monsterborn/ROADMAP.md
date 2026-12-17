# MONSTERBORN · Ronin Lab development roadmap

Greenmire starts with a goblin who fears a wolf. Each new capability should change what that goblin can survive, whom they can protect, or how the world responds to them. Phase 1 is preserved on ronin/monsterborn-phase1. The development branch ronin/monsterborn-phases-2-9 builds on that checkpoint. See [the playtest notes](DEVELOPMENT.md) for implemented changes and checks. The gates below describe acceptance goals. Human review remains open for Phases 1–9. Phase 10 is future work.

## Release process

- Inspect the relevant code and existing saves. Write a focused plan and agree on a playable outcome for the phase.
- Keep the current Canvas 2D engine, embedded pixel art, campaign, geography, controls and local saves. Add defaults when loading new fields. Preserve the two save slots and the meaning of old counters.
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
