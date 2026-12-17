# Greenmire · Phase 12 playtest record

## Baseline

The workspace began at d3c7b63. GitHub main and ronin/monsterborn-phase11 both pointed to 3838071f6d71c75673f6893fdd02454135f5b5b4, worker phase11-03. Created ronin/monsterborn-phase12 from that main. The public Pages host was denied by the environment proxy, so this identifies the source revision only. No repository AGENTS.md or installed Ronin Lab specialists were found.

Before game changes all four Chromium Playwright scripts passed, including seven Git-history worker upgrades, the desktop and touch opening, fog routes, injuries and tactical scenarios. The latter use focused fixtures. Keep the distinction between campaigns and scenario setups.

- One HTML document contains game logic, 19 image payloads, CSS and synthesised audio. The old worker serves cached HTML first, immediately claims clients and lacks an update listener in the old page. A new worker alone cannot put a banner inside an already executing legacy page or ask it to save. Never force navigation of that client.
- Sprite feet already drive depth. Only some canopy frames use the alpha mask. Other structures approximate overlap against just the player. Tags are drawn beneath foreground objects, and party names disappear in larger fights. Direct taps on resource tiles suppress enemy selection.
- A* and travelling formations exist. Check off-centre starts, stale moving targets, long follower detours and melee through cover. Keep manual movement able to break a chase. Party already dispatches six orders but pauses play.
- Existing sites include the gallery, abandoned camp, Echo stone, bog iron, Fern and tribal banners. The map supports fog and walking on seen ground. Its changing legend shifts controls. Extend these systems in place.
- Existing followers have saved IDs, temperament, loyalty presented as trust, duties, combat roles and automatic level-six forms. Standing and physical authority already affect negotiations. All three early lineages have specialist moves, alternate deeds and a transformation sequence. Preserve established trials and existing late-game systems. Later expansion is gated.
