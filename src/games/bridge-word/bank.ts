import type { Band } from "@/games/questions";

export type Bridge = {
  id: string;
  clues: string[];
  /** Joins onto the end of every clue. */
  answer: string;
  wrong: string[];
  /** The three joined words. */
  joined: string;
};

export const BRIDGES: Record<Band, Bridge[]> = {
  middle: [
    {
      id: "bridge-light",
      clues: ["sun", "moon", "torch"],
      answer: "light",
      wrong: ["night", "heat", "fire"],
      joined: "sunlight, moonlight, torchlight",
    },
    {
      id: "bridge-ball",
      clues: ["foot", "basket", "snow"],
      answer: "ball",
      wrong: ["print", "game", "fall"],
      joined: "football, basketball, snowball",
    },
    {
      id: "bridge-coat",
      clues: ["rain", "over", "winter"],
      answer: "coat",
      wrong: ["drop", "time", "sport"],
      joined: "raincoat, overcoat, winter coat",
    },
    {
      id: "bridge-brush",
      clues: ["tooth", "paint", "hair"],
      answer: "brush",
      wrong: ["paste", "colour", "pin"],
      joined: "toothbrush, paintbrush, hairbrush",
    },
    {
      id: "bridge-chair",
      clues: ["arm", "wheel", "high"],
      answer: "chair",
      wrong: ["rest", "barrow", "way"],
      joined: "armchair, wheelchair, high chair",
    },
    {
      id: "bridge-day",
      clues: ["birth", "week", "sun"],
      answer: "day",
      wrong: ["end", "place", "rise"],
      joined: "birthday, weekday, Sunday",
    },
    {
      id: "bridge-fly",
      clues: ["butter", "house", "dragon"],
      answer: "fly",
      wrong: ["cup", "boat", "fire"],
      joined: "butterfly, housefly, dragonfly",
    },
    {
      id: "bridge-fall",
      clues: ["water", "rain", "night"],
      answer: "fall",
      wrong: ["coat", "time", "melon"],
      joined: "waterfall, rainfall, nightfall",
    },
    {
      id: "bridge-board",
      clues: ["key", "black", "skate"],
      answer: "board",
      wrong: ["hole", "bird", "park"],
      joined: "keyboard, blackboard, skateboard",
    },
    {
      id: "bridge-room",
      clues: ["class", "bed", "bath"],
      answer: "room",
      wrong: ["mate", "spread", "tub"],
      joined: "classroom, bedroom, bathroom",
    },
  ],
  high: [
    {
      id: "bridge-cake",
      clues: ["cheese", "wedding", "cup"],
      answer: "cake",
      wrong: ["ring", "board", "party"],
      joined: "cheesecake, wedding cake, cupcake",
    },
    {
      id: "bridge-table",
      clues: ["time", "water", "coffee"],
      answer: "table",
      wrong: ["bean", "fall", "piece"],
      joined: "timetable, water table, coffee table",
    },
    {
      id: "bridge-bell",
      clues: ["door", "school", "bicycle"],
      answer: "bell",
      wrong: ["step", "bag", "ride"],
      joined: "doorbell, school bell, bicycle bell",
    },
    {
      id: "bridge-web",
      clues: ["spider", "food", "world wide"],
      answer: "web",
      wrong: ["chain", "man", "tour"],
      joined: "spider web, food web, World Wide Web",
    },
    {
      id: "bridge-print",
      clues: ["blue", "foot", "finger"],
      answer: "print",
      wrong: ["bird", "path", "nail"],
      joined: "blueprint, footprint, fingerprint",
    },
    {
      id: "bridge-cut",
      clues: ["hair", "short", "paper"],
      answer: "cut",
      wrong: ["band", "story", "weight"],
      joined: "haircut, shortcut, paper cut",
    },
    {
      id: "bridge-note",
      clues: ["bank", "foot", "sticky"],
      answer: "note",
      wrong: ["step", "account", "tape"],
      joined: "banknote, footnote, sticky note",
    },
    {
      id: "bridge-storm",
      clues: ["thunder", "brain", "sand"],
      answer: "storm",
      wrong: ["bolt", "wave", "castle"],
      joined: "thunderstorm, brainstorm, sandstorm",
    },
    {
      id: "bridge-way",
      clues: ["rail", "high", "run"],
      answer: "way",
      wrong: ["light", "road", "jump"],
      joined: "railway, highway, runway",
    },
    {
      id: "bridge-ball-2",
      clues: ["eye", "base", "volley"],
      answer: "ball",
      wrong: ["lid", "line", "camp"],
      joined: "eyeball, baseball, volleyball",
    },
  ],
  senior: [
    {
      id: "bridge-down",
      clues: ["break", "show", "count"],
      answer: "down",
      wrong: ["fast", "room", "less"],
      joined: "breakdown, showdown, countdown",
    },
    {
      id: "bridge-hole",
      clues: ["black", "key", "pot"],
      answer: "hole",
      wrong: ["board", "note", "belt"],
      joined: "black hole, keyhole, pothole",
    },
    {
      id: "bridge-ground",
      clues: ["under", "play", "fore"],
      answer: "ground",
      wrong: ["stand", "cast", "time"],
      joined: "underground, playground, foreground",
    },
    {
      id: "bridge-sense",
      clues: ["common", "sixth", "non"],
      answer: "sense",
      wrong: ["place", "grade", "stop"],
      joined: "common sense, sixth sense, nonsense",
    },
    {
      id: "bridge-field",
      clues: ["magnetic", "corn", "battle"],
      answer: "field",
      wrong: ["pole", "flake", "ship"],
      joined: "magnetic field, cornfield, battlefield",
    },
    {
      id: "bridge-wave",
      clues: ["radio", "heat", "brain"],
      answer: "wave",
      wrong: ["stroke", "station", "storm"],
      joined: "radio wave, heatwave, brainwave",
    },
    {
      id: "bridge-market",
      clues: ["stock", "super", "flea"],
      answer: "market",
      wrong: ["pile", "star", "bite"],
      joined: "stock market, supermarket, flea market",
    },
    {
      id: "bridge-reaction",
      clues: ["chain", "nuclear", "allergic"],
      answer: "reaction",
      wrong: ["store", "power", "rash"],
      joined: "chain reaction, nuclear reaction, allergic reaction",
    },
    {
      id: "bridge-point",
      clues: ["turning", "boiling", "decimal"],
      answer: "point",
      wrong: ["water", "place", "page"],
      joined: "turning point, boiling point, decimal point",
    },
    {
      id: "bridge-fuel",
      clues: ["fossil", "rocket", "bio"],
      answer: "fuel",
      wrong: ["science", "record", "launch"],
      joined: "fossil fuel, rocket fuel, biofuel",
    },
  ],
};
