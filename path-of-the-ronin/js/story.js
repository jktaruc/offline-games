// Game data (story only)
const game = {
  start: {
    title: "The Crossroads",
    text: `The wind carries the scent of pine as you stand before an old dirt road.
Your armor is worn. Your master is long gone.

You are a Ronin now.

Ahead, the path divides:

To the left: a dark forest, its canopy swallowing the moonlight.
To the right: a small village, lanterns flickering in the night.
A faint ribbon of river-glow runs between forest and fields.

Where will you walk?`,
    choices: [
      { label: "Enter the silent forest.", next: "forest_intro" },
      { label: "Head toward the village lights.", next: "village_intro" },
      { label: "Follow the river that glimmers between forest and fields.", next: "river_path_intro" },
      { label: "Sit at the crossroads and steady your breath.", next: "crossroads_meditate", stats: { discipline: 1 } }
    ]
  },

  /* ===== FOREST ROUTE ===== */

  forest_intro: {
    title: "The Silent Forest",
    text: `You step beneath the trees. The moon disappears behind the thick canopy.
Every sound becomes sharp: your own footsteps, the whisper of leaves,
the distant hoot of an owl.

After a time, you see it:

A lone paper lantern hangs from a twisted branch.
Beneath it, a hooded figure kneels, perfectly still.

And off to the side, half-buried in roots:
a wooden oni mask, its carved fangs catching the faint light.

Deeper in the dark, an older path curves away,
marked by frayed rope charms swaying without wind.`,
    choices: [
      { label: "Approach the figure openly.", next: "forest_approach" },
      { label: "Call out and announce yourself.", next: "forest_call" },
      { label: "Stay hidden and observe quietly.", next: "forest_observe" },
      { label: "Hand on sword. Prepare to strike first.", next: "forest_reckless", stats: { strength: 1 } },
      { label: "Examine the strange oni mask by the roots.", next: "oni_mask_intro" },
      { label: "Leave lantern and mask. Follow the older, deeper path.", next: "forest_deep_path", stats: { discipline: 1 } }
    ]
  },

  oni_mask_intro: {
    title: "Whispering Wood",
    text: `You step away from the lantern's glow and kneel by the roots.

The mask is old, but the paint is fresh:
white bone, black horns, red eyes carved deep.

When your fingers brush the wood, the forest seems to hold its breath.

A whisper curls at the edge of your thoughts:
"Power is only a choice away, Ronin."`,
    choices: [
      { label: "Put the oni mask on.", next: "oni_mask_wear", stats: { strength: 1, honor: -1 } },
      { label: "Carry it, but do not wear it.", next: "oni_mask_carry", stats: { discipline: 1 } },
      { label: "Destroy it here and now.", next: "oni_mask_break", stats: { honor: 1 } }
    ]
  },

  oni_mask_wear: {
    title: "Edge of Control",
    text: `You raise the mask and press it over your face.

For a moment, there is only the smell of old wood.

Then heat.

Red seeps into your vision. Your pulse hammers.
You feel stronger—faster—like your muscles answer thought before intention.

But beneath that strength, a pull:
a tide dragging you toward violence.`,
    choices: [
      { label: "Give in. Let the oni guide your blade.", next: "ending_oni_curse" },
      { label: "Fight it. Bend the mask to your will.", next: "ending_oni_power", require: { discipline: 2 } }
    ]
  },

  oni_mask_carry: {
    title: "Burden of Power",
    text: `You wrap the mask in cloth and tie it to your belt.

Its weight is wrong for wood—heavier,
like you are carrying a decision that has not yet been made.

With each step, you feel it there.
Waiting.

Sometimes, when the trees grow close and the wind dies,
you think you hear it breathe.`,
    choices: [
      { label: "Ignore it. Return to the forest lantern.", next: "forest_approach" },
      { label: "Listen to its whispers as you walk.", next: "oni_mask_whisper_walk", stats: { discipline: -1, strength: 1 } }
    ]
  },

  oni_mask_break: {
    title: "Splintered Curse",
    text: `You place the mask on a flat stone.

For a moment, you hesitate.
If the whisper is real, breaking it may invite its anger.

You breathe out once.

Then bring your heel down.

The mask shatters. The forest exhales.
A cold wind passes through you and is gone.`,
    choices: [
      { label: "Walk back toward the lantern light.", next: "forest_approach" }
    ]
  },

  ending_oni_curse: {
    title: "The Red Hunger",
    text: `The mask drinks deep from your doubt.

In battle, you are unstoppable.
Every hesitation burned away in a red haze.

But the longer you wear it,
the harder it is to remember who wanted this power in the first place.

Stories spread of a demon in human armor
who leaves only silence where villages once stood.

They say the eyes glow like coals in the dark.`,
    ending: true,
    endingLabel: "Ending – Oni-Bound Ronin",
    choices: [
      { label: "Awaken somewhere else. (Restart)", next: "start", reset: true }
    ]
  },

  ending_oni_power: {
    title: "Mask of the Guardian",
    text: `You plant your feet, breathe, and let the rage crash against your discipline.

You do not run from the power.
You refuse to be moved by it.

Slowly, the heat settles into your limbs like coals banked under ash.

When you lift the mask away, its colors are faded,
but when you wear it in battle, your strikes land with impossible clarity.

In time, people whisper of a nameless Ronin
whose mask gleams pale in the torchlight
as they stand between villages and the monsters that stalk the edges of the map.`,
    ending: true,
    endingLabel: "Ending – Masked Guardian",
    choices: [
      { label: "Hang the mask and rest. (Restart)", next: "start", reset: true }
    ]
  },

  forest_approach: {
    title: "Bold Steps",
    text: `You walk forward without hiding.

The figure speaks without lifting their head:
"Bold. But boldness without skill kills quickly."

They stand in a single smooth motion, drawing a katana that catches the lantern light.

A warrior. Not a beggar, not a traveler.

They lower into a stance and face you.`,
    choices: [
      { label: "Ready your sword and face them.", next: "duel_intro" }
    ]
  },

  forest_call: {
    title: "The Challenge",
    text: `"Identify yourself," you call.

The forest swallows your voice for a moment.

Then the hooded figure answers,
"If you seek a name, you have forgotten your own."

They stand and draw their blade. The air grows sharp.

A duel is coming.`,
    choices: [
      { label: "Draw your blade and prepare.", next: "duel_intro" }
    ]
  },

  forest_observe: {
    title: "Hidden Eyes",
    text: `You fade into the shadows and slow your breathing.

The lantern flame bends sideways, flickering without wind.

Then you notice it:
the figure's shadow stretches too far—longer than the lantern should cast.

A technique only a trained warrior would know.

The figure lifts their head slightly.

"You hide well, Ronin," they say softly.

They turn directly toward you.`,
    choices: [
      { label: "Step out of hiding and face them.", next: "duel_intro", stats: { discipline: 1 } }
    ]
  },

  forest_reckless: {
    title: "Reckless Steel",
    text: `You explode forward, blade flashing from its sheath.

For a heartbeat, you think you have the advantage.

Then everything goes wrong.

The hooded figure moves faster than your eyes can follow.
Your strike is deflected. A cold line of pain cuts across your ribs.

You stumble. The forest spins.

The hooded warrior exhales once, calm and controlled.

"A life spent rushing is a life cut short," they murmur.

Your vision collapses into darkness.

Your journey ends here.`,
    ending: true,
    endingLabel: "Early Ending – Forest Death",
    choices: [
      { label: "Fall… then rise again. (Restart)", next: "start", reset: true }
    ]
  },

  forest_deep_path: {
    title: "Deeper Roots",
    text: `You turn away from lantern, warrior, and mask,
following the older path into the dark.

Rope charms sway overhead, cracked and faded.
Some hang by a single thread.

The air grows colder, but not hostile—
as if the forest is measuring your steps.`,
    choices: [
      { label: "Follow the faint sound of a wooden chime.", next: "forest_deep_omens", stats: { discipline: 1 } },
      { label: "Walk toward a distant glow between the trunks.", next: "forest_shrine_approach", stats: { honor: 1 } },
      { label: "Turn back toward the lantern and figure.", next: "forest_intro" }
    ]
  },

  forest_deep_omens: {
    title: "Whispers in the Canopy",
    text: `A carved bell dangles from a low branch,
cracked but still capable of sound.

It rings once as you pass, though you do not touch it.

Shapes watch from the higher branches:
not beasts, not quite human.

The path ahead bends toward a soft amber light.`,
    choices: [
      { label: "Follow the omens toward the light.", next: "forest_shrine_approach", stats: { discipline: 1 } },
      { label: "Bow once to the unseen watchers and retreat.", next: "forest_intro", stats: { honor: 1 } }
    ]
  },

  forest_shrine_approach: {
    title: "Old Shrine in the Green",
    text: `Moss-covered stone lanterns mark the edge of a forgotten shrine.

A small wooden hall leans under the weight of years.
Its paint has long since peeled away.

Yet the offering box is clean.
Recent footprints mar the dust around it.

The air smells of incense and rain.`,
    choices: [
      { label: "Step into the courtyard and kneel before the hall.", next: "forest_shrine_prayer", stats: { honor: 1 } },
      { label: "Circle the shrine's boundary, careful not to cross it.", next: "forest_shrine_trial", stats: { discipline: 1 } },
      { label: "Leave an unspoken bow and return to the main forest path.", next: "forest_intro" }
    ]
  },

  forest_shrine_prayer: {
    title: "Quiet Offering",
    text: `You kneel on worn stone.

There is no priest.
Only a faded wooden plaque and the sound of wind in the trees.

You place your hands together.

What do you offer?`,
    choices: [
      { label: "Offer your strength to something greater.", next: "forest_shrine_trial", stats: { strength: 1 } },
      { label: "Offer your honor and the weight of your regrets.", next: "forest_shrine_trial", stats: { honor: 1 } },
      { label: "Offer your discipline—your willingness to change.", next: "forest_shrine_trial", stats: { discipline: 1 } }
    ]
  },

  forest_shrine_trial: {
    title: "The Rooted Vision",
    text: `Your eyes close without your command.

When they open again, the shrine is gone.

You stand in a forest of stone pillars, each carved with single characters:

Strength.
Honor.
Discipline.

One pillar is cracked through the center,
ready to fall with the next hard wind.`,
    choices: [
      { label: "Brace the cracked pillar with your own shoulders.", next: "ending_forest_shrine_guardian", stats: { strength: 1, honor: 1 } },
      { label: "Step back and let the pillar fall, trusting what comes after.", next: "ending_forest_shrine_stillness", stats: { discipline: 1 } },
      { label: "Walk away from the pillars into the mist between them.", next: "ending_forest_lost" }
    ]
  },

  ending_forest_shrine_guardian: {
    title: "The Shrine's Silent Guardian",
    text: `You press your back against the stone.

It is heavier than any weight you have ever carried,
but you do not move.

Cracks grind.
Dust rains onto your shoulders.

Something in the air shifts—
a quiet acknowledgment.

When your vision clears,
you stand once more before the old shrine,
the crack in its central pillar newly sealed with pale, fresh stone.

From that day on, travelers speak of a Ronin
who appears at crumbling shrines and holds the sky up a little longer.`,
    ending: true,
    endingLabel: "Ending – The Shrine's Guardian",
    choices: [
      { label: "Walk once more beneath the trees. (Restart)", next: "start", reset: true }
    ]
  },

  ending_forest_shrine_stillness: {
    title: "The Stillness After Collapse",
    text: `You step aside.

The cracked pillar falls with a dull, final sound.

Dust rises, then settles.
No lightning. No curse.
Only a new shape in the landscape.

You realize not everything that breaks is a tragedy.

Some things must fall so others can stand.

You leave the vision lighter,
moving between shrines and villages as a quiet presence,
helping people accept what cannot be held upright forever.`,
    ending: true,
    endingLabel: "Ending – Stillness After the Fall",
    choices: [
      { label: "Return to the path with new eyes. (Restart)", next: "start", reset: true }
    ]
  },

  ending_forest_lost: {
    title: "Lost Among Symbols",
    text: `You walk away from the pillars.

The mist thickens until even your own hands are distant.

Words lose meaning.
Names blur.
Years pass like drifting leaves.

In every life you touch afterward,
people sense a strangeness in your gaze,
as if you stare through their faces into some unseen script
written behind the world itself.

You walked away from strength, honor, and discipline,
and found a fourth thing with no name.`,
    ending: true,
    endingLabel: "Ending – Lost Among Symbols",
    choices: [
      { label: "Seek the pillars again in another life. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== ONI WHISPER PATH ===== */

  oni_mask_whisper_walk: {
    title: "Steps with a Shadow",
    text: `You walk.

The mask thumps softly against your hip,
in rhythm with your stride.

At first, there is only the sound of leaves and your own breath.

Then a voice, close to your ear:

"All these trees, all these villagers, all these bandits...
and still you hesitate."`,
    choices: [
      { label: "Answer the voice. Ask what it wants.", next: "oni_mask_bargain", stats: { strength: 1 } },
      { label: "Ignore it and tighten the cloth around the mask.", next: "forest_approach", stats: { discipline: 1 } },
      { label: "Untie the mask and hurl it into the dark.", next: "ending_oni_renounced", stats: { honor: 1 } }
    ]
  },

  oni_mask_bargain: {
    title: "The Quiet Bargain",
    text: `"I want what you want," the voice purrs.
"To never feel weak again."

Images flash at the edge of your thoughts:
bandits fleeing before you,
Hana's blade turned aside like a child's toy,
villages bowing as you pass.

"I will not ask you to be cruel," it says.
"Only to stop pretending you're not already dangerous."`,
    choices: [
      { label: "Accept its terms—power in exchange for honesty.", next: "forest_approach", stats: { strength: 2, honor: -1 } },
      { label: "Refuse. You will not share your name with a demon.", next: "ending_oni_renounced", stats: { honor: 2, discipline: 1 } }
    ]
  },

  ending_oni_renounced: {
    title: "The Splintered Name",
    text: `You grip the mask with both hands.

"You will not walk with me," you say.

The wood shudders, as if something inside claws for purchase.
You feel a pressure behind your eyes, a final appeal.

Then you snap it across your knee.

For a heartbeat, the forest howls—
not with wind, but with something disappointed and hungry.

Then it is gone.

You remain, breathing hard,
a Ronin with no demon to blame and no power but your own.`,
    ending: true,
    endingLabel: "Ending – Oni Renounced",
    choices: [
      { label: "Walk your path without the mask. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== HANA TRAINING ROUTE ===== */

  hidden_path: {
    title: "The Hidden Path",
    text: `You follow Hana down a narrow, almost invisible trail.
The forest grows older, quieter.

At last, the trees part around an ancient stone archway,
wrapped in moss and ringed with candlelight.

Behind the arch is not more forest,
but a swirling darkness that hums softly.

"This is the Threshold of the Mirror," Hana says.
"What you face inside is not an enemy… it's yourself."`,
    choices: [
      { label: "Step through without hesitation.", next: "mirror_raw", stats: { strength: 1 } },
      { label: "Close your eyes and center your spirit first.", next: "mirror_prepared", stats: { discipline: 1 } },
      { label: "Ask Hana what truly lies beyond.", next: "mirror_question", stats: { honor: 1 } },
      { label: "Hold the emblem toward the arch and observe.", next: "mirror_prepared", stats: { discipline: 1 } },
      { label: "Refuse the mirror. Ask Hana to train you instead.", next: "hidden_path_decline_mirror", stats: { discipline: 1, honor: 1 } }
    ]
  },

  hidden_path_decline_mirror: {
    title: "Turning from the Arch",
    text: `You step back from the swirling dark.

"I have fought many men," you say.
"I am not certain I am ready to fight myself."

Hana studies you, unreadable.

"Then do what you are ready for," she answers.
"Train. Bleed. Learn. The mirror does not move."`,
    choices: [
      { label: "Ask Hana to take you as a student.", next: "hana_training_camp", stats: { discipline: 1 } },
      { label: "Bow and choose a simpler road instead.", next: "solo_ronin_wander", stats: { honor: 1 } }
    ]
  },

  hana_training_camp: {
    title: "Under Hana's Eye",
    text: `Days blur into a rhythm of strikes and stances.

Hana corrects you with few words and fewer smiles.
When you falter, she does not comfort you,
but she does not turn away either.

At night, your arms burn.
Your thoughts grow sharper.`,
    choices: [
      { label: "Throw yourself into every drill without question.", next: "hana_training_night", stats: { strength: 1 } },
      { label: "Question each form, seeking the reason beneath it.", next: "hana_training_night", stats: { discipline: 1 } }
    ]
  },

  hana_training_night: {
    title: "Night by the Coals",
    text: `One evening, you and Hana sit by a small fire.

"Why do you train?" she asks.

You think of your master.
Of the villages. Of your own shadow.`,
    choices: [
      { label: "To become the strongest blade under the moon.", next: "hana_training_choice", stats: { strength: 1 } },
      { label: "To protect those who cannot stand alone.", next: "hana_training_choice", stats: { honor: 1 } },
      { label: "To understand myself through movement.", next: "hana_training_choice", stats: { discipline: 1 } }
    ]
  },

  hana_training_choice: {
    title: "The Teacher's Verdict",
    text: `Hana listens, eyes reflecting the firelight.

"Words are easy," she says at last.
"But they point in a direction."

She stands and tosses you a wooden sword.

"One last test."`,
    choices: [
      { label: "Face her with all the strength you've gained.", next: "ending_hana_student", stats: { strength: 1 } },
      { label: "Face her with control, holding back nothing and wasting nothing.", next: "ending_hana_equal", stats: { discipline: 1, honor: 1 } }
    ]
  },

  ending_hana_student: {
    title: "Under the Crescent Emblem",
    text: `You attack with everything you have.

Hana meets each blow with ease,
but there is a new weight behind your strikes.

Eventually, she taps your wrist and disarms you.

"You are still my student," she says.
"But no longer a wandering sword without a point."

You travel with her for years,
fighting at her side when needed,
learning when to step forward and when to step back.`,
    ending: true,
    endingLabel: "Ending – Hana's Student",
    choices: [
      { label: "Begin again, with what you learned. (Restart)", next: "start", reset: true }
    ]
  },

  ending_hana_equal: {
    title: "Alongside the Moonblade",
    text: `Your wooden blade moves when it must,
and rests when it need not.

Hana presses you, searching for gaps,
but finds only honest effort and clear intent.

At last, she lowers her sword.

"No more tests," she says. "Walk beside me, not behind."

You and Hana roam the borderlands as quiet allies,
answering to no lord, bound only by shared discipline.`,
    ending: true,
    endingLabel: "Ending – Hana's Equal",
    choices: [
      { label: "Walk alone once more, with new balance. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== MIRROR BEYOND THE DUEL ===== */

  mirror_raw: {
    title: "Into the Dark",
    text: `You step through the archway in a single, clean motion.

The world disappears.

No forest. No Hana. No sound.

A circular arena of dim light forms under your feet.
Symbols float in the air: Honor. Strength. Discipline.

Across from you, a figure appears.

Same height. Same stance. Same blade.

Your own eyes stare back at you.

The Mirror Ronin.`,
    choices: [
      { label: "Attack first and crush your doubt.", next: "ending_blade_ascendant", stats: { strength: 1 } },
      { label: "Defend and study your reflection.", next: "ending_silent_mastery", stats: { discipline: 1 } },
      { label: "Speak to it. Confront yourself with words.", next: "ending_ronin_reborn", stats: { honor: 1 } },
      { label: "Hesitate. You are not ready for this.", next: "ending_broken_mirror" }
    ]
  },

  mirror_question: {
    title: "Hana’s Answer",
    text: `"Will I die in there?" you ask.

Hana considers this honestly.

"A part of you will," she says.
"That is the point."

You nod once.

With the emblem warm in your hand, you step through the archway.

The arena, the symbols, the Mirror Ronin—all as before.

But this time, you know exactly what is being tested.`,
    choices: [
      { label: "Face it with steel.", next: "ending_blade_ascendant", stats: { strength: 1 } },
      { label: "Face it with silence.", next: "ending_silent_mastery", stats: { discipline: 1 } },
      { label: "Face it with acceptance.", next: "ending_ronin_reborn", stats: { honor: 1 } }
    ]
  },

  ending_broken_mirror: {
    title: "The Broken Mirror",
    text: `You hesitate.

The Mirror Ronin does not.

It strikes—not to kill, but to wound deep.
Pain blossoms through you like fire.

You fall to your knees.

The Mirror Ronin fades, its task complete.

You wake hours later at the edge of the archway, Hana watching over you.

"You survived," she says. "But some fears still own you."

You leave that place with a limp and a lesson:
what you refuse to face will always cut the deepest.`,
    ending: true,
    endingLabel: "Ending – The Broken Mirror",
    choices: [
      { label: "Face it again one day. (Restart)", next: "start", reset: true }
    ]
  },

  mirror_prepared: {
    title: "Centered Spirit",
    text: `You breathe slowly.

In. Out.

You quiet the noise in your head until only the beat of your heart remains.

When you step through the arch, the darkness feels less like a threat
and more like a reflection.

The same arena appears.
The same symbols.
The same figure—your own form—across from you.

The Mirror Ronin raises its blade in silent salute.`,
    choices: [
      { label: "Match its stance and wait, patient.", next: "ending_silent_mastery", stats: { discipline: 1 } },
      { label: "Lower your blade and open your hands.", next: "ending_ronin_reborn", stats: { honor: 1 } },
      { label: "Test its defenses with a precise strike.", next: "ending_blade_ascendant", stats: { strength: 1 } },
      { label: "Step off the circle and walk into the drifting symbols.", next: "mirror_beyond_duel", stats: { discipline: 1, honor: 1 } }
    ]
  },

  mirror_beyond_duel: {
    title: "Beyond the Circle",
    text: `You lower your blade and step off the circle of light.

The symbols hanging in the air ripple as you pass:
Strength. Honor. Discipline.

They blur into strokes of light,
then into falling petals that vanish before touching the ground.

The Mirror Ronin watches, head slightly tilted.`,
    choices: [
      { label: "Keep walking into the darkness beyond symbols.", next: "mirror_void_walk", stats: { discipline: 1 } },
      { label: "Turn back toward your reflection.", next: "mirror_raw" },
      { label: "Kneel and place your sword at the very edge of the circle.", next: "mirror_returned_sword", stats: { honor: 1 } }
    ]
  },

  mirror_void_walk: {
    title: "Steps Without Witness",
    text: `There is no arena now.

Only a sense of movement,
as if each step erases the ground behind you
and writes a new road ahead.

You feel the weight of every choice you've made,
but none of them drag at your feet.

Somewhere behind you, steel rings once,
then quiets.`,
    choices: [
      { label: "Accept that no one may ever see the path you walk.", next: "mirror_returned_sword", stats: { honor: 1, discipline: 1 } },
      { label: "Reach back in your mind for sword and circle.", next: "mirror_raw" }
    ]
  },

  mirror_returned_sword: {
    title: "Sword Laid Down",
    text: `You realize the duel was never about winning.

It was about whether you could put the blade down.

When you open your eyes,
you stand not in the forest,
but before a small country shrine under a clear sky.

Your sword rests beside you in the grass.
No hand forces you to pick it up.

Whatever you choose now will be your choice alone.`,
    choices: [
      { label: "Leave the sword by the shrine and walk on.", next: "ending_ronin_ascends" }
    ]
  },

  /* ===== VILLAGE ROUTE: SHRINE & SIGNS ===== */

  village_intro: {
    title: "The Village of Shirosawa",
    text: `Lanterns glow softly as you enter the village.

A man sweeping the street freezes when he sees your sword.
Nearby doors close in a hurry. Curtains fall. Voices hush.

A muffled scream cuts through the night from the far end of the road.

Up on a low hill, a small shrine lantern flickers beside a lone pine,
watching the village from above.`,
    choices: [
      { label: "Run toward the scream.", next: "village_scream", stats: { honor: 1 } },
      { label: "Ask the street sweeper what is happening.", next: "village_sweeper" },
      { label: "Climb to a rooftop and scout.", next: "village_rooftop", stats: { discipline: 1 } },
      { label: "Ignore it. Go to the inn and rest.", next: "village_coward", stats: { honor: -1 } },
      { label: "Walk up to the small hillside shrine and offer a bow.", next: "village_shrine_approach", stats: { discipline: 1 } }
    ]
  },

  village_scream: {
    title: "Bandits in the Dark",
    text: `You sprint toward the sound.

At a small house, the door hangs broken.
Inside, a woman trembles on the floor.

"They took him," she gasps. "Masked men… toward the rice fields."

You hear footsteps outside.

Bandits.`,
    choices: [
      { label: "Draw your sword and confront them head-on.", next: "village_confrontation", stats: { strength: 1, honor: 1 } },
      { label: "Slip out the back and track them silently.", next: "village_confrontation", stats: { discipline: 1 } }
    ]
  },

  village_sweeper: {
    title: "Ashamed Eyes",
    text: `"Bandits," the sweeper whispers. "They come when the moon is high.
We have no samurai."

He looks at your sword with desperate hope.

"We had a protector once," he adds quietly.
"He went into the forest to seek power… and never returned."

The forest again. Always the forest.

You realize your road is tied to that same shadowed place.`,
    choices: [
      { label: "Leave the village and head for the forest.", next: "forest_intro" }
    ]
  },

  village_rooftop: {
    title: "From Above",
    text: `You climb to the rooftop with practiced ease.

From here, you see them:
five bandits dragging a man toward the fields.

One looks up and spots you.

"Ronin!" he shouts.

Steel flashes in the moonlight as they scramble for cover.

You move to intercept.`,
    choices: [
      { label: "Drop down and cut them off along the path.", next: "village_fields_steel", stats: { strength: 1 } }
    ]
  },

  village_coward: {
    title: "The Coward’s Road",
    text: `You turn away from the scream.

The inn is warm. The sake is hot. No one questions you.

In the morning, you hear that someone died in the night.
A husband. A father. No warrior came.

You leave before sunrise, the weight in your chest heavier
than the pack on your back.

You live many more years…
but you never quite escape the sound of that unfinished scream.

Some battles are lost by never being fought.`,
    ending: true,
    endingLabel: "Early Ending – The Coward’s Road",
    choices: [
      { label: "This time, answer the scream. (Restart)", next: "start", reset: true }
    ]
  },

  village_shrine_approach: {
    title: "Hill Shrine",
    text: `You climb the gentle slope above Shirosawa.

A small stone shrine sits beneath a wind-bent pine.
Its lantern glows with a steady, humble light.

From here you can see the entire village:
the inn, the narrow streets, the faint line of the fields.`,
    choices: [
      { label: "Light a stick of incense for unknown dead.", next: "village_shrine_omen", stats: { honor: 1 } },
      { label: "Simply bow and listen to the wind.", next: "village_shrine_omen", stats: { discipline: 1 } },
      { label: "Turn back immediately to answer whatever cries you hear.", next: "village_scream", stats: { honor: 1 } }
    ]
  },

  village_shrine_omen: {
    title: "Lantern and Wind",
    text: `The incense smoke rises in a thin, wavering line.

For a moment, the lantern flame bends sharply toward the fields,
though no wind blows that way.

You understand:
the village does not pray for peace in general.
It prays to survive this very night.`,
    choices: [
      { label: "Take this as a sign. Go to the fields.", next: "village_scream", stats: { honor: 1 } },
      { label: "Pray for strength, then leave this village to its fate.", next: "ending_village_shrine_blessing", stats: { discipline: 1, honor: -1 } }
    ]
  },

  ending_village_shrine_blessing: {
    title: "Blessed, But Not Here",
    text: `You bow once more and walk away.

Bandits come and go from Shirosawa.
Lives are lost. Others endure.

You never see the village again.

Yet wherever you travel,
shrines seem to welcome you—
their lanterns burning a little brighter,
their offerings left untouched by thieves.

The gods, perhaps, accepted that your road lay elsewhere.

Whether you do is another matter.`,
    ending: true,
    endingLabel: "Ending – Shrine's Blessing, Village's Loss",
    choices: [
      { label: "Choose a different hill to stand on. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== DUEL & HANA INTRO ROUTES ===== */

  duel_intro: {
    title: "Circle of Lantern Light",
    text: `You stand opposite the hooded warrior beneath the swaying lantern.
The forest is silent, watching.

They draw their katana fully now.
The stance is refined—grounded, balanced, practiced.

A real swordsman.

"Show me what remains of your training, Ronin," they say.`,
    choices: [
      { label: "Attack aggressively – overwhelm with power.", next: "duel_attack", stats: { strength: 1 } },
      { label: "Defend and observe their movements.", next: "duel_defend", stats: { discipline: 1 } },
      { label: "Use footwork – outmaneuver them.", next: "duel_footwork", stats: { strength: 1, discipline: 1 } },
      { label: "Sheathe your blade and refuse to attack.", next: "duel_honor", stats: { honor: 1 } },
      { label: "Ask why they waited here for you.", next: "duel_question", stats: { honor: 1 } }
    ]
  },

  duel_attack: {
    title: "Surging Blade",
    text: `You surge forward, unleashing a storm of strikes.
Steel clashes in bright sparks. The warrior is driven back, step by step.

Your blade grazes their shoulder. A clean cut.

They inhale sharply, then lower their weapon.

"Enough," they say. "Your strength is real."

The hood falls back, revealing a woman's face.
Her eyes are steady, not fearful.

"My name is Hana."`,
    choices: [
      { label: "Lower your sword in respect.", next: "hana_meet_strength", stats: { honor: 1 } }
    ]
  },

  duel_defend: {
    title: "Still Waters",
    text: `You let them move first.

The warrior tests you with quick probing strikes.
You parry, step back, wait, watch.

Their pattern reveals itself.

When the moment is right, you counter with a single controlled cut across their sleeve.

They pull back, eyeing you with new respect.

"Patience," they say. "You are not like the others."

The hood is lifted, revealing a calm, focused woman.

"My name is Hana."`,
    choices: [
      { label: "Bow your head slightly.", next: "hana_meet_discipline", stats: { discipline: 1 } }
    ]
  },

  duel_footwork: {
    title: "Dancing Shadows",
    text: `You move.

Side-step. Advance. Retreat. Circle.

Your blade tests their guard from different angles.
Their eyes widen—not from fear, but from interest.

A small opening appears.
You tap their cloak with the flat of your blade.

They smile.

"Speed and awareness," they say. "Useful traits."

She pulls back the hood.

"My name is Hana."`,
    choices: [
      { label: "Relax your stance, but stay ready.", next: "hana_meet_agility", stats: { strength: 1 } }
    ]
  },

  duel_honor: {
    title: "Sheathed Steel",
    text: `You exhale and slide your blade back into its sheath.

The warrior freezes.

"There is no honor in pointless bloodshed," you say.

Silence hangs between you.

Then, slowly, they sheath their own weapon.

"Peace without cowardice," the figure says. "Rare."

The hood comes down, revealing a composed woman with sharp eyes.

"My name is Hana."`,
    choices: [
      { label: "Offer a respectful nod.", next: "hana_meet_honor", stats: { honor: 1, discipline: 1 } }
    ]
  },

  duel_question: {
    title: "Question Before Steel",
    text: `You do not raise your blade at once.

"Why wait here for a Ronin?" you ask.

The figure studies you from beneath the hood.

"Because you stand at a turning," they reply.
"Some men need a wound to change direction.
Some need a mirror. Some need only a question."`,
    choices: [
      { label: "Insist on answers before you fight.", next: "duel_standoff", stats: { discipline: 1 } },
      { label: "Accept that this is your test and draw your blade.", next: "duel_defend" }
    ]
  },

  duel_standoff: {
    title: "The Uncrossed Blades",
    text: `You and the warrior stand in the lantern light,
neither quite attacking, neither quite retreating.

Minutes pass.

A strange calm settles over the clearing.

"If you can stand here without fear or impatience,"
the figure says at last,
"then you already know more than most swordsmen."

They lower their weapon first.`,
    choices: [
      { label: "Bow and ask to learn from them.", next: "hana_meet_honor", stats: { honor: 1, discipline: 1 } },
      { label: "Walk away, content with what you've learned.", next: "solo_ronin_zen", stats: { discipline: 1 } }
    ]
  },

  hana_meet_strength: {
    title: "Hana's Judgment – Strength",
    text: `Hana presses her hand to the shallow cut on her shoulder, more impressed than wounded.

"You strike with power," she says. "Not wild, not careless. Good."

She reaches into her cloak and pulls out a small wooden emblem:
a crescent moon crossed by a slim katana.

"Take this. You've earned it."`,
    choices: [
      { label: "Accept the emblem and follow her.", next: "hidden_path", stats: { discipline: 1 } },
      { label: "Refuse to follow. Walk your own road.", next: "solo_ronin_wander", stats: { honor: -1 } }
    ]
  },

  hana_meet_discipline: {
    title: "Hana's Judgment – Discipline",
    text: `Hana sheaths her sword.

"You waited. You watched. You learned," she says.
"That patience will carry you further than rage."

She offers you the same emblem:
crescent moon, crossed blade.

"The forest is full of traps for the impatient.
Walk with me, if you want to see more."`,
    choices: [
      { label: "Walk beside her into the trees.", next: "hidden_path", stats: { discipline: 1 } },
      { label: "Bow and choose your own way instead.", next: "solo_ronin_wander", stats: { honor: 1 } }
    ]
  },

  hana_meet_agility: {
    title: "Hana's Judgment – Agility",
    text: `Hana flexes her wrist once, feeling where your flat strike landed.

"Your feet are light," she says, almost amused.
"Few Ronin remember that the legs win duels more than the arms."

She presses the emblem into your hand.

"Keep moving. But not aimlessly.
Come. I will show you somewhere most never see."`,
    choices: [
      { label: "Follow her along the narrow trail.", next: "hidden_path", stats: { strength: 1 } },
      { label: "Decline. The world is wide enough without secrets.", next: "solo_ronin_zen", stats: { discipline: 1 } }
    ]
  },

  hana_meet_honor: {
    title: "Hana's Judgment – Honor",
    text: `Hana studies you for a long moment.

"You could have drawn blood," she says.
"Instead, you chose restraint."

She offers the emblem with both hands.

"Honor is heavy. Many abandon it when it becomes inconvenient.
Will you carry it anyway?"`,
    choices: [
      { label: "Accept and walk with her.", next: "hidden_path", stats: { honor: 1 } },
      { label: "Refuse. Walk alone with your code.", next: "solo_ronin_zen", stats: { honor: 1 } }
    ]
  },

  solo_ronin_wander: {
    title: "The Wandering Sword",
    text: `You close your fingers around the emblem, then let it drop to the ground.

"My path is my own," you say.

Hana watches you for a moment, then nods.

"A true Ronin chooses his road," she replies. "May it not devour you."

You walk on, deeper into the forest, into a life of endless roads,
small battles, quiet meals, and stories that no one will ever write down.

You are not a legend.
You are not a ghost.

You are simply a wandering sword, carried by the wind.`,
    ending: true,
    endingLabel: "Ending – The Wandering Sword",
    choices: [
      { label: "Walk another road. (Restart)", next: "start", reset: true }
    ]
  },

  solo_ronin_zen: {
    title: "The Path of Nothingness",
    text: `You bow to Hana but do not follow.

"There are gates I choose not to pass," you say.

You spend your years moving between villages and forests,
putting down your blade more often than raising it.
You watch the seasons turn, the world change,
and something inside you grows very quiet.

One day, you realize you no longer fear death,
nor crave glory, nor chase purpose.

You simply are.

A leaf on the stream of time.

The Ronin who wanted nothing, and so lacked nothing.`,
    ending: true,
    endingLabel: "Ending – The Path of Nothingness",
    choices: [
      { label: "Return to the crossroads. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== VILLAGE ROUTE: FIELDS & BANDITS ===== */

  village_confrontation: {
    title: "Edge of the Fields",
    text: `You reach the edge of the rice fields.

Moonlight glitters on flooded paddies.
Bandits move between the rows like dark reeds,
the kidnapped man stumbling in their grip.

They have not fully organized—
fear and greed still pulling them in different directions.`,
    choices: [
      { label: "Call out a challenge and charge.", next: "village_fields_steel", stats: { strength: 1 } },
      { label: "Slip into the paddies and strike from the shadows.", next: "village_fields_ruse", stats: { discipline: 1 } },
      { label: "Order the bandits to leave, speaking with the full weight of your presence.", next: "ending_guardian_fear", stats: { honor: 1 } }
    ]
  },

  village_fields_steel: {
    title: "Steel in the Water",
    text: `You splash into the narrow paths between flooded plots.

Bandits turn, surprised by your sudden presence.
Blades hiss from their sheaths.

Your feet find balance on the slick mud
almost before you think about it.`,
    choices: [
      { label: "Cut straight for the captive, ignoring lesser threats.", next: "ending_guardian", stats: { honor: 1, strength: 1 } },
      { label: "Cut down the leaders first, even if the captive risks harm.", next: "ending_guardian_wounded", stats: { strength: 2, honor: -1 } }
    ]
  },

  village_fields_ruse: {
    title: "Shadows Among Reeds",
    text: `You move low and quiet,
letting the tall rice stalks hide your advance.

The bandits' voices drift over the water.
Some are laughing. Some are already uneasy.

You are close enough now to hear the captive's harsh breaths.`,
    choices: [
      { label: "Seize the captive and flee into the dark.", next: "ending_guardian", stats: { discipline: 1 } },
      { label: "Whisper an offer to the most afraid bandit: leave and live.", next: "ending_guardian_fear", stats: { honor: 1, discipline: 1 } },
      { label: "Strike down the leader and offer the rest a place under your command.", next: "ending_bandit_king", stats: { strength: 2, honor: -2 } }
    ]
  },

  ending_guardian: {
    title: "Guardian of the Village",
    text: `Steel flashes in the rice fields under the pale moon.

You move like a storm through the bandits.
Some flee. Some fall.

When it is over, the kidnapped man lies shaking but alive at your feet.
The villagers gather, eyes wide.

"Stay," someone whispers.
"Be our protector."

You remain for a season, then another.
You fix fences. You train a few brave souls.
You fight when you must.

In time, travelers whisper of a quiet Ronin
who guards a small village for no lord and little pay.

Not a legend. Not a myth.

Just a guardian.`,
    ending: true,
    endingLabel: "Ending – Guardian of the Village",
    choices: [
      { label: "Lay down your duty and roam again. (Restart)", next: "start", reset: true }
    ]
  },

  ending_guardian_wounded: {
    title: "Guardian, Scarred",
    text: `You cleave through the bandit leaders with brutal efficiency.

The captive falls in the chaos,
struck by a glancing blow meant for you.

He lives, but bears the scar forever.

The village still calls you savior.
They do not see the image that haunts your sleep:
your sword passing a breath too close
to the man you meant to protect.

You stay as their defender,
but you never again forget the cost of choosing victory over care.`,
    ending: true,
    endingLabel: "Ending – Guardian, Scarred",
    choices: [
      { label: "Guard another village with softer hands. (Restart)", next: "start", reset: true }
    ]
  },

  ending_guardian_fear: {
    title: "Fear as a Weapon",
    text: `You step from the edge of the fields
and let the moonlight catch your blade.

"Leave the man and go," you say.

Something in your stance—
or in the stories bandits tell each other—
does the rest.

They drop weapons, curses, and captives,
fleeing into the night like startled crows.

The villagers never see blood spilled,
only fear turned aside.

They call you guardian,
but in your own heart you remember
how easy it was to rule the night with nothing but a voice.`,
    ending: true,
    endingLabel: "Ending – Guardian of Their Fear",
    choices: [
      { label: "Walk a path guided by courage instead. (Restart)", next: "start", reset: true }
    ]
  },

  ending_bandit_king: {
    title: "King of the Fields",
    text: `Your blade takes the leader's throat
with a single, unquestioning stroke.

The others freeze.

"You can die here," you say,
"or follow me and keep these roads free of worse men."

Some kneel.
Some run.

In time, merchants speak of a band of reformed killers
who answer only to a silent Ronin
whose justice is swift and unquestionable.

You keep the peace,
but every time you look at your followers,
you wonder whether you saved them
or simply gave your own darkness a uniform.`,
    ending: true,
    endingLabel: "Ending – The Bandit King",
    choices: [
      { label: "Lay down that crown and start again. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== RIVER PATH ROUTE ===== */

  river_path_intro: {
    title: "The Glimmering River",
    text: `You follow the moonlit ribbon of water.
Mist rolls low across the surface.

The river speaks in soft currents.
Not words. Not warnings.
Just presence.

A lone fisherman sits on a crooked pier,
shimmying line and hook but catching nothing.
Further downstream, a wooden bridge arches into fog.
Beyond that, something glows beneath the surface—
blue, steady, patient.`,
    choices: [
      { label: "Approach the fisherman.", next: "river_fisher" },
      { label: "Cross the old bridge.", next: "river_bridge" },
      { label: "Investigate the glow beneath the water.", next: "river_glow" },
      { label: "Sit beside the river and breathe.", next: "river_meditate", stats: { discipline: 1 } }
    ]
  },

  river_fisher: {
    title: "The Fisher Without Fish",
    text: `The old fisherman lifts his eyes as you approach.

"Blade on your hip… trouble in your step," he says.
"But the river carries only what it must."

He tugs the empty line.
Nothing.

"If you seek direction," he murmurs,
"ask the water. Or ask the thing beneath it."

He points at the glowing patch downstream.`,
    choices: [
      { label: "Ask what else he knows about the glow.", next: "river_fisher_glow" },
      { label: "Leave him to his work and go to the glow.", next: "river_glow" },
      { label: "Bow and follow the bridge instead.", next: "river_bridge" }
    ]
  },

  river_fisher_glow: {
    title: "The Warning",
    text: `"Long ago," he says, "they sank a shrine stone in the river.
To calm a spirit. Or imprison it. Depends on who tells the tale."

He leans close.
"If you touch it… don't lie to yourself that day."

The river wind chills your back.`,
    choices: [
      { label: "Approach the glowing stone.", next: "river_glow" },
      { label: "Walk calmly to the bridge.", next: "river_bridge" }
    ]
  },

  river_bridge: {
    title: "Bridge of Whispers",
    text: `The wood creaks beneath your weight.

Halfway across, something whispers from below.

Not words.
Shapes of thought.
Emotions with edges.

A handprint scorches faintly on the railing—
far too large for any human hand.`,
    choices: [
      { label: "Ignore it and continue across.", next: "river_bridge_cross" },
      { label: "Lean over and confront the whispering presence.", next: "river_bridge_spirit" },
      { label: "Retreat toward the fisherman.", next: "river_fisher" }
    ]
  },

  river_bridge_cross: {
    title: "Fields Beyond",
    text: `You step off the bridge.

The whispering stops.
The fog behind you settles.

Ahead lie quiet fields and distant lanterns.

But something inside you knows the river is not finished with you.`,
    choices: [
      { label: "Return to the glow beneath the river.", next: "river_glow" },
      { label: "Walk onward toward the village fields.", next: "village_scream" }
    ]
  },

  river_bridge_spirit: {
    title: "The Spirit in the Current",
    text: `A face forms in the water.
Old. Patient. Carved by centuries.

"You cross paths thoughtlessly," it murmurs.
"Yet your shadow weighs more than your step."

It rises, water shaping vaguely into humanoid form.`,
    choices: [
      { label: "Stand your ground.", next: "river_spirit_test", stats: { strength: 1 } },
      { label: "Bow and speak with respect.", next: "river_spirit_peace", stats: { honor: 1 } },
      { label: "Step back slowly.", next: "river_bridge_cross" }
    ]
  },

  river_spirit_test: {
    title: "Test of Weight",
    text: `The spirit extends an arm of water.

It presses down on your shoulders.
The weight is immense.

You hold.
You do not bend.

A ripple of approval passes through its form.`,
    choices: [
      { label: "Accept its silent blessing.", next: "ending_river_strength", stats: { strength: 1 } },
      { label: "Ask what lies beneath the glow.", next: "river_glow" }
    ]
  },

  river_spirit_peace: {
    title: "Peace Offered",
    text: `You bow.

The spirit tilts its head in acknowledgment.

"Few remember courtesy toward what they fear," it says.
"Walk lightly. Walk truly."

It gestures toward the glowing stone.`,
    choices: [
      { label: "Approach the glow.", next: "river_glow" },
      { label: "Ask for guidance.", next: "ending_river_serenity", stats: { discipline: 1 } }
    ]
  },

  river_glow: {
    title: "The Sunken Shrine Stone",
    text: `The glow intensifies as you step closer.

Water churns upward from below,
not violently—more like a breath drawn after a long sleep.

The stone pulses once.
A question hangs in the current:

What truth do you carry?`,
    choices: [
      { label: "Touch the stone honestly.", next: "ending_river_truth", stats: { honor: 1 } },
      { label: "Touch the stone while hiding your fear.", next: "ending_river_broken", stats: { discipline: -1 } },
      { label: "Refuse to touch it.", next: "river_bridge" }
    ]
  },

  river_meditate: {
    title: "Breath and Water",
    text: `You sit.
You breathe.
You listen.

The river’s current slows.
Its murmurs soften.

For a moment, you match its rhythm,
as if river and Ronin share a single heartbeat.`,
    choices: [
      { label: "Rise when ready.", next: "river_path_intro" },
      { label: "Follow the calm toward the glow.", next: "river_glow" }
    ]
  },

  ending_river_strength: {
    title: "Strength Recognized by Water",
    text: `The spirit sees your endurance.

It bends the river around you,
as if granting safe passage wherever you roam.

Fishermen speak of a wandering Ronin
whose reflection never breaks the surface—
water shelters you as one of its own.`,
    ending: true,
    endingLabel: "Ending – River's Strength",
    choices: [
      { label: "Walk another current. (Restart)", next: "start", reset: true }
    ]
  },

  ending_river_serenity: {
    title: "Serenity in the Current",
    text: `The spirit touches your brow.

A stillness fills you,
like the deep places of the river where light cannot reach.

Your path becomes one of quiet guidance—
helping those who drift,
redirecting those who flail,
never forcing, never judging.`,
    ending: true,
    endingLabel: "Ending – River Serenity",
    choices: [
      { label: "Return with calm. (Restart)", next: "start", reset: true }
    ]
  },

  ending_river_truth: {
    title: "Truth Reflected",
    text: `You touch the stone.

It shows you yourself—not idealized, not shamed,
but simply as you are.

You leave the river lighter,
walking a path unburdened by illusions.

Villagers speak of a Ronin who carries
no lies, no boasts, no regrets—
a mirror in motion.`,
    ending: true,
    endingLabel: "Ending – River of Truth",
    choices: [
      { label: "Begin truthfully. (Restart)", next: "start", reset: true }
    ]
  },

  ending_river_broken: {
    title: "Broken Reflection",
    text: `You touch the stone while hiding fear.

The river recoils.
The glow shatters into drifting sparks.

The water darkens.
A voice whispers:
"What breaks inside you will break the world you touch."

You wander afterward with a hollow gaze,
carrying a fracture no sword can cutnd no shrine can mend.`,
    ending: true,
    endingLabel: "Ending – Broken in the Current",
    choices: [
      { label: "Face the water again. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== CROSSROADS MEDITATION ROUTE ===== */

  crossroads_meditate: {
    title: "Breath at the Turning",
    text: `You sit at the crossroads.
The world narrows to breath and dust and distant wind.

No voices. No footsteps. No choices.
Only presence.

A single thought rises:
The road is not ahead. The road is you.`,
    choices: [
      { label: "Stay longer.", next: "crossroads_meditate_deep", stats: { discipline: 1 } },
      { label: "Rise with quiet purpose.", next: "start" }
    ]
  },

  crossroads_meditate_deep: {
    title: "Stillness Without End",
    text: `You sink deeper.
Memories drift past like leaves.

A teacher’s hand.
A blade’s whisper.
A face you failed.

You let them pass.
And beneath them, a silence waits.
A silence that asks nothing of you.`,
    choices: [
      { label: "Accept the silence.", next: "ending_crossroads_still" },
      { label: "Rise before you disappear into it.", next: "start" }
    ]
  },

  ending_crossroads_still: {
    title: "The One Who Stayed",
    text: `Travelers later whisper of a Ronin
who sat at a crossroads for three seasons,
untouched by hunger, rain, or time.

Some say you became a spirit of patience.
Others say your heart simply found no need for roads.

Either way, the world moved on.
And you did not.`,
    ending: true,
    endingLabel: "Ending – The Still Ronin",
    choices: [
      { label: "Return to the turning. (Restart)", next: "start", reset: true }
    ]
  },

  /* ===== MIRROR CORE ENDINGS ===== */

  ending_silent_mastery: {
    title: "Silent Mastery",
    text: `You match the Mirror Ronin’s stance.
Neither of you moves.

Minutes pass.
Then an hour.

At last, the reflection bows.
You bow in return.

No strike was needed.
Mastery was in restraint.`,
    ending: true,
    endingLabel: "Ending – Silent Mastery",
    choices: [ { label: "Begin again.", next: "start", reset: true } ]
  },

  ending_ronin_reborn: {
    title: "Reborn Without Blade",
    text: `You lower your sword.
The reflection lowers theirs.

You step forward and embrace your shadow.
It dissolves into light.

When you return,
your blade feels lighter.
Your heart, too.`,
    ending: true,
    endingLabel: "Ending – Ronin Reborn",
    choices: [ { label: "Return to the crossroads.", next: "start", reset: true } ]
  },

  ending_blade_ascendant: {
    title: "Blade Ascendant",
    text: `Your strike is perfect.
Sharp. Honest. Unburdened.

The Mirror Ronin falls without resentment.
You feel its understanding pass into you—
not praise, not condemnation.
Only clarity.

You leave the mirror with a blade
that answers exactly what your spirit holds.`,
    ending: true,
    endingLabel: "Ending – Blade Ascendant",
    choices: [ { label: "Walk anew.", next: "start", reset: true } ]
  },

  ending_ronin_ascends: {
    title: "Ascension at the Shrine",
    text: `You leave your sword by the shrine.

A breeze lifts the grass.
The world feels wider.

You walk on without steel,
without fear,
without need.

A traveler of roads no longer bound to the duel.`,
    ending: true,
    endingLabel: "Ending – Ronin Ascends",
    choices: [ { label: "Walk another life.", next: "start", reset: true } ]
  }

};
