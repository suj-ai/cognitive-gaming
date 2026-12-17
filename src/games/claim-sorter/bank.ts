type Item = { text: string; bin: string; why: string };
type Sort = { id: string; title: string; about: string; items: Item[] };

const read = (bin: string, rows: string): Item[] =>
  rows.split("\n").map((row) => {
    const [text, why] = row.split("|").map((part) => part.trim());
    return { bin, text, why };
  });

export const STATEMENTS: Item[] = [
  ...read("Fact", `Water boils at 100 degrees Celsius at sea level. | You can check it with a thermometer.
Mount Everest is taller than Kilimanjaro. | Both mountains have been measured.
A spider has eight legs. | You can count them.
The Moon goes around the Earth. | People have watched and measured its path.
The school library opens at eight in the morning. | You can check the time on the door.
Cheetahs can run faster than elephants. | Their speeds have been measured.
Most adults have 32 teeth. | Dentists can count them.
Plastic can take hundreds of years to break down. | Scientists study how fast it breaks down.
A leap year has 366 days. | You can count the days.
Bats are mammals. | It follows from what a mammal is, and biologists agree.`),
  ...read("Opinion", `Mathematics is the most exciting subject. | Exciting depends on who you ask.
Winter is nicer than summer. | Nicer is a matter of taste.
Everyone should learn to play an instrument. | Should shows a view, not something to measure.
Football is more fun to watch than tennis. | Fun differs from person to person.
That film was far too long. | Too long depends on how someone felt.
Cats make better pets than dogs. | Better has no test that settles it.
Blue is the most beautiful color. | Beauty cannot be measured.
Homework is a waste of time. | This is a judgement. Its effects could be studied, but waste is a view.
School lunches taste boring. | Taste is personal.
The old playground was the best place in town. | Best is a feeling here.`),
];

export const SORTS: Record<"part" | "strength", Sort[]> = {
  part: [
    {
      id: "sort-p-sleep", title: "Later School Start", about: "An argument about when school should begin.",
      items: [
        ...read("Claim", "Our school should start at nine. | It says what the writer wants you to accept."),
        ...read("Evidence", `In a survey of our year, 7 in 10 students slept less than eight hours. | It is data that someone collected.
A nearby school moved its start to nine, and late arrivals fell by a third. | It reports something that happened.`),
        ...read("Reasoning", `Students who sleep longer can pay attention, so a later start would help them learn. | It links the data to the claim.
Because buses are less full at nine, the change would also make travel easier. | It explains why one thing would lead to another.`),
      ],
    },
    {
      id: "sort-p-garden", title: "A School Garden", about: "An argument about using the empty field.",
      items: [
        ...read("Claim", "The empty field should become a garden. | It is the main point."),
        ...read("Evidence", `The field has had no building on it for six years. | It can be checked.
Forty students signed up to look after plants. | It is a number someone counted.`),
        ...read("Reasoning", `Since so many students want to help, the garden would be cared for. | It uses the number to support the claim.
Growing food shows how plants work, which means science lessons would feel real. | It explains the link between a garden and learning.`),
      ],
    },
    {
      id: "sort-p-phones", title: "Phones at Lunch", about: "An argument about phones during the lunch break.",
      items: [
        ...read("Claim", "Phones should stay in bags at lunch. | It says what should happen."),
        ...read("Evidence", `Teachers counted 52 students on phones and 19 playing games on Monday. | It is a count.
In a trial week without phones, the sports field was twice as full. | It reports what happened in a trial.`),
        ...read("Reasoning", `When phones are away, people look for something else to do, so more of them play together. | It explains how the change would work.
Because the trial changed only one thing, the fuller field was probably due to it. | It explains why the data supports the claim.`),
      ],
    },
    {
      id: "sort-p-bikes", title: "Safer Cycling", about: "An argument about the road outside school.",
      items: [
        ...read("Claim", "The town should build a cycle lane on School Road. | It is the point being argued."),
        ...read("Evidence", `Cars on School Road travel at 48 kilometres an hour on average. | It is a measurement.
Only 6 of 300 students cycle to school today. | It is a count.`),
        ...read("Reasoning", `If cars and bikes are kept apart, parents will worry less and more students will ride. | It links the plan to its effect.
Fast traffic scares riders away, which explains why so few students cycle. | It connects the two pieces of data.`),
      ],
    },
    {
      id: "sort-p-library", title: "A Longer Library Day", about: "An argument about library opening hours.",
      items: [
        ...read("Claim", "The library should stay open until six. | It is the change the writer wants."),
        ...read("Evidence", `At four o'clock, when it closes, 35 students are still working there on average. | It is a count.
Two in five students say that home is too noisy to study. | It comes from asking students.`),
        ...read("Reasoning", `Students who are still working at closing time would use the extra hours. | It explains what the count means.
If home is noisy, a quiet place nearby gives students a fair chance. | It links the survey to the claim.`),
      ],
    },
    {
      id: "sort-p-lunch", title: "Less Food in the Bin", about: "An argument about the school canteen.",
      items: [
        ...read("Claim", "The canteen should offer small and large portions. | It says what should change."),
        ...read("Evidence", `The kitchen threw away 18 kilograms of food on Tuesday. | It was weighed.
Younger students left twice as much food as older ones. | It compares what was measured.`),
        ...read("Reasoning", `Since younger students leave more, one size is probably too big for them. | It explains the pattern.
When people can choose how much they get, they waste less, so the bins would be lighter. | It says how the change would work.`),
      ],
    },
  ],
  strength: [
    {
      id: "sort-s-breakfast", title: "Breakfast and Tests", about: "Claim: eating breakfast helps students do better in morning tests.",
      items: [
        ...read("Strong Evidence", `Students chosen at random to get breakfast scored higher than those who did not, in five schools. | Random groups in several schools make other causes unlikely.
The same 200 students scored better on days with breakfast than on days without. | Comparing students with themselves is a fair test.`),
        ...read("Weak Evidence", `My cousin eats breakfast and gets top marks. | One person cannot show a pattern.
In one class, the six students who ate breakfast did well. | Six students is very few, and they may differ in other ways.`),
        ...read("Not About the Claim", `Breakfast cereal was invented in the 1800s. | It is true, but it says nothing about tests.
Most morning tests last one hour. | It is about tests, but not about breakfast.`),
      ],
    },
    {
      id: "sort-s-trees", title: "Cooler Streets", about: "Claim: planting trees makes city streets cooler in summer.",
      items: [
        ...read("Strong Evidence", `Sensors on 60 streets showed that those with trees were three degrees cooler all summer. | Many streets, measured over a long time.
After trees were planted on ten streets, they cooled, while ten similar streets did not. | There is a before, an after and a fair comparison.`),
        ...read("Weak Evidence", `A visitor said that the street with trees felt nicer. | One person's feeling is not a measurement.
On one afternoon, one street with trees was cooler than one without. | One day and two streets could be chance.`),
        ...read("Not About the Claim", `Trees give homes to birds. | A good reason to plant trees, but not about heat.
The city has 400 streets. | It does not compare temperatures.`),
      ],
    },
    {
      id: "sort-s-revision", title: "Testing Yourself", about: "Claim: testing yourself works better than reading notes again.",
      items: [
        ...read("Strong Evidence", `In twelve studies, students who tested themselves remembered more a week later. | Many studies agree.
Two groups chosen at random studied for the same time, and the self-testing group scored higher. | Time was the same, so the method made the difference.`),
        ...read("Weak Evidence", `A study app says that its quizzes make you smarter. | It wants to sell something, and gives no data.
Three friends who tested themselves passed the exam. | Three people, and nobody to compare them with.`),
        ...read("Not About the Claim", `Many students write notes in blue ink. | The color of ink does not matter here.
Exams are held twice a year. | It says nothing about how to study.`),
      ],
    },
    {
      id: "sort-s-bottles", title: "Fewer Plastic Bottles", about: "Claim: water refill points reduce plastic waste at school.",
      items: [
        ...read("Strong Evidence", `After refill points opened in eight schools, bottles in the bins fell by half for a whole year. | Several schools, and a long time.
Schools with refill points threw away fewer bottles than similar schools without them. | It compares like with like.`),
        ...read("Weak Evidence", `The bins looked emptier on the day the refill point opened. | One day, and nobody counted.
One student says that they stopped buying bottles. | One person is not a pattern.`),
        ...read("Not About the Claim", `The refill points are painted green. | Their color does not affect waste.
Drinking water keeps you healthy. | True, but the claim is about plastic.`),
      ],
    },
    {
      id: "sort-s-sleep", title: "Sleep and Goals", about: "Claim: football players score more often after a full night of sleep.",
      items: [
        ...read("Strong Evidence", `Over two seasons, 90 players scored more in practice after eight hours of sleep than after six. | Many players over a long time.
Players told at random to sleep longer for a month improved more than the others. | Random groups make other causes unlikely.`),
        ...read("Weak Evidence", `The captain slept well once and scored twice. | One night and one player.
A mattress shop says that its beds win matches. | It is selling something and shows no data.`),
        ...read("Not About the Claim", `A football match lasts 90 minutes. | It does not mention sleep.
Adults sleep less than babies. | It is about sleep, but not about scoring.`),
      ],
    },
    {
      id: "sort-s-bees", title: "Flowers and Bees", about: "Claim: wild flowers at the edge of fields bring more bees.",
      items: [
        ...read("Strong Evidence", `Fields chosen at random to get flower strips had three times as many bees as the others. | A fair comparison with many fields.
In 40 farms watched for five years, bees rose only where flowers were planted. | Many farms and a long time.`),
        ...read("Weak Evidence", `A farmer thinks there was more buzzing this year. | An impression, not a count.
One field with flowers had more bees on one sunny morning. | One field and one morning could be chance.`),
        ...read("Not About the Claim", `Bees have five eyes. | It is true, but it says nothing about flowers.
Farmers often grow wheat. | It is not about bees.`),
      ],
    },
  ],
};
