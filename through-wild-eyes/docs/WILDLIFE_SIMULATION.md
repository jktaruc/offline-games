# Simulation boundary

Phase 1 has unlimited Free Roam. No physiological drain, feeding, damage, AI colony, offspring or simulated season is active. The following describes later work.

## First shared simulation

A local world clock, season and seeded event stream belong to the park. Separate per-animal state stores species, stage, safe contact, energy, hydration, hunger, security, learned sites and social history. Update needs at 2 Hz with bounded elapsed time. Pause suspends the clock. Never apply offline starvation. Derive health consequences only from sustained deficits and use contextual warnings. Relaxed disables penalties, Normal adds recoverable costs, Challenging reduces reserves, and a simulation preset needs defensible calibration.

Each site declares habitat, permitted diet, position, available portions, renewal time, seasonal window, active hours, disturbance and safe approaches. Reserve and consume a portion once on contact. A seed patch can attract a cockatoo flock by day. Flowering gums can attract flying foxes at dusk. Carry pollen between distinct compatible trees. These events describe a simplified relationship, without asserting a real tree species or guaranteeing fertilisation. A depleted site or recent disturbance should change the best route. Label optional directional cues as guidance.

## Progression and tests

Start with a five-minute morning route from a branch to seeds, flock and shelter. Contrast a dusk flight from a hanging roost to nectar and back. Give a safe recovery option. Compare repeated flights with identical inputs and seed. Check resource contention, renewal, drinking at safe banks, rest, interrupted approaches and dusk returning to dawn. Test that a disturbance changes the next destination. Nearby animals can choose rest, forage, follow, investigate, flee or return at 4 Hz and distant groups can aggregate at 0.25 Hz.

Future saves need a schema version, validated migration, per-species records and an account-wide journal of discoveries. Persist the last safe contact rather than resuming inside geometry. Offer local export/import with bounds checks. Never write to Explorer or prototype storage keys. Phase 1 stores preferences only.
