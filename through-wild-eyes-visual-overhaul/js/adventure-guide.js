// Group the existing story steps by the things a visitor is trying to do.
// Only the current task is revealed. Never infer a win from time or distance.
const routes = {
  dusk: {
    leave:  [1, 'Leave the colony'],
    scent:  [2, 'Find the flowers', 'You’re flying!'],
    nectar: [2, 'Drink nectar'],
    carry:  [3, 'Spread pollen', 'Pollen is on your fur'],
    bend:   [4, 'Follow the river', 'You pollinated a gum tree'],
    city:   [4, 'Discover Powerhouse'],
    home:   [5, 'Return to Mum', 'You found Powerhouse']
  },
  lostFeather: {
    play:     [1, 'Meet Pip'],
    explore:  [2, 'Fly together', 'Pip answered with two taps'],
    shelter:  [3, 'Find shelter', 'You reached the river'],
    feather:  [4, 'Look for clues', 'You found shelter'],
    answer:   [4, 'Listen for Pip'],
    reunite:  [4, 'Rejoin Pip', 'You recognised his call'],
    leadHome: [5, 'Lead Pip home', 'You found Pip']
  }
};

// Bind feedback to the running story, not the saved step number. Resuming a
// checkpoint or replaying never congratulates a player for a previous run.
export class AdventureGuide {
  update(story, now) {
    const step = story?.step?.id;
    const task = routes[story?.def?.id]?.[step];
    if (!task) {
      this.story = null;
      this.task = null;
      return;
    }
    if (this.story !== story || this.task !== task) {
      const [part, title, feedback] = task;
      const advanced = this.story === story && story.i > this.index;
      // Sniffing immediately after take-off must not cut the feedback short.
      if (advanced && feedback) {
        this.feedback = '✓ ' + feedback;
        this.until = now + 3;
      } else if (!advanced || part !== this.part) {
        this.feedback = '';
      }
      this.story = story;
      this.task = task;
      this.index = story.i;
      this.part = part;
      this.title = title;
    }
    if (now >= this.until) this.feedback = '';
    return this;
  }
}
