const LIST = `cat|It says meow and loves to nap.
sun|It is bright in the sky by day.
bus|Many people ride in it to school.
hat|You wear it on your head.
bee|It buzzes and makes honey.
egg|A hen lays it.
cup|You drink milk from it.
bed|You sleep in it.
map|It shows you where places are.
key|It opens a lock.
fish|It swims and has fins.
tree|It has leaves, branches and a trunk.
moon|You can see it at night, and it changes shape.
frog|It is green, and it jumps into the pond.
rain|Water that falls from clouds.
book|It has pages and a story.
ship|It sails across the sea.
drum|You hit it to make music.
nest|A bird builds it from twigs.
kite|It flies in the wind on a string.
apple|A crunchy fruit, red or green.
tiger|A big cat with stripes.
chair|You sit on it.
cloud|It is white and fluffy, up in the sky.
bread|You use two slices for a sandwich.
train|It runs on rails.
plant|It grows in soil and needs light.
horse|You can ride it, and it gallops.
clock|It tells you the time.
beach|A sandy place next to the sea.
garden|Flowers and vegetables grow here.
rocket|It flies to space.
monkey|It swings through the trees.
pencil|You write and draw with it.
window|You look outside through it.
spider|It has eight legs and spins a web.
bridge|It helps you cross a river.
butter|Yellow, and you spread it on toast.
winter|The coldest season.
castle|A king or queen might live here.
rainbow|Seven colors across the sky after a storm.
kitchen|The room where people cook.
penguin|A bird that swims but cannot fly.
blanket|It keeps you warm in bed.
library|A quiet place full of books.
giraffe|It has a very long neck.
volcano|A mountain that can send out lava.
balloon|You fill it with air at a party.
elephant|The biggest animal on land, with a trunk.
mountain|Very high land, sometimes with snow on top.
dinosaur|A giant animal from long, long ago.
sandwich|A filling between two slices.
umbrella|It keeps you dry in the rain.
keyboard|You type on it.
swimming|Moving through water with your arms and legs.
treasure|Pirates bury this in stories.`;

export const WORDS = LIST.split("\n").map((line) => {
  const [word, clue] = line.split("|");
  return { word, clue };
});
