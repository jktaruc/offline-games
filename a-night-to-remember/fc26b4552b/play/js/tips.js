// First-time tip cards (Phase 9): one for each animal and one for each Phase 8 mode, shown once, skippable, and shown
// again after "Show tips again" in the menu. Controls are taught by the prompts at the bottom of the screen as each
// situation comes up; these cards say what the animal or mode is about. They never name the park or its landmarks.

export const SPECIES_TIPS = {
  cockatoo: { title: 'Sulphur-crested cockatoo', text: 'A flyer of the treetops. Flap and glide between the gums, feed on seeds and nuts, and keep an eye out with the flock. The prompts at the bottom show the controls as you need them.' },
  flyingfox: { title: 'Grey-headed flying-fox', text: 'A night forager. Leave the camp at dusk, find gums in flower by their scent, and hang to feed. Be back in the camp before dawn.' },
  duck: { title: 'Pacific black duck', text: 'At home on the water. Paddle and dabble for plants and seeds, and spring straight up off the water when a dog comes near.' },
  ibis: { title: 'Australian white ibis', text: 'A walker of the lawns. Probe the ground for worms and grubs. Bins and picnics are easy food, but natural feeding counts for more. Roost in the colony tree at dusk.' },
  possum: { title: 'Common brushtail possum', text: 'A night climber. Come out of your hollow after dark, travel through the branches, and stay off the ground where you can. Find leaves, flowers and fruit.' },
  waterdragon: { title: 'Eastern water dragon', text: 'A riverbank lizard that needs the sun to warm up. Bask before you try to move fast, cool off in the water when you get too hot, and dive under when danger comes.' },
  kookaburra: { title: 'Laughing kookaburra', text: 'A sit-and-wait hunter. Watch the ground from a low branch, pounce on what moves, and laugh with your family to hold your territory.' },
};

export const MODE_TIPS = {
  career: { title: 'Wildlife Career', text: 'Two mastery challenges for each animal. The measure and the bronze, silver and gold targets are shown before you start, and the food is in the same places on every attempt.' },
  daily: { title: 'Daily Challenge', text: 'One scenario a day, the same animal and task for everyone. Try as often as you like: your best result counts, and medals on days in a row build a streak.' },
  discovery: { title: 'Discovery', text: 'Visit the blue beacons to learn about the places, and watch other animals to find behaviours. The journal in the menu holds everything you have found, with its sources.' },
  sandbox: { title: 'Sandbox', text: 'Your world, your settings. Switch animal from the menu at any time and the world stays as you set it. Leaving Sandbox brings back your usual settings.' },
  journey: { title: 'Scenic Journey', text: 'Sit back and enjoy the route. Steer at any time to take the controls; the Autopilot button hands them back, and End journey stops.' },
  journeyManual: { title: 'Scenic Journey', text: 'Follow the glowing points along the route, at your own pace. End journey stops.' },
};
