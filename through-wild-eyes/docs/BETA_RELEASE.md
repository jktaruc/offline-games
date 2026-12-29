# Through Wild Eyes · Beta verification

The Phase 4 environmental benchmark received owner approval. See [the earlier phase reports](BETA_POLISH.md) for the original views, staged changes and limitations.

## 5 · Encounters and sound

The same two foraging groups now take turns dipping towards crops, seek quieter sites in brief gusts and react to the same visitor and crop state regardless of frame rate. The clock shifts gusts each day. Follow a group for a richer crop, or stay when it leaves. Living World announces wind and the opening of blossoms. Free Roam remains unpressured.

Changes cover ecosystem.js, foraging.js, motion.js, game.js, river.js, sw.js and the ecosystem tests. The new river, rustle, footfall and wildlife cues use Web Audio noise and short oscillator envelopes written for this game. Splash noise now reuses one buffer. There are no downloaded samples or additional visible agents. The call timbres, times, locations, shelter preferences and food bonuses are game approximations.

42 Node cases passed. Chromium and WebKit followed a visitor displacing the flock, watched it return and checked nectar and food renewal. The opening flock draw remained at 34 calls and 124,580 triangles. Chromium passed the four approved Duck views, including the 25-draw swim. Sound balance still needs human listening on mobile speakers. Next, extend the river guide to the other three modes.
