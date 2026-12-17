import { joinNames, PEOPLE } from "@/games/people";
import { pick, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type SecretRound = {
  steps: string[];
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

/** Works out what each person believes as the story goes on, then asks about one of them. */
export function buildSecretRound(level: number, rng: Rng = Math.random): SecretRound {
  const safe = clampLevel(level);
  const peopleCount = safe <= 3 ? 2 : safe <= 6 ? 3 : 4;
  const moves = safe <= 2 ? 1 : safe <= 5 ? 2 : 3;
  const maxSteps = 4 + Math.ceil(safe * 0.6);

  return retry(() => {
    const people = shuffle(rng, PEOPLE).slice(0, peopleCount);
    const object = pick(rng, ["key", "letter", "ticket", "coin", "map"]);
    const places = shuffle(rng, ["drawer", "bag", "lunchbox", "cupboard", "pencil case"]).slice(
      0,
      safe <= 3 ? 3 : 4,
    );
    let location = places[0];
    const belief = new Map(people.map((person) => [person, location]));
    const reason = new Map(people.map((person) => [person, "saw it put there"]));
    const inside = new Set(people);
    const outside = () => people.filter((person) => !inside.has(person));
    const steps = [
      `${joinNames(people)} are in the room. ${people[0]} puts the ${object} in the ${location}.`,
    ];

    for (let move = 0; move < moves; move += 1) {
      if (outside().length === 0 || (inside.size > 2 && rng() < 0.4)) {
        const leaver = pick(rng, [...inside]);
        inside.delete(leaver);
        steps.push(`${leaver} leaves the room.`);
      }
      const mover = pick(rng, [...inside]);
      location = pick(
        rng,
        places.filter((place) => place !== location),
      );
      steps.push(`${mover} moves the ${object} to the ${location}.`);
      for (const person of inside) {
        belief.set(person, location);
        reason.set(person, "was in the room for the last move");
      }
      if (safe >= 4 && rng() < 0.4) {
        const person = pick(rng, outside());
        if (safe >= 7 && rng() < 0.5) {
          const wrong = pick(
            rng,
            places.filter((place) => place !== location),
          );
          steps.push(`${mover} tricks ${person} by saying it is in the ${wrong}.`);
          belief.set(person, wrong);
          reason.set(person, `was told so by ${mover}`);
        } else {
          steps.push(`${person} looks in through the window and sees where it is.`);
          belief.set(person, location);
          reason.set(person, "saw it through the window");
        }
      }
      if (rng() < 0.35) {
        const person = pick(rng, outside());
        inside.add(person);
        steps.push(`${person} comes back, but does not look for it.`);
      }
    }

    const mistaken = people.filter((person) => belief.get(person) !== location);
    if (mistaken.length === 0 || steps.length > maxSteps) return null;
    const person = rng() < 0.75 ? pick(rng, mistaken) : pick(rng, people);
    const answer = belief.get(person) as string;
    return {
      steps,
      question: `Where does ${person} think the ${object} is?`,
      options: shuffle(rng, places),
      answer,
      explanation: `${person} thinks it is in the ${answer}, because ${person} ${reason.get(person)}. ${
        answer === location ? "That is right." : `It is really in the ${location}.`
      }`,
    };
  });
}
