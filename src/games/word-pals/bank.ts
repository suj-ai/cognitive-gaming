import type { Question } from "@/games/questions";

/** One row for each question: question | answer | three wrong answers | reason. A list for each level. */
const ROWS = [
  `Which word rhymes with cat? | hat | dog, cup, sun | Cat and hat end with the same sound.
Which word rhymes with tree? | bee | leaf, bird, log | Tree and bee end with the same sound.
Which word rhymes with moon? | spoon | star, night, sky | Moon and spoon end with the same sound.
Which word rhymes with cake? | lake | bread, milk, spoon | Cake and lake end with the same sound.
Which word rhymes with ball? | wall | bat, game, kick | Ball and wall end with the same sound.`,
  `Which one belongs with apple and banana? | mango | spoon, shoe, car | They are all fruits.
Which one belongs with bus and train? | boat | tree, pillow, cheese | They all carry people from place to place.
Which one belongs with lion and zebra? | giraffe | table, pencil, cloud | They are all animals.
Which one belongs with shirt and socks? | trousers | plate, river, book | They are all things you wear.
Which one belongs with red and blue? | yellow | seven, quick, music | They are all colors.`,
  `What is the opposite of hot? | cold | warm, sunny, red | Hot and cold are as different as they can be.
What is the opposite of early? | late | soon, morning, fast | If you are not early, you may be late.
What is the opposite of empty? | full | clean, open, small | A glass with nothing in it is empty. Filled up, it is full.
What is the opposite of noisy? | quiet | loud, busy, happy | Noisy means a lot of sound. Quiet means very little.
What is the opposite of push? | pull | press, throw, hold | Push moves something away. Pull brings it closer.`,
  `Which word means the same as big? | large | tiny, heavy, round | Big and large both describe size.
Which word means the same as happy? | glad | sleepy, angry, kind | Happy and glad are the same feeling.
Which word means the same as fast? | quick | slow, strong, late | Fast and quick both mean at high speed.
Which word means the same as begin? | start | finish, wait, stop | To begin is to start.
Which word means the same as shut? | close | open, break, lift | To shut a door is to close it.`,
  `Which one does not belong? | carrot | apple, banana, grape | The others are fruits. A carrot is a vegetable.
Which is the odd one out? | whale | eagle, parrot, owl | The others are birds.
Which one is different? | hammer | violin, drum, flute | The others make music.
Which word does not fit the group? | Friday | June, March, May | The others are months. Friday is a day.
Which one should leave the group? | sandals | gloves, scarf, woolly hat | The others keep you warm in winter.`,
  `The soup was too hot, so Mia waited for it to ____. | cool | boil, freeze, spill | Hot soup cools down when you wait.
It began to rain, so we ran ____. | inside | slowly, yesterday, below | Inside is where you stay dry.
The baby was asleep, so we spoke ____. | softly | loudly, angrily, twice | Soft voices do not wake a baby.
Dev was thirsty, so he ____ some water. | drank | ate, drew, wore | You drink water when you are thirsty.
The path was icy, so they walked ____. | carefully | quickly, happily, loudly | Ice is slippery, so you take care.`,
  `Bird is to nest as bee is to ____. | hive | honey, flower, wing | A nest is a bird's home. A hive is a bee's home.
Hand is to glove as foot is to ____. | sock | leg, toe, step | A glove covers a hand. A sock covers a foot.
Pen is to write as scissors are to ____. | cut | paper, sharp, glue | A pen is for writing. Scissors are for cutting.
Puppy is to dog as kitten is to ____. | cat | milk, paw, mouse | A puppy grows into a dog, and a kitten into a cat.
Day is to sun as night is to ____. | moon | dark, sleep, bed | The sun shines by day, and the moon by night.`,
  `Which word is stronger than warm? | boiling | cool, mild, cosy | Boiling is far hotter than warm.
Which word is stronger than tired? | exhausted | sleepy, rested, lazy | Exhausted means as tired as can be.
Which word is weaker than furious? | annoyed | raging, calm, proud | Annoyed is a little angry. Furious is very angry.
Which word is stronger than good? | wonderful | fine, fair, okay | Wonderful is far better than good.
Which word is weaker than soaking? | damp | drenched, dry, flooded | Damp is only a little wet.`,
  `Which word means not happy? | unhappy | happier, happily, rehappy | Un at the front means not.
Which word means without hope? | hopeless | hopeful, hoping, unhope | Less at the end means without.
Which word means to build again? | rebuild | builder, unbuild, building | Re at the front means again.
Which word means full of care? | careful | careless, carer, uncare | Ful at the end means full of.
Which word means a person who teaches? | teacher | teaching, reteach, taught | Er at the end can mean a person who does it.`,
  `Which word is an animal and also something you hit a ball with? | bat | club, owl, racket | A bat flies at night, and a bat hits a ball.
Which word is part of a tree and also the sound a dog makes? | bark | leaf, howl, branch | Bark covers a tree, and dogs bark.
Which word is a season and also something that bounces? | spring | summer, ball, jump | Spring follows winter, and a spring bounces back.
Which word is something that shines and also means not heavy? | light | lamp, feather, bright | A light shines, and a feather is light.
Which word is on your finger and also what a bell does? | ring | nail, chime, glove | You wear a ring, and a bell can ring.`,
];

export const PALS: Question[][] = ROWS.map((rows, level) =>
  rows.split("\n").map((row, index) => {
    const [prompt, answer, wrong, explanation] = row.split("|").map((part) => part.trim());
    return { id: `pal-${level + 1}-${index + 1}`, prompt, answer, wrong: wrong.split(",").map((word) => word.trim()), explanation };
  }),
);
