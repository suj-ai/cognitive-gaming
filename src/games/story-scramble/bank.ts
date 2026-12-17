/** Six events. Each depends on the one before it, so only one order makes sense. */
export type Story = { id: string; title: string; events: string[] };

export const STORIES: Story[] = [
  {
    id: "story-kite",
    title: "The Stuck Kite",
    events: [
      "Asha finishes building her first kite.",
      "She takes the new kite to the field and launches it.",
      "A gust pushes the flying kite into a tall tree.",
      "She borrows a ladder to reach the branch it is caught on.",
      "She climbs down with the rescued kite and finds a tear in it.",
      "She tapes the tear so it can fly again.",
    ],
  },
  {
    id: "story-bread",
    title: "First Loaf",
    events: [
      "Ravi buys flour and yeast at the shop.",
      "At home, he mixes them with water into a dough.",
      "He leaves the dough until it doubles in size.",
      "He puts the risen dough into the hot oven.",
      "He takes out the golden loaf and lets it cool.",
      "He slices the cooled loaf for his family.",
    ],
  },
  {
    id: "story-plant",
    title: "The Window Garden",
    events: [
      "Noor drops a seed into an empty pot of soil.",
      "She waters the bare soil each day until a shoot appears.",
      "The shoot grows tall and leans towards the window.",
      "She ties the leaning plant to a stick.",
      "The supported plant opens its first flower.",
      "The flower dries up and leaves new seeds behind.",
    ],
  },
  {
    id: "story-robot",
    title: "Robot Trouble",
    events: [
      "The team switches on its new robot for the first time.",
      "The robot turns in circles instead of going straight.",
      "They look for the reason it circles and find a loose wheel.",
      "They tighten that wheel.",
      "The repaired robot drives in a straight line.",
      "They enter the working robot in the science fair.",
    ],
  },
  {
    id: "story-letter",
    title: "The Wrong Address",
    events: [
      "Dev writes a letter to his cousin.",
      "He seals it and copies the address from memory.",
      "The postman finds that no such house exists.",
      "The letter comes back to Dev marked 'unknown address'.",
      "He calls his cousin to ask for the correct address.",
      "He posts the letter again with the corrected address.",
    ],
  },
  {
    id: "story-power",
    title: "Lights Out",
    events: [
      "A storm brings a tree down on the power line.",
      "The broken line leaves the whole street dark.",
      "Neighbours in the dark street call the power company.",
      "A repair crew arrives after the calls.",
      "The crew joins the broken line.",
      "The lights come back on and the crew drives away.",
    ],
  },
  {
    id: "story-museum",
    title: "The Museum Trip",
    events: [
      "The class votes to visit the science museum.",
      "The teacher books tickets for the place they chose.",
      "The class shows the tickets at the museum entrance.",
      "Inside, they watch a show about stars.",
      "On the bus home, they discuss the star show.",
      "The next day, they write about the trip in class.",
    ],
  },
  {
    id: "story-bridge",
    title: "The Paper Bridge",
    events: [
      "Two friends read the rules of a paper bridge contest.",
      "They build a flat bridge that follows the rules.",
      "They place coins on the flat bridge and it collapses.",
      "After the collapse, they fold the paper into ridges.",
      "They test the ridged bridge and it holds 50 coins.",
      "The judges award a prize to the 50-coin bridge.",
    ],
  },
  {
    id: "story-phone",
    title: "The Silent Phone",
    events: [
      "Zara's phone falls into a puddle.",
      "She pulls out the wet phone and switches it off.",
      "She leaves the switched-off phone to dry for two days.",
      "She turns on the dried phone, but it makes no sound.",
      "She takes the silent phone to a repair shop.",
      "The shop replaces the speaker and the sound returns.",
    ],
  },
  {
    id: "story-library",
    title: "The Missing Book",
    events: [
      "Imran borrows a book from the library.",
      "He reads the borrowed book on the bus and leaves it there.",
      "At home, he opens his bag and sees the book is gone.",
      "He phones the bus company about the missing book.",
      "The company says a driver has found it.",
      "He collects the book from the driver and returns it to the library.",
    ],
  },
  {
    id: "story-experiment",
    title: "A Fair Test",
    events: [
      "Maya wonders whether plants grow faster with music.",
      "She plans a test of that question with two matching plants.",
      "Following her plan, she plays music to only one plant.",
      "After a month of this, she measures both plants.",
      "She compares the two measurements and sees no real difference.",
      "She reports that the music did not seem to help.",
    ],
  },
  {
    id: "story-well",
    title: "The Village Well",
    events: [
      "The village well runs dry in summer.",
      "With no well water, people walk to a distant river.",
      "Tired of the walk, they meet to find a better answer.",
      "The meeting agrees to build tanks for rainwater.",
      "They finish the tanks just before the rains.",
      "The rains fill the tanks for the next summer.",
    ],
  },
];
