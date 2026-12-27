// TriviaTime photo rounds (real photos). Load AFTER questions-picture.js.
// Item: [imagePath, correct, wrong1, wrong2, wrong3, altAnswers]. imagePath is relative to the site root; show it as <img>.
// Photos come from Wikimedia Commons (public domain / CC0 / CC BY / CC BY-SA). TT_PHOTO_CREDITS must stay reachable (e.g. a Credits screen) for the CC BY ones.
window.TT_PIC = window.TT_PIC || {}; window.TT_PIC_LEAD = window.TT_PIC_LEAD || {};
Object.assign(window.TT_PIC, {
 "Famous Landmarks": {
  "e": [
   [
    "pics/landmarks/eiffel-tower.jpg",
    "Eiffel Tower",
    "Tokyo Tower",
    "Blackpool Tower",
    "CN Tower",
    []
   ],
   [
    "pics/landmarks/statue-of-liberty.jpg",
    "Statue of Liberty",
    "Christ the Redeemer",
    "Motherland Calls",
    "The Spirit of Detroit",
    []
   ],
   [
    "pics/landmarks/taj-mahal.jpg",
    "Taj Mahal",
    "Jama Masjid",
    "Humayun's Tomb",
    "Golden Temple",
    []
   ],
   [
    "pics/landmarks/great-wall-of-china.jpg",
    "Great Wall of China",
    "Hadrian's Wall",
    "Berlin Wall",
    "Walls of Dubrovnik",
    []
   ],
   [
    "pics/landmarks/pyramids-of-giza.jpg",
    "Pyramids of Giza",
    "Chichen Itza",
    "Teotihuacan",
    "Pyramid of Djoser",
    []
   ],
   [
    "pics/landmarks/colosseum.jpg",
    "Colosseum",
    "Pantheon",
    "Parthenon",
    "Arena of Nîmes",
    []
   ],
   [
    "pics/landmarks/big-ben.jpg",
    "Big Ben",
    "Tower Bridge",
    "Buckingham Palace",
    "St Paul's Cathedral",
    []
   ],
   [
    "pics/landmarks/sydney-opera-house.jpg",
    "Sydney Opera House",
    "Guggenheim Bilbao",
    "Walt Disney Concert Hall",
    "Lotus Temple",
    []
   ],
   [
    "pics/landmarks/golden-gate-bridge.jpg",
    "Golden Gate Bridge",
    "Brooklyn Bridge",
    "Tower Bridge",
    "Sydney Harbour Bridge",
    []
   ],
   [
    "pics/landmarks/mount-rushmore.jpg",
    "Mount Rushmore",
    "Crazy Horse Memorial",
    "Stone Mountain",
    "Lincoln Memorial",
    []
   ],
   [
    "pics/landmarks/christ-the-redeemer.jpg",
    "Christ the Redeemer",
    "Statue of Liberty",
    "Cristo Rei",
    "Christ of Havana",
    []
   ],
   [
    "pics/landmarks/tower-bridge.jpg",
    "Tower Bridge",
    "London Bridge",
    "Golden Gate Bridge",
    "Charles Bridge",
    []
   ],
   [
    "pics/landmarks/machu-picchu.jpg",
    "Machu Picchu",
    "Angkor Wat",
    "Petra",
    "Chichen Itza",
    []
   ],
   [
    "pics/landmarks/niagara-falls.jpg",
    "Niagara Falls",
    "Victoria Falls",
    "Iguazu Falls",
    "Angel Falls",
    []
   ],
   [
    "pics/landmarks/white-house.jpg",
    "White House",
    "US Capitol",
    "Buckingham Palace",
    "Lincoln Memorial",
    []
   ],
   [
    "pics/landmarks/empire-state-building.jpg",
    "Empire State Building",
    "Chrysler Building",
    "One World Trade Center",
    "Willis Tower",
    []
   ],
   [
    "pics/landmarks/arc-de-triomphe.jpg",
    "Arc de Triomphe",
    "Brandenburg Gate",
    "Marble Arch",
    "Gateway of India",
    []
   ]
  ],
  "m": [
   [
    "pics/landmarks/leaning-tower-of-pisa.jpg",
    "Leaning Tower of Pisa",
    "Big Ben",
    "Torre del Mangia",
    "Belfry of Bruges",
    []
   ],
   [
    "pics/landmarks/st-basil-s-cathedral.jpg",
    "St. Basil's Cathedral",
    "Hagia Sophia",
    "Kremlin",
    "Church of the Savior on Blood",
    []
   ],
   [
    "pics/landmarks/parthenon.jpg",
    "Parthenon",
    "Pantheon",
    "Temple of Zeus",
    "Colosseum",
    []
   ],
   [
    "pics/landmarks/petra.jpg",
    "Petra",
    "Abu Simbel",
    "Persepolis",
    "Palmyra",
    []
   ],
   [
    "pics/landmarks/angkor-wat.jpg",
    "Angkor Wat",
    "Borobudur",
    "Bagan",
    "Wat Arun",
    []
   ],
   [
    "pics/landmarks/burj-khalifa.jpg",
    "Burj Khalifa",
    "Shanghai Tower",
    "Taipei 101",
    "Petronas Towers",
    []
   ],
   [
    "pics/landmarks/petronas-towers.jpg",
    "Petronas Towers",
    "World Trade Center",
    "Marina Bay Sands",
    "Burj Khalifa",
    []
   ],
   [
    "pics/landmarks/chichen-itza.jpg",
    "Chichen Itza",
    "Teotihuacan",
    "Tikal",
    "Machu Picchu",
    []
   ],
   [
    "pics/landmarks/neuschwanstein-castle.jpg",
    "Neuschwanstein Castle",
    "Hohenzollern Castle",
    "Château de Chambord",
    "Bran Castle",
    []
   ],
   [
    "pics/landmarks/cn-tower.jpg",
    "CN Tower",
    "Space Needle",
    "Ostankino Tower",
    "Sky Tower",
    []
   ],
   [
    "pics/landmarks/gateway-arch.jpg",
    "Gateway Arch",
    "Arc de Triomphe",
    "Marble Arch",
    "Delicate Arch",
    []
   ],
   [
    "pics/landmarks/moai-of-easter-island.jpg",
    "Moai of Easter Island",
    "Stonehenge",
    "Terracotta Army",
    "Olmec heads",
    []
   ],
   [
    "pics/landmarks/terracotta-army.jpg",
    "Terracotta Army",
    "Moai of Easter Island",
    "Leshan Giant Buddha",
    "Ellora Caves",
    []
   ],
   [
    "pics/landmarks/hagia-sophia.jpg",
    "Hagia Sophia",
    "Blue Mosque",
    "St. Basil's Cathedral",
    "Dome of the Rock",
    []
   ],
   [
    "pics/landmarks/notre-dame-de-paris.jpg",
    "Notre-Dame de Paris",
    "Westminster Abbey",
    "Reims Cathedral",
    "Cologne Cathedral",
    []
   ],
   [
    "pics/landmarks/forbidden-city.jpg",
    "Forbidden City",
    "Summer Palace",
    "Gyeongbokgung",
    "Potala Palace",
    []
   ]
  ],
  "h": [
   [
    "pics/landmarks/brandenburg-gate.jpg",
    "Brandenburg Gate",
    "Arc de Triomphe",
    "Wellington Arch",
    "Siegestor",
    []
   ],
   [
    "pics/landmarks/potala-palace.jpg",
    "Potala Palace",
    "Forbidden City",
    "Paro Taktsang",
    "Bhaktapur",
    []
   ],
   [
    "pics/landmarks/abu-simbel.jpg",
    "Abu Simbel",
    "Karnak",
    "Luxor Temple",
    "Petra",
    []
   ],
   [
    "pics/landmarks/alhambra.jpg",
    "Alhambra",
    "Alcázar of Seville",
    "Mezquita of Córdoba",
    "Topkapi Palace",
    []
   ],
   [
    "pics/landmarks/mont-saint-michel.jpg",
    "Mont-Saint-Michel",
    "St Michael's Mount",
    "Carcassonne",
    "Mont Ventoux",
    []
   ],
   [
    "pics/landmarks/borobudur.jpg",
    "Borobudur",
    "Angkor Wat",
    "Prambanan",
    "Bagan",
    []
   ],
   [
    "pics/landmarks/atomium.jpg",
    "Atomium",
    "Space Needle",
    "Unisphere",
    "Montreal Biosphere",
    []
   ],
   [
    "pics/landmarks/the-little-mermaid.jpg",
    "The Little Mermaid",
    "Manneken Pis",
    "The Kiss",
    "Lady Godiva",
    []
   ],
   [
    "pics/landmarks/manneken-pis.jpg",
    "Manneken Pis",
    "The Little Mermaid",
    "David",
    "Bremen Town Musicians",
    []
   ],
   [
    "pics/landmarks/charles-bridge.jpg",
    "Charles Bridge",
    "Ponte Vecchio",
    "Rialto Bridge",
    "Chain Bridge",
    []
   ],
   [
    "pics/landmarks/ponte-vecchio.jpg",
    "Ponte Vecchio",
    "Rialto Bridge",
    "Charles Bridge",
    "Bridge of Sighs",
    []
   ],
   [
    "pics/landmarks/rialto-bridge.jpg",
    "Rialto Bridge",
    "Ponte Vecchio",
    "Bridge of Sighs",
    "Charles Bridge",
    []
   ],
   [
    "pics/landmarks/hungarian-parliament.jpg",
    "Hungarian Parliament",
    "Palace of Westminster",
    "Reichstag",
    "Vienna City Hall",
    []
   ],
   [
    "pics/landmarks/kinkaku-ji.jpg",
    "Kinkaku-ji",
    "Fushimi Inari",
    "Todai-ji",
    "Himeji Castle",
    []
   ],
   [
    "pics/landmarks/himeji-castle.jpg",
    "Himeji Castle",
    "Osaka Castle",
    "Kinkaku-ji",
    "Matsumoto Castle",
    []
   ],
   [
    "pics/landmarks/leshan-giant-buddha.jpg",
    "Leshan Giant Buddha",
    "Tian Tan Buddha",
    "Great Buddha of Kamakura",
    "Spring Temple Buddha",
    []
   ],
   [
    "pics/landmarks/shwedagon-pagoda.jpg",
    "Shwedagon Pagoda",
    "Wat Arun",
    "Golden Temple",
    "Boudhanath",
    []
   ],
   [
    "pics/landmarks/golden-temple.jpg",
    "Golden Temple",
    "Taj Mahal",
    "Shwedagon Pagoda",
    "Akshardham",
    []
   ],
   [
    "pics/landmarks/ha-long-bay.jpg",
    "Ha Long Bay",
    "Phi Phi Islands",
    "Guilin",
    "Milford Sound",
    []
   ]
  ]
 },
 "Animal Close-ups": {
  "e": [
   [
    "pics/animals/lion.jpg",
    "Lion",
    "Tiger",
    "Leopard",
    "Cheetah",
    []
   ],
   [
    "pics/animals/tiger.jpg",
    "Tiger",
    "Lion",
    "Leopard",
    "Jaguar",
    []
   ],
   [
    "pics/animals/zebra.jpg",
    "Zebra",
    "Tiger",
    "Okapi",
    "Horse",
    []
   ],
   [
    "pics/animals/giraffe.jpg",
    "Giraffe",
    "Okapi",
    "Camel",
    "Deer",
    []
   ],
   [
    "pics/animals/giant-panda.jpg",
    "Giant panda",
    "Red panda",
    "Koala",
    "Raccoon",
    []
   ],
   [
    "pics/animals/flamingo.jpg",
    "Flamingo",
    "Pelican",
    "Stork",
    "Heron",
    []
   ],
   [
    "pics/animals/peacock.jpg",
    "Peacock",
    "Parrot",
    "Pheasant",
    "Turkey",
    []
   ],
   [
    "pics/animals/cat.jpg",
    "Cat",
    "Dog",
    "Snake",
    "Owl",
    []
   ],
   [
    "pics/animals/dog.jpg",
    "Dog",
    "Cat",
    "Bear",
    "Cow",
    []
   ],
   [
    "pics/animals/horse.jpg",
    "Horse",
    "Cow",
    "Deer",
    "Donkey",
    []
   ],
   [
    "pics/animals/sheep.jpg",
    "Sheep",
    "Goat",
    "Llama",
    "Alpaca",
    []
   ],
   [
    "pics/animals/butterfly.jpg",
    "Butterfly",
    "Moth",
    "Dragonfly",
    "Bee",
    []
   ],
   [
    "pics/animals/bee.jpg",
    "Bee",
    "Wasp",
    "Fly",
    "Hornet",
    []
   ]
  ],
  "m": [
   [
    "pics/animals/chameleon.jpg",
    "Chameleon",
    "Gecko",
    "Iguana",
    "Frog",
    []
   ],
   [
    "pics/animals/snake.jpg",
    "Snake",
    "Lizard",
    "Fish",
    "Crocodile",
    []
   ],
   [
    "pics/animals/starfish.jpg",
    "Starfish",
    "Sea urchin",
    "Coral",
    "Jellyfish",
    []
   ],
   [
    "pics/animals/sea-turtle.jpg",
    "Sea turtle",
    "Tortoise",
    "Iguana",
    "Seal",
    []
   ],
   [
    "pics/animals/koala.jpg",
    "Koala",
    "Wombat",
    "Sloth",
    "Panda",
    []
   ],
   [
    "pics/animals/hippo.jpg",
    "Hippo",
    "Rhino",
    "Elephant",
    "Walrus",
    []
   ],
   [
    "pics/animals/macaw.jpg",
    "Macaw",
    "Toucan",
    "Peacock",
    "Flamingo",
    []
   ],
   [
    "pics/animals/bald-eagle.jpg",
    "Bald eagle",
    "Hawk",
    "Vulture",
    "Owl",
    []
   ],
   [
    "pics/animals/ladybug.jpg",
    "Ladybug",
    "Beetle",
    "Spider",
    "Ant",
    []
   ],
   [
    "pics/animals/dragonfly.jpg",
    "Dragonfly",
    "Fly",
    "Bee",
    "Butterfly",
    []
   ],
   [
    "pics/animals/porcupine.jpg",
    "Porcupine",
    "Hedgehog",
    "Echidna",
    "Skunk",
    []
   ]
  ],
  "h": [
   [
    "pics/animals/axolotl.jpg",
    "Axolotl",
    "Salamander",
    "Newt",
    "Tadpole",
    []
   ],
   [
    "pics/animals/okapi.jpg",
    "Okapi",
    "Zebra",
    "Giraffe",
    "Tapir",
    []
   ],
   [
    "pics/animals/platypus.jpg",
    "Platypus",
    "Otter",
    "Beaver",
    "Duck",
    []
   ],
   [
    "pics/animals/narwhal.jpg",
    "Narwhal",
    "Beluga",
    "Walrus",
    "Swordfish",
    []
   ],
   [
    "pics/animals/tarsier.jpg",
    "Tarsier",
    "Lemur",
    "Bush baby",
    "Loris",
    []
   ],
   [
    "pics/animals/aye-aye.jpg",
    "Aye-aye",
    "Lemur",
    "Tarsier",
    "Bat",
    []
   ],
   [
    "pics/animals/star-nosed-mole.jpg",
    "Star-nosed mole",
    "Naked mole-rat",
    "Shrew",
    "Vole",
    []
   ],
   [
    "pics/animals/tapir.jpg",
    "Tapir",
    "Anteater",
    "Pig",
    "Okapi",
    []
   ],
   [
    "pics/animals/komodo-dragon.jpg",
    "Komodo dragon",
    "Iguana",
    "Monitor lizard",
    "Crocodile",
    []
   ],
   [
    "pics/animals/seahorse.jpg",
    "Seahorse",
    "Pipefish",
    "Eel",
    "Shrimp",
    []
   ],
   [
    "pics/animals/mantis-shrimp.jpg",
    "Mantis shrimp",
    "Lobster",
    "Crayfish",
    "Prawn",
    []
   ],
   [
    "pics/animals/cuttlefish.jpg",
    "Cuttlefish",
    "Squid",
    "Octopus",
    "Nautilus",
    []
   ],
   [
    "pics/animals/shoebill.jpg",
    "Shoebill",
    "Pelican",
    "Heron",
    "Stork",
    []
   ],
   [
    "pics/animals/capybara.jpg",
    "Capybara",
    "Beaver",
    "Guinea pig",
    "Wombat",
    []
   ],
   [
    "pics/animals/meerkat.jpg",
    "Meerkat",
    "Mongoose",
    "Prairie dog",
    "Ferret",
    []
   ],
   [
    "pics/animals/red-panda.jpg",
    "Red panda",
    "Raccoon",
    "Fox",
    "Panda",
    []
   ]
  ]
 },
 "Zoomed-in Objects": {
  "e": [
   [
    "pics/objects/basketball.jpg",
    "Basketball",
    "Football",
    "Volleyball",
    "Pumpkin",
    []
   ],
   [
    "pics/objects/zipper.jpg",
    "Zipper",
    "Velcro",
    "Chain",
    "Buttons",
    []
   ],
   [
    "pics/objects/toothbrush.jpg",
    "Toothbrush",
    "Hairbrush",
    "Paintbrush",
    "Broom",
    []
   ],
   [
    "pics/objects/keyboard.jpg",
    "Keyboard",
    "Calculator",
    "Remote control",
    "Phone",
    []
   ],
   [
    "pics/objects/scissors.jpg",
    "Scissors",
    "Pliers",
    "Tweezers",
    "Knife",
    []
   ],
   [
    "pics/objects/light-bulb.jpg",
    "Light bulb",
    "Glass jar",
    "Ornament",
    "Vase",
    []
   ],
   [
    "pics/objects/dice.jpg",
    "Dice",
    "Sugar cubes",
    "Dominoes",
    "LEGO bricks",
    []
   ],
   [
    "pics/objects/pineapple.jpg",
    "Pineapple",
    "Pinecone",
    "Artichoke",
    "Coconut",
    []
   ],
   [
    "pics/objects/sponge.jpg",
    "Sponge",
    "Bread",
    "Cheese",
    "Cake",
    []
   ],
   [
    "pics/objects/honeycomb.jpg",
    "Honeycomb",
    "Waffle",
    "Corn",
    "Sponge",
    []
   ]
  ],
  "m": [
   [
    "pics/objects/kiwi-fruit.jpg",
    "Kiwi fruit",
    "Lime",
    "Avocado",
    "Cucumber",
    []
   ],
   [
    "pics/objects/pomegranate.jpg",
    "Pomegranate",
    "Red grapes",
    "Cranberries",
    "Raspberries",
    []
   ],
   [
    "pics/objects/cauliflower.jpg",
    "Cauliflower",
    "Broccoli",
    "Popcorn",
    "Cotton",
    []
   ],
   [
    "pics/objects/velcro.jpg",
    "Velcro",
    "Carpet",
    "Towel",
    "Sponge",
    []
   ],
   [
    "pics/objects/matches.jpg",
    "Matches",
    "Toothpicks",
    "Pencils",
    "Chopsticks",
    []
   ],
   [
    "pics/objects/safety-pin.jpg",
    "Safety pin",
    "Paper clip",
    "Needle",
    "Hair pin",
    []
   ],
   [
    "pics/objects/guitar.jpg",
    "Guitar",
    "Harp",
    "Violin",
    "Piano",
    []
   ],
   [
    "pics/objects/bicycle-chain.jpg",
    "Bicycle chain",
    "Watch strap",
    "Necklace",
    "Zipper",
    []
   ],
   [
    "pics/objects/vinyl-record.jpg",
    "Vinyl record",
    "CD",
    "Tire",
    "Pizza",
    []
   ],
   [
    "pics/objects/padlock.jpg",
    "Padlock",
    "Door handle",
    "Belt buckle",
    "Stapler",
    []
   ],
   [
    "pics/objects/feather.jpg",
    "Feather",
    "Leaf",
    "Fern",
    "Fishbone",
    []
   ],
   [
    "pics/objects/pine-cone.jpg",
    "Pine cone",
    "Pineapple",
    "Artichoke",
    "Acorn",
    []
   ],
   [
    "pics/objects/banana.jpg",
    "Banana",
    "Corn",
    "Mango",
    "Plantain",
    []
   ]
  ],
  "h": [
   [
    "pics/objects/egg-carton.jpg",
    "Egg carton",
    "Ice cube tray",
    "Muffin tin",
    "Pill box",
    []
   ],
   [
    "pics/objects/cheese-grater.jpg",
    "Cheese grater",
    "Sieve",
    "Whisk",
    "Colander",
    []
   ],
   [
    "pics/objects/whisk.jpg",
    "Whisk",
    "Spatula",
    "Bulb",
    "Birdcage",
    []
   ],
   [
    "pics/objects/colander.jpg",
    "Colander",
    "Sieve",
    "Lampshade",
    "Helmet",
    []
   ],
   [
    "pics/objects/fusilli-pasta.jpg",
    "Fusilli pasta",
    "Screws",
    "Springs",
    "Pretzels",
    []
   ],
   [
    "pics/objects/rice.jpg",
    "Rice",
    "Sugar",
    "Salt",
    "Sand",
    []
   ],
   [
    "pics/objects/sugar-cubes.jpg",
    "Sugar cubes",
    "Ice cubes",
    "Salt",
    "Dice",
    []
   ],
   [
    "pics/objects/coffee-beans.jpg",
    "Coffee beans",
    "Cocoa beans",
    "Peanuts",
    "Pinto beans",
    []
   ],
   [
    "pics/objects/towel.jpg",
    "Towel",
    "Carpet",
    "Sponge",
    "Moss",
    []
   ],
   [
    "pics/objects/denim.jpg",
    "Denim",
    "Canvas",
    "Wool",
    "Leather",
    []
   ],
   [
    "pics/objects/brick-wall.jpg",
    "Brick wall",
    "Cobblestones",
    "Tiles",
    "Bread",
    []
   ],
   [
    "pics/objects/sandpaper.jpg",
    "Sandpaper",
    "Asphalt",
    "Concrete",
    "Toast",
    []
   ],
   [
    "pics/objects/marbles.jpg",
    "Marbles",
    "Grapes",
    "Beads",
    "Ice",
    []
   ],
   [
    "pics/objects/walnut.jpg",
    "Walnut",
    "Brain coral",
    "Pecan",
    "Pretzel",
    []
   ]
  ]
 },
 "Faces from History": {
  "e": [
   [
    "pics/faces/abraham-lincoln.jpg",
    "Abraham Lincoln",
    "George Washington",
    "Ulysses S. Grant",
    "Andrew Jackson",
    []
   ],
   [
    "pics/faces/george-washington.jpg",
    "George Washington",
    "Thomas Jefferson",
    "John Adams",
    "Benjamin Franklin",
    []
   ],
   [
    "pics/faces/martin-luther-king-jr.jpg",
    "Martin Luther King Jr.",
    "Malcolm X",
    "Frederick Douglass",
    "Jesse Jackson",
    []
   ],
   [
    "pics/faces/benjamin-franklin.jpg",
    "Benjamin Franklin",
    "Thomas Jefferson",
    "John Hancock",
    "Isaac Newton",
    []
   ],
   [
    "pics/faces/napoleon-bonaparte.jpg",
    "Napoleon Bonaparte",
    "Louis XIV",
    "Julius Caesar",
    "Charlemagne",
    []
   ],
   [
    "pics/faces/mahatma-gandhi.jpg",
    "Mahatma Gandhi",
    "Jawaharlal Nehru",
    "Dalai Lama",
    "Nelson Mandela",
    []
   ],
   [
    "pics/faces/winston-churchill.jpg",
    "Winston Churchill",
    "Franklin D. Roosevelt",
    "Neville Chamberlain",
    "Charles de Gaulle",
    []
   ],
   [
    "pics/faces/john-f-kennedy.jpg",
    "John F. Kennedy",
    "Richard Nixon",
    "Lyndon B. Johnson",
    "Robert F. Kennedy",
    []
   ],
   [
    "pics/faces/marilyn-monroe.jpg",
    "Marilyn Monroe",
    "Audrey Hepburn",
    "Grace Kelly",
    "Elizabeth Taylor",
    []
   ],
   [
    "pics/faces/charlie-chaplin.jpg",
    "Charlie Chaplin",
    "Buster Keaton",
    "Harold Lloyd",
    "Laurel and Hardy",
    []
   ],
   [
    "pics/faces/isaac-newton.jpg",
    "Isaac Newton",
    "Galileo Galilei",
    "Johannes Kepler",
    "René Descartes",
    []
   ],
   [
    "pics/faces/william-shakespeare.jpg",
    "William Shakespeare",
    "Christopher Marlowe",
    "Geoffrey Chaucer",
    "John Milton",
    []
   ],
   [
    "pics/faces/theodore-roosevelt.jpg",
    "Theodore Roosevelt",
    "William Howard Taft",
    "Woodrow Wilson",
    "Franklin D. Roosevelt",
    []
   ]
  ],
  "m": [
   [
    "pics/faces/marie-curie.jpg",
    "Marie Curie",
    "Rosalind Franklin",
    "Ada Lovelace",
    "Florence Nightingale",
    []
   ],
   [
    "pics/faces/frederick-douglass.jpg",
    "Frederick Douglass",
    "Booker T. Washington",
    "W. E. B. Du Bois",
    "Harriet Tubman",
    []
   ],
   [
    "pics/faces/harriet-tubman.jpg",
    "Harriet Tubman",
    "Sojourner Truth",
    "Rosa Parks",
    "Mary McLeod Bethune",
    []
   ],
   [
    "pics/faces/charles-darwin.jpg",
    "Charles Darwin",
    "Karl Marx",
    "Leo Tolstoy",
    "Charles Dickens",
    []
   ],
   [
    "pics/faces/thomas-edison.jpg",
    "Thomas Edison",
    "Henry Ford",
    "Alexander Graham Bell",
    "Nikola Tesla",
    []
   ],
   [
    "pics/faces/nikola-tesla.jpg",
    "Nikola Tesla",
    "Thomas Edison",
    "Guglielmo Marconi",
    "Albert Einstein",
    []
   ],
   [
    "pics/faces/ludwig-van-beethoven.jpg",
    "Ludwig van Beethoven",
    "Wolfgang Amadeus Mozart",
    "Johann Sebastian Bach",
    "Franz Schubert",
    []
   ],
   [
    "pics/faces/wolfgang-amadeus-mozart.jpg",
    "Wolfgang Amadeus Mozart",
    "Ludwig van Beethoven",
    "Joseph Haydn",
    "Antonio Vivaldi",
    []
   ],
   [
    "pics/faces/vincent-van-gogh.jpg",
    "Vincent van Gogh",
    "Paul Gauguin",
    "Claude Monet",
    "Pablo Picasso",
    []
   ],
   [
    "pics/faces/frida-kahlo.jpg",
    "Frida Kahlo",
    "Georgia O'Keeffe",
    "Diego Rivera",
    "Coco Chanel",
    []
   ],
   [
    "pics/faces/queen-elizabeth-i.jpg",
    "Queen Elizabeth I",
    "Mary, Queen of Scots",
    "Queen Victoria",
    "Anne Boleyn",
    []
   ],
   [
    "pics/faces/henry-viii.jpg",
    "Henry VIII",
    "Richard III",
    "Henry VII",
    "Edward VI",
    []
   ],
   [
    "pics/faces/mark-twain.jpg",
    "Mark Twain",
    "Walt Whitman",
    "Ernest Hemingway",
    "Edgar Allan Poe",
    []
   ],
   [
    "pics/faces/edgar-allan-poe.jpg",
    "Edgar Allan Poe",
    "Nathaniel Hawthorne",
    "Mark Twain",
    "Herman Melville",
    []
   ],
   [
    "pics/faces/rosa-parks.jpg",
    "Rosa Parks",
    "Harriet Tubman",
    "Coretta Scott King",
    "Maya Angelou",
    []
   ],
   [
    "pics/faces/florence-nightingale.jpg",
    "Florence Nightingale",
    "Clara Barton",
    "Mary Seacole",
    "Marie Curie",
    []
   ],
   [
    "pics/faces/leonardo-da-vinci.jpg",
    "Leonardo da Vinci",
    "Michelangelo",
    "Galileo Galilei",
    "Raphael",
    []
   ],
   [
    "pics/faces/muhammad-ali.jpg",
    "Muhammad Ali",
    "Joe Frazier",
    "Sonny Liston",
    "George Foreman",
    []
   ]
  ],
  "h": [
   [
    "pics/faces/ada-lovelace.jpg",
    "Ada Lovelace",
    "Mary Shelley",
    "Jane Austen",
    "Charlotte Brontë",
    []
   ],
   [
    "pics/faces/sigmund-freud.jpg",
    "Sigmund Freud",
    "Carl Jung",
    "Karl Marx",
    "Charles Darwin",
    []
   ],
   [
    "pics/faces/karl-marx.jpg",
    "Karl Marx",
    "Friedrich Engels",
    "Leo Tolstoy",
    "Charles Darwin",
    []
   ],
   [
    "pics/faces/alexander-graham-bell.jpg",
    "Alexander Graham Bell",
    "Thomas Edison",
    "Samuel Morse",
    "Guglielmo Marconi",
    []
   ],
   [
    "pics/faces/jane-austen.jpg",
    "Jane Austen",
    "Charlotte Brontë",
    "Mary Shelley",
    "Emily Dickinson",
    []
   ],
   [
    "pics/faces/galileo-galilei.jpg",
    "Galileo Galilei",
    "Nicolaus Copernicus",
    "Isaac Newton",
    "Johannes Kepler",
    []
   ],
   [
    "pics/faces/johann-sebastian-bach.jpg",
    "Johann Sebastian Bach",
    "George Frideric Handel",
    "Wolfgang Amadeus Mozart",
    "Joseph Haydn",
    []
   ],
   [
    "pics/faces/catherine-the-great.jpg",
    "Catherine the Great",
    "Maria Theresa",
    "Queen Victoria",
    "Marie Antoinette",
    []
   ],
   [
    "pics/faces/marie-antoinette.jpg",
    "Marie Antoinette",
    "Catherine the Great",
    "Josephine Bonaparte",
    "Queen Victoria",
    []
   ],
   [
    "pics/faces/ulysses-s-grant.jpg",
    "Ulysses S. Grant",
    "Robert E. Lee",
    "William T. Sherman",
    "Abraham Lincoln",
    []
   ],
   [
    "pics/faces/thomas-jefferson.jpg",
    "Thomas Jefferson",
    "James Madison",
    "John Adams",
    "James Monroe",
    []
   ],
   [
    "pics/faces/wright-brothers.jpg",
    "Wright brothers",
    "Lumière brothers",
    "Grimm brothers",
    "Marx Brothers",
    []
   ],
   [
    "pics/faces/helen-keller.jpg",
    "Helen Keller",
    "Anne Sullivan",
    "Eleanor Roosevelt",
    "Florence Nightingale",
    []
   ],
   [
    "pics/faces/che-guevara.jpg",
    "Che Guevara",
    "Fidel Castro",
    "Emiliano Zapata",
    "Simón Bolívar",
    []
   ]
  ]
 },
 "Guess the Decade": {
  "e": [
   [
    "pics/decades/wright-flyer.jpg",
    "1900s",
    "1920s",
    "1880s",
    "1940s",
    []
   ],
   [
    "pics/decades/moon-landing.jpg",
    "1960s",
    "1940s",
    "1980s",
    "1990s",
    []
   ],
   [
    "pics/decades/dust-bowl.jpg",
    "1930s",
    "1960s",
    "1890s",
    "1980s",
    []
   ],
   [
    "pics/decades/woodstock.jpg",
    "1960s",
    "1940s",
    "1990s",
    "1920s",
    []
   ],
   [
    "pics/decades/hindenburg.jpg",
    "1930s",
    "1960s",
    "1900s",
    "1980s",
    []
   ],
   [
    "pics/decades/berlin-wall-falls.jpg",
    "1980s",
    "1950s",
    "1960s",
    "2000s",
    []
   ],
   [
    "pics/decades/vj-day.jpg",
    "1940s",
    "1910s",
    "1960s",
    "1980s",
    []
   ],
   [
    "pics/decades/golden-gate-construction.jpg",
    "1930s",
    "1960s",
    "1890s",
    "1980s",
    []
   ],
   [
    "pics/decades/titanic.jpg",
    "1910s",
    "1940s",
    "1880s",
    "1960s",
    []
   ],
   [
    "pics/decades/shuttle-launch.jpg",
    "1980s",
    "1960s",
    "1950s",
    "2000s",
    []
   ],
   [
    "pics/decades/skyscraper-lunch.jpg",
    "1930s",
    "1960s",
    "1900s",
    "1980s",
    []
   ],
   [
    "pics/decades/beatles-arrive.jpg",
    "1960s",
    "1940s",
    "1980s",
    "1920s",
    []
   ],
   [
    "pics/decades/migrant-mother.jpg",
    "1930s",
    "1960s",
    "1890s",
    "1980s",
    []
   ],
   [
    "pics/decades/iwo-jima.jpg",
    "1940s",
    "1910s",
    "1960s",
    "1980s",
    []
   ]
  ],
  "m": [
   [
    "pics/decades/eiffel-construction.jpg",
    "1880s",
    "1910s",
    "1850s",
    "1930s",
    []
   ],
   [
    "pics/decades/penny-farthing.jpg",
    "1880s",
    "1920s",
    "1950s",
    "1840s",
    []
   ],
   [
    "pics/decades/suffrage-parade.jpg",
    "1910s",
    "1940s",
    "1880s",
    "1960s",
    []
   ],
   [
    "pics/decades/march-on-washington.jpg",
    "1960s",
    "1940s",
    "1980s",
    "1920s",
    []
   ],
   [
    "pics/decades/selma-march.jpg",
    "1960s",
    "1940s",
    "1980s",
    "1920s",
    []
   ],
   [
    "pics/decades/riveter.jpg",
    "1940s",
    "1910s",
    "1960s",
    "1980s",
    []
   ],
   [
    "pics/decades/st-helens.jpg",
    "1980s",
    "1960s",
    "1950s",
    "2000s",
    []
   ]
  ],
  "h": [
   [
    "pics/decades/brooklyn-bridge-construction.jpg",
    "1870s",
    "1900s",
    "1840s",
    "1930s",
    []
   ],
   [
    "pics/decades/civil-war.jpg",
    "1860s",
    "1890s",
    "1830s",
    "1910s",
    []
   ],
   [
    "pics/decades/rushmore-construction.jpg",
    "1930s",
    "1900s",
    "1950s",
    "1970s",
    []
   ],
   [
    "pics/decades/sf-earthquake.jpg",
    "1900s",
    "1930s",
    "1870s",
    "1950s",
    []
   ],
   [
    "pics/decades/panama-canal.jpg",
    "1910s",
    "1940s",
    "1880s",
    "1960s",
    []
   ],
   [
    "pics/decades/hubble-deploy.jpg",
    "1990s",
    "1970s",
    "2000s",
    "1960s",
    []
   ],
   [
    "pics/decades/ww1-trenches.jpg",
    "1910s",
    "1940s",
    "1880s",
    "1960s",
    []
   ],
   [
    "pics/decades/blitz.jpg",
    "1940s",
    "1910s",
    "1960s",
    "1980s",
    []
   ],
   [
    "pics/decades/eniac.jpg",
    "1940s",
    "1960s",
    "1910s",
    "1980s",
    []
   ],
   [
    "pics/decades/polaroid.jpg",
    "1970s",
    "1950s",
    "1990s",
    "1930s",
    []
   ]
  ]
 },
 "Logo Shapes": {
  "e": [
   [
    "pics/logos/apple.jpg",
    "Apple",
    "Samsung",
    "Microsoft",
    "Sony",
    []
   ],
   [
    "pics/logos/mcdonalds.jpg",
    "McDonald's",
    "Burger King",
    "Wendy's",
    "Taco Bell",
    []
   ],
   [
    "pics/logos/mercedes.jpg",
    "Mercedes-Benz",
    "BMW",
    "Audi",
    "Volkswagen",
    []
   ],
   [
    "pics/logos/olympics.jpg",
    "Olympic Games",
    "FIFA World Cup",
    "Commonwealth Games",
    "Paralympics",
    []
   ],
   [
    "pics/logos/target.jpg",
    "Target",
    "Walmart",
    "Costco",
    "Kmart",
    []
   ],
   [
    "pics/logos/chrome.jpg",
    "Google Chrome",
    "Firefox",
    "Safari",
    "Internet Explorer",
    []
   ],
   [
    "pics/logos/recycling.jpg",
    "Recycling",
    "Biohazard",
    "Radioactive",
    "Fair Trade",
    []
   ],
   [
    "pics/logos/whatsapp.jpg",
    "WhatsApp",
    "Messenger",
    "Telegram",
    "Signal",
    []
   ]
  ],
  "m": [
   [
    "pics/logos/mitsubishi.jpg",
    "Mitsubishi",
    "Subaru",
    "Mazda",
    "Suzuki",
    []
   ],
   [
    "pics/logos/subaru.jpg",
    "Subaru",
    "Mitsubishi",
    "Mazda",
    "Kia",
    []
   ],
   [
    "pics/logos/honda.jpg",
    "Honda",
    "Hyundai",
    "Lexus",
    "Mazda",
    []
   ],
   [
    "pics/logos/adidas.jpg",
    "Adidas",
    "Nike",
    "Puma",
    "Fila",
    []
   ],
   [
    "pics/logos/playstation.jpg",
    "PlayStation",
    "Xbox",
    "Nintendo",
    "Sega",
    []
   ],
   [
    "pics/logos/android.jpg",
    "Android",
    "Linux",
    "Windows",
    "iOS",
    []
   ]
  ],
  "h": [
   [
    "pics/logos/pinterest.jpg",
    "Pinterest",
    "Pandora",
    "PayPal",
    "Patreon",
    []
   ],
   [
    "pics/logos/ubuntu.jpg",
    "Ubuntu",
    "Debian",
    "Fedora",
    "Linux Mint",
    []
   ],
   [
    "pics/logos/bluetooth.jpg",
    "Bluetooth",
    "Wi-Fi",
    "USB",
    "NFC",
    []
   ],
   [
    "pics/logos/instagram.jpg",
    "Instagram",
    "Snapchat",
    "Pinterest",
    "Facebook",
    []
   ],
   [
    "pics/logos/spotify.jpg",
    "Spotify",
    "Apple Music",
    "Pandora",
    "SoundCloud",
    []
   ]
  ]
 },
 "Classic Movie Stills": {
  "e": [
   [
    "pics/stills/steamboat-willie.jpg",
    "Steamboat Willie",
    "Fantasia",
    "Snow White",
    "Pinocchio",
    []
   ],
   [
    "pics/stills/metropolis.jpg",
    "Metropolis",
    "Nosferatu",
    "A Trip to the Moon",
    "Frankenstein",
    []
   ],
   [
    "pics/stills/the-kid.jpg",
    "The Kid",
    "The Gold Rush",
    "City Lights",
    "Modern Times",
    []
   ],
   [
    "pics/stills/the-general.jpg",
    "The General",
    "Safety Last!",
    "The Great Train Robbery",
    "Sherlock Jr.",
    []
   ],
   [
    "pics/stills/charade.jpg",
    "Charade",
    "Breakfast at Tiffany's",
    "Roman Holiday",
    "North by Northwest",
    []
   ],
   [
    "pics/stills/gold-rush.jpg",
    "The Gold Rush",
    "The Kid",
    "City Lights",
    "The Great Dictator",
    []
   ]
  ],
  "m": [
   [
    "pics/stills/caligari.jpg",
    "The Cabinet of Dr. Caligari",
    "Nosferatu",
    "Metropolis",
    "M",
    []
   ],
   [
    "pics/stills/hunchback-1923.jpg",
    "The Hunchback of Notre Dame",
    "The Phantom of the Opera",
    "Frankenstein",
    "Les Misérables",
    []
   ],
   [
    "pics/stills/potemkin.jpg",
    "Battleship Potemkin",
    "Metropolis",
    "Napoleon",
    "October",
    []
   ],
   [
    "pics/stills/jazz-singer.jpg",
    "The Jazz Singer",
    "Singin' in the Rain",
    "Show Boat",
    "42nd Street",
    []
   ],
   [
    "pics/stills/wings-1927.jpg",
    "Wings",
    "All Quiet on the Western Front",
    "The Big Parade",
    "Hell's Angels",
    []
   ],
   [
    "pics/stills/all-quiet.jpg",
    "All Quiet on the Western Front",
    "Wings",
    "Paths of Glory",
    "Lawrence of Arabia",
    []
   ],
   [
    "pics/stills/plan-9.jpg",
    "Plan 9 from Outer Space",
    "The Day the Earth Stood Still",
    "Forbidden Planet",
    "The Blob",
    []
   ],
   [
    "pics/stills/ben-hur-1925.jpg",
    "Ben-Hur (1925)",
    "Spartacus",
    "Cleopatra",
    "The Ten Commandments",
    []
   ],
   [
    "pics/stills/animal-crackers.jpg",
    "Animal Crackers",
    "Duck Soup",
    "A Night at the Opera",
    "The Cocoanuts",
    []
   ]
  ],
  "h": [
   [
    "pics/stills/lost-world-1925.jpg",
    "The Lost World",
    "King Kong",
    "Jurassic Park",
    "Godzilla",
    []
   ],
   [
    "pics/stills/last-man-on-earth.jpg",
    "The Last Man on Earth",
    "I Am Legend",
    "Night of the Living Dead",
    "The Omega Man",
    []
   ],
   [
    "pics/stills/detour.jpg",
    "Detour",
    "Double Indemnity",
    "The Maltese Falcon",
    "Out of the Past",
    []
   ],
   [
    "pics/stills/doa-1950.jpg",
    "D.O.A.",
    "Sunset Boulevard",
    "Double Indemnity",
    "The Big Sleep",
    []
   ],
   [
    "pics/stills/birth-of-a-nation.jpg",
    "The Birth of a Nation",
    "Intolerance",
    "Gone with the Wind",
    "Wings",
    []
   ],
   [
    "pics/stills/intolerance.jpg",
    "Intolerance",
    "Ben-Hur (1925)",
    "Cleopatra",
    "The Ten Commandments",
    []
   ],
   [
    "pics/stills/haxan.jpg",
    "Häxan",
    "Nosferatu",
    "Faust",
    "The Cabinet of Dr. Caligari",
    []
   ],
   [
    "pics/stills/movie-camera.jpg",
    "Man with a Movie Camera",
    "Battleship Potemkin",
    "Metropolis",
    "Berlin: Symphony of a Metropolis",
    []
   ]
  ]
 }
});
Object.assign(window.TT_PIC_LEAD, {"Famous Landmarks": "Which famous landmark is this?", "Animal Close-ups": "Which animal is this close-up of?", "Zoomed-in Objects": "What is this zoomed-in picture of?", "Faces from History": "Who is this famous face from history?", "Guess the Decade": "Which decade was this photo taken in?", "Logo Shapes": "Which brand or symbol is this logo?", "Classic Movie Stills": "Which classic movie is this scene from?"});
window.TT_PHOTO_CREDITS = {
"pics/landmarks/eiffel-tower.jpg": {
"file": "File:Eiffel Tower from the Champ de Mars under a clear blue sky, Paris.jpg",
"license": "CC BY 4.0",
"author": "NYC-Man2026",
"url": "https://commons.wikimedia.org/wiki/File%3AEiffel_Tower_from_the_Champ_de_Mars_under_a_clear_blue_sky%2C_Paris.jpg"
},
"pics/landmarks/statue-of-liberty.jpg": {
"file": "File:Liberty Island photo Don Ramey Logan.jpg",
"license": "CC BY 4.0",
"author": "Don Ramey Logan",
"url": "https://commons.wikimedia.org/wiki/File%3ALiberty_Island_photo_Don_Ramey_Logan.jpg"
},
"pics/landmarks/taj-mahal.jpg": {
"file": "File:Taj Mahal, Agra, India edit2.jpg",
"license": "CC BY-SA 4.0",
"author": "Yann; edited by King of Hearts",
"url": "https://commons.wikimedia.org/wiki/File%3ATaj_Mahal%2C_Agra%2C_India_edit2.jpg"
},
"pics/landmarks/great-wall-of-china.jpg": {
"file": "File:Great Wall of China July 2006.JPG",
"license": "CC0",
"author": "Velatrix",
"url": "https://commons.wikimedia.org/wiki/File%3AGreat_Wall_of_China_July_2006.JPG"
},
"pics/landmarks/pyramids-of-giza.jpg": {
"file": "File:Great Sphinx of Giza (أبو الهول).jpg",
"license": "CC BY-SA 4.0",
"author": "Petar Milošević",
"url": "https://commons.wikimedia.org/wiki/File%3AGreat_Sphinx_of_Giza_%28%D8%A3%D8%A8%D9%88_%D8%A7%D9%84%D9%87%D9%88%D9%84%29.jpg"
},
"pics/landmarks/colosseum.jpg": {
"file": "File:Colosseum of Rome and Roman forum.jpg",
"license": "CC0",
"author": "Wilfredo Rodríguez (Wilfredor)",
"url": "https://commons.wikimedia.org/wiki/File%3AColosseum_of_Rome_and_Roman_forum.jpg"
},
"pics/landmarks/big-ben.jpg": {
"file": "File:Big Ben at sunset - 2014-10-27 17-30.jpg",
"license": "CC BY-SA 4.0",
"author": "Colin",
"url": "https://commons.wikimedia.org/wiki/File%3ABig_Ben_at_sunset_-_2014-10-27_17-30.jpg"
},
"pics/landmarks/sydney-opera-house.jpg": {
"file": "File:Sydney Opera House - Dec 2008.jpg",
"license": "CC BY-SA 3.0",
"author": "Diliff",
"url": "https://commons.wikimedia.org/wiki/File%3ASydney_Opera_House_-_Dec_2008.jpg"
},
"pics/landmarks/golden-gate-bridge.jpg": {
"file": "File:San Francisco (CA, USA), Golden Gate Bridge -- 2022 -- 3023 (bw).jpg",
"license": "CC BY-SA 4.0",
"author": "Dietmar Rabich",
"url": "https://commons.wikimedia.org/wiki/File%3ASan_Francisco_%28CA%2C_USA%29%2C_Golden_Gate_Bridge_--_2022_--_3023_%28bw%29.jpg"
},
"pics/landmarks/leaning-tower-of-pisa.jpg": {
"file": "File:The Duomo and Tower of Pisa at sunrise.jpg",
"license": "CC BY-SA 4.0",
"author": "MHoser",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Duomo_and_Tower_of_Pisa_at_sunrise.jpg"
},
"pics/landmarks/mount-rushmore.jpg": {
"file": "File:Dean Franklin - 06.04.03 Mount Rushmore Monument (by-sa).jpg",
"license": "Public domain",
"author": "Dean Franklin",
"url": "https://commons.wikimedia.org/wiki/File%3ADean_Franklin_-_06.04.03_Mount_Rushmore_Monument_%28by-sa%29.jpg"
},
"pics/landmarks/christ-the-redeemer.jpg": {
"file": "File:Unique Moment with the Moon and Christ the Redeemer 3.jpg",
"license": "CC BY-SA 4.0",
"author": "Donatas Dabravolskas",
"url": "https://commons.wikimedia.org/wiki/File%3AUnique_Moment_with_the_Moon_and_Christ_the_Redeemer_3.jpg"
},
"pics/landmarks/tower-bridge.jpg": {
"file": "File:Tower Bridge London Feb 2006.jpg",
"license": "CC BY-SA 3.0",
"author": "Diliff",
"url": "https://commons.wikimedia.org/wiki/File%3ATower_Bridge_London_Feb_2006.jpg"
},
"pics/landmarks/machu-picchu.jpg": {
"file": "File:80 - Machu Picchu - Juin 2009 - edit.jpg",
"license": "CC BY-SA 3.0",
"author": "Martin St-Amant (S23678)",
"url": "https://commons.wikimedia.org/wiki/File%3A80_-_Machu_Picchu_-_Juin_2009_-_edit.jpg"
},
"pics/landmarks/niagara-falls.jpg": {
"file": "File:Maid of the Mist VII approaching the Horseshoe Falls, West view 20170418 1.jpg",
"license": "CC BY-SA 4.0",
"author": "DXR",
"url": "https://commons.wikimedia.org/wiki/File%3AMaid_of_the_Mist_VII_approaching_the_Horseshoe_Falls%2C_West_view_20170418_1.jpg"
},
"pics/landmarks/white-house.jpg": {
"file": "File:The White House June 2024.jpg",
"license": "CC BY-SA 4.0",
"author": "DJTechYT",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_White_House_June_2024.jpg"
},
"pics/landmarks/empire-state-building.jpg": {
"file": "File:View of Empire State Building from Rockefeller Center New York City dllu.jpg",
"license": "CC BY-SA 4.0",
"author": "Dllu",
"url": "https://commons.wikimedia.org/wiki/File%3AView_of_Empire_State_Building_from_Rockefeller_Center_New_York_City_dllu.jpg"
},
"pics/landmarks/arc-de-triomphe.jpg": {
"file": "File:Arc de Triomphe de l'Étoile at night vertical fix.jpg",
"license": "CC0",
"author": "Wilfredo Rodríguez (Wilfredor)",
"url": "https://commons.wikimedia.org/wiki/File%3AArc_de_Triomphe_de_l%27%C3%89toile_at_night_vertical_fix.jpg"
},
"pics/landmarks/brandenburg-gate.jpg": {
"file": "File:Brandenburg Gate Quadriga at Night.jpg",
"license": "CC BY-SA 2.5",
"author": "א (Aleph)\n\nCreator: Johann Gottfried Schadow",
"url": "https://commons.wikimedia.org/wiki/File%3ABrandenburg_Gate_Quadriga_at_Night.jpg"
},
"pics/landmarks/st-basil-s-cathedral.jpg": {
"file": "File:Sant Vasily cathedral in Moscow.JPG",
"license": "CC BY-SA 4.0",
"author": "Petar Milošević",
"url": "https://commons.wikimedia.org/wiki/File%3ASant_Vasily_cathedral_in_Moscow.JPG"
},
"pics/landmarks/parthenon.jpg": {
"file": "File:Attica 06-13 Athens 50 View from Philopappos - Acropolis Hill.jpg",
"license": "CC BY-SA 3.0",
"author": "A.Savin",
"url": "https://commons.wikimedia.org/wiki/File%3AAttica_06-13_Athens_50_View_from_Philopappos_-_Acropolis_Hill.jpg"
},
"pics/landmarks/petra.jpg": {
"file": "File:Al Khazneh Petra edit 2.jpg",
"license": "CC BY-SA 2.0",
"author": "Al_Khazneh_Petra.jpg: Graham Racher from London, UK\nderivative work: MrPanyGoff",
"url": "https://commons.wikimedia.org/wiki/File%3AAl_Khazneh_Petra_edit_2.jpg"
},
"pics/landmarks/angkor-wat.jpg": {
"file": "File:Angkor Wat with its reflection (cropped).jpg",
"license": "CC BY-SA 4.0",
"author": "Satdeep Gill",
"url": "https://commons.wikimedia.org/wiki/File%3AAngkor_Wat_with_its_reflection_%28cropped%29.jpg"
},
"pics/landmarks/burj-khalifa.jpg": {
"file": "File:Burj dubai 3.11.08.jpg",
"license": "CC BY-SA 3.0",
"author": "Aheilner",
"url": "https://commons.wikimedia.org/wiki/File%3ABurj_dubai_3.11.08.jpg"
},
"pics/landmarks/petronas-towers.jpg": {
"file": "File:Petronas Towers at Night - from the base upwards.jpg",
"license": "CC BY-SA 3.0",
"author": "Dcubillas",
"url": "https://commons.wikimedia.org/wiki/File%3APetronas_Towers_at_Night_-_from_the_base_upwards.jpg"
},
"pics/landmarks/chichen-itza.jpg": {
"file": "File:Chichen Itza 3.jpg",
"license": "CC BY-SA 4.0",
"author": "Daniel Schwen",
"url": "https://commons.wikimedia.org/wiki/File%3AChichen_Itza_3.jpg"
},
"pics/landmarks/neuschwanstein-castle.jpg": {
"file": "File:Neuschwanstein Castle 2024-02.jpg",
"license": "CC0",
"author": "Wilfredo Rodríguez (Wilfredor)",
"url": "https://commons.wikimedia.org/wiki/File%3ANeuschwanstein_Castle_2024-02.jpg"
},
"pics/landmarks/cn-tower.jpg": {
"file": "File:Toronto - ON - Toronto Harbourfront7.jpg",
"license": "CC BY-SA 3.0",
"author": "Wladyslaw",
"url": "https://commons.wikimedia.org/wiki/File%3AToronto_-_ON_-_Toronto_Harbourfront7.jpg"
},
"pics/landmarks/gateway-arch.jpg": {
"file": "File:St Louis night expblend.jpg",
"license": "CC BY-SA 4.0",
"author": "Daniel Schwen",
"url": "https://commons.wikimedia.org/wiki/File%3ASt_Louis_night_expblend.jpg"
},
"pics/landmarks/moai-of-easter-island.jpg": {
"file": "File:Ahu Tongariki cropped.jpg",
"license": "CC BY-SA 3.0",
"author": "Rivi",
"url": "https://commons.wikimedia.org/wiki/File%3AAhu_Tongariki_cropped.jpg"
},
"pics/landmarks/terracotta-army.jpg": {
"file": "File:51714-Terracota-Army.jpg",
"license": "CC BY 2.0",
"author": "xiquinhosilva",
"url": "https://commons.wikimedia.org/wiki/File%3A51714-Terracota-Army.jpg"
},
"pics/landmarks/hagia-sophia.jpg": {
"file": "File:Hagia Sophia Mars 2013.jpg",
"license": "CC BY-SA 3.0",
"author": "Arild Vågen",
"url": "https://commons.wikimedia.org/wiki/File%3AHagia_Sophia_Mars_2013.jpg"
},
"pics/landmarks/notre-dame-de-paris.jpg": {
"file": "File:Notre Dame Paris front facade lower.jpg",
"license": "CC BY-SA 3.0",
"author": "Benh LIEU SONG",
"url": "https://commons.wikimedia.org/wiki/File%3ANotre_Dame_Paris_front_facade_lower.jpg"
},
"pics/landmarks/forbidden-city.jpg": {
"file": "File:Beijing China Forbidden-City-03.jpg",
"license": "CC BY-SA 3.0",
"author": "CEphoto, Uwe Aranas",
"url": "https://commons.wikimedia.org/wiki/File%3ABeijing_China_Forbidden-City-03.jpg"
},
"pics/landmarks/potala-palace.jpg": {
"file": "File:Potala.jpg",
"license": "CC BY 2.5",
"author": "Ondřej Žváček",
"url": "https://commons.wikimedia.org/wiki/File%3APotala.jpg"
},
"pics/landmarks/abu-simbel.jpg": {
"file": "File:Templo de Nefertari, Abu Simbel, Egipto, 2022-04-02, DD 153.jpg",
"license": "CC BY-SA 4.0",
"author": "Diego Delso",
"url": "https://commons.wikimedia.org/wiki/File%3ATemplo_de_Nefertari%2C_Abu_Simbel%2C_Egipto%2C_2022-04-02%2C_DD_153.jpg"
},
"pics/landmarks/alhambra.jpg": {
"file": "File:Pavillon Cour des Lions Alhambra Granada Spain.jpg",
"license": "CC0",
"author": "Jebulon",
"url": "https://commons.wikimedia.org/wiki/File%3APavillon_Cour_des_Lions_Alhambra_Granada_Spain.jpg"
},
"pics/landmarks/mont-saint-michel.jpg": {
"file": "File:MSM sunset 02.JPG",
"license": "CC BY 2.5",
"author": "Benh LIEU SONG",
"url": "https://commons.wikimedia.org/wiki/File%3AMSM_sunset_02.JPG"
},
"pics/landmarks/borobudur.jpg": {
"file": "File:Borobudur-Temple-Park Indonesia Stupas-of-Borobudur-01.jpg",
"license": "CC BY-SA 3.0",
"author": "CEphoto, Uwe Aranas",
"url": "https://commons.wikimedia.org/wiki/File%3ABorobudur-Temple-Park_Indonesia_Stupas-of-Borobudur-01.jpg"
},
"pics/landmarks/atomium.jpg": {
"file": "File:The Atomium, Brussels - 54578545913.jpg",
"license": "CC0",
"author": "Pierre Blaché",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Atomium%2C_Brussels_-_54578545913.jpg"
},
"pics/landmarks/the-little-mermaid.jpg": {
"file": "File:Expo 2010 Denmark Pavilion- Little Mermaid Statue from Copenhagen Harbor 01.jpg",
"license": "CC0",
"author": "Gary Todd",
"url": "https://commons.wikimedia.org/wiki/File%3AExpo_2010_Denmark_Pavilion-_Little_Mermaid_Statue_from_Copenhagen_Harbor_01.jpg"
},
"pics/landmarks/manneken-pis.jpg": {
"file": "File:Bruxelles Manneken Pis.jpg",
"license": "CC BY-SA 3.0",
"author": "Myrabella",
"url": "https://commons.wikimedia.org/wiki/File%3ABruxelles_Manneken_Pis.jpg"
},
"pics/landmarks/charles-bridge.jpg": {
"file": "File:North view of Charles Bridge from Mánesův most, Prague 20160808 1.jpg",
"license": "CC BY-SA 4.0",
"author": "DXR",
"url": "https://commons.wikimedia.org/wiki/File%3ANorth_view_of_Charles_Bridge_from_M%C3%A1nes%C5%AFv_most%2C_Prague_20160808_1.jpg"
},
"pics/landmarks/ponte-vecchio.jpg": {
"file": "File:Ponte Vecchio at dusk 1.JPG",
"license": "CC BY-SA 3.0",
"author": "Martin Falbisoner",
"url": "https://commons.wikimedia.org/wiki/File%3APonte_Vecchio_at_dusk_1.JPG"
},
"pics/landmarks/rialto-bridge.jpg": {
"file": "File:Ponte di Rialto Venice 1.jpg",
"license": "CC BY-SA 4.0",
"author": "kallerna",
"url": "https://commons.wikimedia.org/wiki/File%3APonte_di_Rialto_Venice_1.jpg"
},
"pics/landmarks/hungarian-parliament.jpg": {
"file": "File:HUN-2015-Budapest-Hungarian Parliament (Budapest) 2015-02.jpg",
"license": "CC BY-SA 4.0",
"author": "Godot13",
"url": "https://commons.wikimedia.org/wiki/File%3AHUN-2015-Budapest-Hungarian_Parliament_%28Budapest%29_2015-02.jpg"
},
"pics/landmarks/kinkaku-ji.jpg": {
"file": "File:Kinkaku-ji in November 2016 -02.jpg",
"license": "CC BY-SA 4.0",
"author": "Martin Falbisoner",
"url": "https://commons.wikimedia.org/wiki/File%3AKinkaku-ji_in_November_2016_-02.jpg"
},
"pics/landmarks/himeji-castle.jpg": {
"file": "File:Château de Himeji02.jpg",
"license": "CC BY-SA 3.0",
"author": "Bernard Gagnon",
"url": "https://commons.wikimedia.org/wiki/File%3ACh%C3%A2teau_de_Himeji02.jpg"
},
"pics/landmarks/leshan-giant-buddha.jpg": {
"file": "File:Leshan Giant Buddha, 20161102.jpg",
"license": "CC BY 2.5",
"author": "王计",
"url": "https://commons.wikimedia.org/wiki/File%3ALeshan_Giant_Buddha%2C_20161102.jpg"
},
"pics/landmarks/shwedagon-pagoda.jpg": {
"file": "File:20160813 Shwedagon Pagoda 9949 DxO.jpg",
"license": "CC BY-SA 4.0",
"author": "Jakub Hałun",
"url": "https://commons.wikimedia.org/wiki/File%3A20160813_Shwedagon_Pagoda_9949_DxO.jpg"
},
"pics/landmarks/golden-temple.jpg": {
"file": "File:Hamandir Sahib (Golden Temple).jpg",
"license": "CC BY-SA 3.0",
"author": "This picture has been taken by Oleg Yunakov. Contact e-mail: yunakovgmail.com. Image can be used in accordance with the ",
"url": "https://commons.wikimedia.org/wiki/File%3AHamandir_Sahib_%28Golden_Temple%29.jpg"
},
"pics/landmarks/ha-long-bay.jpg": {
"file": "File:Halong Bay in Vietnam.jpg",
"license": "CC BY-SA 3.0",
"author": "Thomas Hirsch / User:Ravn",
"url": "https://commons.wikimedia.org/wiki/File%3AHalong_Bay_in_Vietnam.jpg"
},
"pics/animals/lion.jpg": {
"file": "File:Sleeping Lion Face Close-up.jpg",
"license": "CC BY-SA 4.0",
"author": "Rasheedhrasheed",
"url": "https://commons.wikimedia.org/wiki/File%3ASleeping_Lion_Face_Close-up.jpg"
},
"pics/animals/tiger.jpg": {
"file": "File:Close Up Tiger (3683740621).jpg",
"license": "CC BY 2.0",
"author": "Becker1999 from Grove City, OH",
"url": "https://commons.wikimedia.org/wiki/File%3AClose_Up_Tiger_%283683740621%29.jpg"
},
"pics/animals/zebra.jpg": {
"file": "File:011 Plains zebra eye close-up in Etosha National Park Photo by Giles Laurent.jpg",
"license": "CC BY-SA 4.0",
"author": "Giles Laurent",
"url": "https://commons.wikimedia.org/wiki/File%3A011_Plains_zebra_eye_close-up_in_Etosha_National_Park_Photo_by_Giles_Laurent.jpg"
},
"pics/animals/giraffe.jpg": {
"file": "File:Close-up on Giraffe 2017.jpg",
"license": "CC BY-SA 4.0",
"author": "Connor Cunningham",
"url": "https://commons.wikimedia.org/wiki/File%3AClose-up_on_Giraffe_2017.jpg"
},
"pics/animals/giant-panda.jpg": {
"file": "File:Panda Bear Face Rosenstein Palace Museum Stuttgart Photo Prof Dr Norman Ali Khalaf von Jaffa.jpg",
"license": "CC0",
"author": "JaffaFalcon",
"url": "https://commons.wikimedia.org/wiki/File%3APanda_Bear_Face_Rosenstein_Palace_Museum_Stuttgart_Photo_Prof_Dr_Norman_Ali_Khalaf_von_Jaffa.jpg"
},
"pics/animals/flamingo.jpg": {
"file": "File:003 Greater flamingo close-up in the Camargue Photo by Giles Laurent.jpg",
"license": "CC BY-SA 4.0",
"author": "Giles Laurent",
"url": "https://commons.wikimedia.org/wiki/File%3A003_Greater_flamingo_close-up_in_the_Camargue_Photo_by_Giles_Laurent.jpg"
},
"pics/animals/peacock.jpg": {
"file": "File:Peacock feather close-up.jpg",
"license": "CC BY-SA 4.0",
"author": "Mister rf",
"url": "https://commons.wikimedia.org/wiki/File%3APeacock_feather_close-up.jpg"
},
"pics/animals/cat.jpg": {
"file": "File:Cat close-up 2004 b.jpg",
"license": "CC BY-SA 3.0",
"author": "Cayambe",
"url": "https://commons.wikimedia.org/wiki/File%3ACat_close-up_2004_b.jpg"
},
"pics/animals/dog.jpg": {
"file": "File:Close-up portrait of dog nose.jpg",
"license": "CC BY-SA 4.0",
"author": "Pittigrilli",
"url": "https://commons.wikimedia.org/wiki/File%3AClose-up_portrait_of_dog_nose.jpg"
},
"pics/animals/horse.jpg": {
"file": "File:The Horse, a close-up.jpg",
"license": "CC BY-SA 4.0",
"author": "RahalGala",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Horse%2C_a_close-up.jpg"
},
"pics/animals/sheep.jpg": {
"file": "File:Sheep of Boxford Newbury.jpg",
"license": "CC BY-SA 4.0",
"author": "TudorTulok",
"url": "https://commons.wikimedia.org/wiki/File%3ASheep_of_Boxford_Newbury.jpg"
},
"pics/animals/butterfly.jpg": {
"file": "File:Close up photograph of wing of Papilio demoleus (Linnaeus, 1758) - Lime Swallowtail.jpg",
"license": "CC BY-SA 4.0",
"author": "ManaskaMukhopadhyay",
"url": "https://commons.wikimedia.org/wiki/File%3AClose_up_photograph_of_wing_of_Papilio_demoleus_%28Linnaeus%2C_1758%29_-_Lime_Swallowtail.jpg"
},
"pics/animals/bee.jpg": {
"file": "File:Close-up of a honey bee collecting nectar on a sunflower (48429800942).jpg",
"license": "CC BY 2.0",
"author": "Ivan Radic",
"url": "https://commons.wikimedia.org/wiki/File%3AClose-up_of_a_honey_bee_collecting_nectar_on_a_sunflower_%2848429800942%29.jpg"
},
"pics/animals/chameleon.jpg": {
"file": "File:Indian Chameleon Chamaeleo zeylanicus by Dr. Raju Kasambe DSCN7134 (20).jpg",
"license": "CC BY-SA 4.0",
"author": "Dr. Raju Kasambe",
"url": "https://commons.wikimedia.org/wiki/File%3AIndian_Chameleon_Chamaeleo_zeylanicus_by_Dr._Raju_Kasambe_DSCN7134_%2820%29.jpg"
},
"pics/animals/snake.jpg": {
"file": "File:Saw-scaled Viper Echis carinatus close-up by Dr. Raju Kasambe DSCN8698 (30).jpg",
"license": "CC BY-SA 4.0",
"author": "Dr. Raju Kasambe",
"url": "https://commons.wikimedia.org/wiki/File%3ASaw-scaled_Viper_Echis_carinatus_close-up_by_Dr._Raju_Kasambe_DSCN8698_%2830%29.jpg"
},
"pics/animals/starfish.jpg": {
"file": "File:A close-up of a starfish ⭐.jpg",
"license": "CC BY-SA 4.0",
"author": "Orwinpinto890",
"url": "https://commons.wikimedia.org/wiki/File%3AA_close-up_of_a_starfish_%E2%AD%90.jpg"
},
"pics/animals/sea-turtle.jpg": {
"file": "File:Eye of the Sea Turtle (14747855586).jpg",
"license": "Public domain",
"author": "Cape Hatteras National Seashore",
"url": "https://commons.wikimedia.org/wiki/File%3AEye_of_the_Sea_Turtle_%2814747855586%29.jpg"
},
"pics/animals/koala.jpg": {
"file": "File:Koala sitting in tree close up - DPLA - 20f85d0b31d08843bde548f901f34577.jpg",
"license": "CC BY-SA 4.0",
"author": "Garst, Warren, 1922-2016, photographer",
"url": "https://commons.wikimedia.org/wiki/File%3AKoala_sitting_in_tree_close_up_-_DPLA_-_20f85d0b31d08843bde548f901f34577.jpg"
},
"pics/animals/hippo.jpg": {
"file": "File:Hippopotamus in the Zambezi.jpg",
"license": "CC BY-SA 4.0",
"author": "Bernard Gagnon",
"url": "https://commons.wikimedia.org/wiki/File%3AHippopotamus_in_the_Zambezi.jpg"
},
"pics/animals/macaw.jpg": {
"file": "File:Blue and gold macaw close up - DPLA - 2f9cc7a730a29dc4f2734eb944e8c039.jpg",
"license": "CC BY-SA 4.0",
"author": "Garst, Warren, 1922-2016, photographer",
"url": "https://commons.wikimedia.org/wiki/File%3ABlue_and_gold_macaw_close_up_-_DPLA_-_2f9cc7a730a29dc4f2734eb944e8c039.jpg"
},
"pics/animals/bald-eagle.jpg": {
"file": "File:Bald eagle close up - DPLA - 75511098f405e2072f0c33ea0f7eda26.jpg",
"license": "CC BY-SA 4.0",
"author": "Garst, Warren, 1922-2016, photographer",
"url": "https://commons.wikimedia.org/wiki/File%3ABald_eagle_close_up_-_DPLA_-_75511098f405e2072f0c33ea0f7eda26.jpg"
},
"pics/animals/ladybug.jpg": {
"file": "File:Macro No 4 Ladybug (72842165).jpeg",
"license": "CC BY 3.0",
"author": "Pastacz",
"url": "https://commons.wikimedia.org/wiki/File%3AMacro_No_4_Ladybug_%2872842165%29.jpeg"
},
"pics/animals/dragonfly.jpg": {
"file": "File:Eye of the dragonfly (7346824986).jpg",
"license": "CC BY 2.0",
"author": "photochem_PA from State College, PA, USA",
"url": "https://commons.wikimedia.org/wiki/File%3AEye_of_the_dragonfly_%287346824986%29.jpg"
},
"pics/animals/porcupine.jpg": {
"file": "File:South African Cape Porcupine, Hystrix africaeaustralis; porcupine quills close up.JPG",
"license": "CC BY-SA 3.0",
"author": "Kati Fleming",
"url": "https://commons.wikimedia.org/wiki/File%3ASouth_African_Cape_Porcupine%2C_Hystrix_africaeaustralis%3B_porcupine_quills_close_up.JPG"
},
"pics/animals/axolotl.jpg": {
"file": "File:6 maja 06 r. ZOO 204.jpg",
"license": "CC BY-SA 3.0",
"author": "Monika Korzeniec",
"url": "https://commons.wikimedia.org/wiki/File%3A6_maja_06_r._ZOO_204.jpg"
},
"pics/animals/okapi.jpg": {
"file": "File:The Rare Okapi (10549264174).jpg",
"license": "CC BY 2.0",
"author": "Steve Wilson - over 6 million views Thanks !! from Chester, UK",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Rare_Okapi_%2810549264174%29.jpg"
},
"pics/animals/platypus.jpg": {
"file": "File:Duck-billed platypus (Ornithorhynchus anatinus) Scottsdale.jpg",
"license": "CC BY-SA 4.0",
"author": "Charles J. Sharp",
"url": "https://commons.wikimedia.org/wiki/File%3ADuck-billed_platypus_%28Ornithorhynchus_anatinus%29_Scottsdale.jpg"
},
"pics/animals/narwhal.jpg": {
"file": "File:Нарвал в российской Арктике.jpg",
"license": "CC BY-SA 4.0",
"author": "пресс-служба ПАО \"Газпром нефть\"",
"url": "https://commons.wikimedia.org/wiki/File%3A%D0%9D%D0%B0%D1%80%D0%B2%D0%B0%D0%BB_%D0%B2_%D1%80%D0%BE%D1%81%D1%81%D0%B8%D0%B9%D1%81%D0%BA%D0%BE%D0%B9_%D0%90%D1%80%D0%BA%D1%82%D0%B8%D0%BA%D0%B5.jpg"
},
"pics/animals/tarsier.jpg": {
"file": "File:Philippine Tarsier, Bohol - Flickr - . Ray in Manila.jpg",
"license": "CC BY 2.0",
"author": ". Ray in Manila",
"url": "https://commons.wikimedia.org/wiki/File%3APhilippine_Tarsier%2C_Bohol_-_Flickr_-_._Ray_in_Manila.jpg"
},
"pics/animals/aye-aye.jpg": {
"file": "File:Wild aye aye.jpg",
"license": "CC BY 2.0",
"author": "nomis-simon",
"url": "https://commons.wikimedia.org/wiki/File%3AWild_aye_aye.jpg"
},
"pics/animals/star-nosed-mole.jpg": {
"file": "File:Condylura.jpg",
"license": "Public domain",
"author": "US National Parks Service",
"url": "https://commons.wikimedia.org/wiki/File%3ACondylura.jpg"
},
"pics/animals/tapir.jpg": {
"file": "File:Lowland tapir face 2.jpg",
"license": "CC BY 2.0",
"author": "Alois Staudacher",
"url": "https://commons.wikimedia.org/wiki/File%3ALowland_tapir_face_2.jpg"
},
"pics/animals/komodo-dragon.jpg": {
"file": "File:Komodo dragon (Varanus komodoensis) 2.jpg",
"license": "CC BY-SA 4.0",
"author": "Charles J. Sharp",
"url": "https://commons.wikimedia.org/wiki/File%3AKomodo_dragon_%28Varanus_komodoensis%29_2.jpg"
},
"pics/animals/seahorse.jpg": {
"file": "File:Seahorse Skeleton Macro 8 - edit.jpg",
"license": "CC BY-SA 3.0",
"author": "“Jon Zander (Digon3)\"; Edit by jjron",
"url": "https://commons.wikimedia.org/wiki/File%3ASeahorse_Skeleton_Macro_8_-_edit.jpg"
},
"pics/animals/mantis-shrimp.jpg": {
"file": "File:Curious mantis shrimp from Gilli Banta reef.JPG",
"license": "CC BY-SA 3.0",
"author": "Alexander Vasenin",
"url": "https://commons.wikimedia.org/wiki/File%3ACurious_mantis_shrimp_from_Gilli_Banta_reef.JPG"
},
"pics/animals/cuttlefish.jpg": {
"file": "File:Georgia Aquarium - Cuttlefish Jan 2006.jpg",
"license": "CC BY 2.5",
"author": "Diliff",
"url": "https://commons.wikimedia.org/wiki/File%3AGeorgia_Aquarium_-_Cuttlefish_Jan_2006.jpg"
},
"pics/animals/shoebill.jpg": {
"file": "File:Uganda's Iconic Shoebill Stork in Mabamba Wetland.jpg",
"license": "CC BY-SA 4.0",
"author": "Sjoerdug",
"url": "https://commons.wikimedia.org/wiki/File%3AUganda%27s_Iconic_Shoebill_Stork_in_Mabamba_Wetland.jpg"
},
"pics/animals/capybara.jpg": {
"file": "File:Gfp-capybara.jpg",
"license": "Public Domain",
"author": "Yinan Chen",
"url": "https://commons.wikimedia.org/wiki/File%3AGfp-capybara.jpg"
},
"pics/animals/meerkat.jpg": {
"file": "File:Face of meerkat.jpg",
"license": "CC BY-SA 4.0",
"author": "Kongkham6211",
"url": "https://commons.wikimedia.org/wiki/File%3AFace_of_meerkat.jpg"
},
"pics/animals/red-panda.jpg": {
"file": "File:Red Panda Face.jpg",
"license": "CC BY-SA 2.0",
"author": "Ariel Ophelia",
"url": "https://commons.wikimedia.org/wiki/File%3ARed_Panda_Face.jpg"
},
"pics/objects/basketball.jpg": {
"file": "File:Bouncing ball strobe edit.jpg",
"license": "CC BY-SA 3.0",
"author": "MichaelMaggs Edit by Richard Bartz",
"url": "https://commons.wikimedia.org/wiki/File%3ABouncing_ball_strobe_edit.jpg"
},
"pics/objects/zipper.jpg": {
"file": "File:Black worn leather jacket detail 1.jpg",
"license": "CC0",
"author": "W.carter",
"url": "https://commons.wikimedia.org/wiki/File%3ABlack_worn_leather_jacket_detail_1.jpg"
},
"pics/objects/toothbrush.jpg": {
"file": "File:Toothbrush with horsehair bristles, London, England, 1870-19 Wellcome L0058098.jpg",
"license": "CC BY 4.0",
"author": "",
"url": "https://commons.wikimedia.org/wiki/File%3AToothbrush_with_horsehair_bristles%2C_London%2C_England%2C_1870-19_Wellcome_L0058098.jpg"
},
"pics/objects/keyboard.jpg": {
"file": "File:Backlit keyboard.jpg",
"license": "CC BY-SA 4.0",
"author": "Colin",
"url": "https://commons.wikimedia.org/wiki/File%3ABacklit_keyboard.jpg"
},
"pics/objects/scissors.jpg": {
"file": "File:Pair of scissors with black handle, 2015-06-07.jpg",
"license": "CC BY-SA 4.0",
"author": "Crisco 1492",
"url": "https://commons.wikimedia.org/wiki/File%3APair_of_scissors_with_black_handle%2C_2015-06-07.jpg"
},
"pics/objects/light-bulb.jpg": {
"file": "File:Gluehlampe 01 KMJ.jpg",
"license": "CC BY-SA 3.0",
"author": "KMJ",
"url": "https://commons.wikimedia.org/wiki/File%3AGluehlampe_01_KMJ.jpg"
},
"pics/objects/dice.jpg": {
"file": "File:Spielwürfel.jpg",
"license": "CC BY 4.0",
"author": "Schlurcher",
"url": "https://commons.wikimedia.org/wiki/File%3ASpielw%C3%BCrfel.jpg"
},
"pics/objects/pineapple.jpg": {
"file": "File:AnanasComosusOnPlant.jpg",
"license": "CC BY-SA 3.0",
"author": "Markus Leupold-Löwenthal",
"url": "https://commons.wikimedia.org/wiki/File%3AAnanasComosusOnPlant.jpg"
},
"pics/objects/sponge.jpg": {
"file": "File:Sponge Macro.jpg",
"license": "CC BY-SA 4.0",
"author": "Prosthetic Head",
"url": "https://commons.wikimedia.org/wiki/File%3ASponge_Macro.jpg"
},
"pics/objects/honeycomb.jpg": {
"file": "File:Honey comb.jpg",
"license": "CC BY-SA 3.0",
"author": "Merdal at Turkish Wikipedia",
"url": "https://commons.wikimedia.org/wiki/File%3AHoney_comb.jpg"
},
"pics/objects/kiwi-fruit.jpg": {
"file": "File:A half cut kiwifruit in West Bengal, India.jpg",
"license": "CC BY-SA 4.0",
"author": "Billjones94",
"url": "https://commons.wikimedia.org/wiki/File%3AA_half_cut_kiwifruit_in_West_Bengal%2C_India.jpg"
},
"pics/objects/pomegranate.jpg": {
"file": "File:Pomegranate arils.jpg",
"license": "CC BY-SA 4.0",
"author": "Ivar Leidus",
"url": "https://commons.wikimedia.org/wiki/File%3APomegranate_arils.jpg"
},
"pics/objects/cauliflower.jpg": {
"file": "File:Bloemkool.jpg",
"license": "CC BY-SA 3.0",
"author": "Rasbak",
"url": "https://commons.wikimedia.org/wiki/File%3ABloemkool.jpg"
},
"pics/objects/velcro.jpg": {
"file": "File:Velcro photomicrograph.jpg",
"license": "CC BY-SA 4.0",
"author": "Trazyanderson",
"url": "https://commons.wikimedia.org/wiki/File%3AVelcro_photomicrograph.jpg"
},
"pics/objects/matches.jpg": {
"file": "File:Streichholz.jpg",
"license": "CC BY-SA 2.5",
"author": "Sebastian Ritter (Rise0011)",
"url": "https://commons.wikimedia.org/wiki/File%3AStreichholz.jpg"
},
"pics/objects/safety-pin.jpg": {
"file": "File:2023 Agrafki.jpg",
"license": "CC BY-SA 4.0",
"author": "Jacek Halicki",
"url": "https://commons.wikimedia.org/wiki/File%3A2023_Agrafki.jpg"
},
"pics/objects/guitar.jpg": {
"file": "File:Close-up view of guitar strings showcasing details.jpg",
"license": "CC BY 2.0",
"author": "Shixart1985",
"url": "https://commons.wikimedia.org/wiki/File%3AClose-up_view_of_guitar_strings_showcasing_details.jpg"
},
"pics/objects/bicycle-chain.jpg": {
"file": "File:Racing bicycle chain (detail).jpg",
"license": "CC BY-SA 4.0",
"author": "Cjp24",
"url": "https://commons.wikimedia.org/wiki/File%3ARacing_bicycle_chain_%28detail%29.jpg"
},
"pics/objects/vinyl-record.jpg": {
"file": "File:Vinyl groove macro.jpg",
"license": "CC BY 2.0",
"author": "Shane Gavin",
"url": "https://commons.wikimedia.org/wiki/File%3AVinyl_groove_macro.jpg"
},
"pics/objects/padlock.jpg": {
"file": "File:Love padlocks on the Butchers' Bridge (Ljubljana).jpg",
"license": "CC BY-SA 4.0",
"author": "Petar Milošević",
"url": "https://commons.wikimedia.org/wiki/File%3ALove_padlocks_on_the_Butchers%27_Bridge_%28Ljubljana%29.jpg"
},
"pics/objects/feather.jpg": {
"file": "File:Feather of male Pavo cristatus (Indian peafowl).jpg",
"license": "CC BY-SA 3.0",
"author": "MichaelMaggs",
"url": "https://commons.wikimedia.org/wiki/File%3AFeather_of_male_Pavo_cristatus_%28Indian_peafowl%29.jpg"
},
"pics/objects/pine-cone.jpg": {
"file": "File:Pollen cone on a Ponderosa pine in Tuntorp, Brastad, Sweden.jpg",
"license": "CC BY-SA 4.0",
"author": "W.carter",
"url": "https://commons.wikimedia.org/wiki/File%3APollen_cone_on_a_Ponderosa_pine_in_Tuntorp%2C_Brastad%2C_Sweden.jpg"
},
"pics/objects/banana.jpg": {
"file": "File:Banane-A-05 cropped.jpg",
"license": "Public domain",
"author": "Priwo",
"url": "https://commons.wikimedia.org/wiki/File%3ABanane-A-05_cropped.jpg"
},
"pics/objects/egg-carton.jpg": {
"file": "File:Egg cartons with chicken eggs 03.jpg",
"license": "CC BY-SA 4.0",
"author": "Krzysztof Golik",
"url": "https://commons.wikimedia.org/wiki/File%3AEgg_cartons_with_chicken_eggs_03.jpg"
},
"pics/objects/cheese-grater.jpg": {
"file": "File:Zyliss cheese grater at Olive Garden.jpg",
"license": "CC BY 4.0",
"author": "Nielsoncaetanosalmeron",
"url": "https://commons.wikimedia.org/wiki/File%3AZyliss_cheese_grater_at_Olive_Garden.jpg"
},
"pics/objects/whisk.jpg": {
"file": "File:Balloon spiral ball whisks.jpg",
"license": "CC BY 2.5",
"author": "Marie-Lan Nguyen",
"url": "https://commons.wikimedia.org/wiki/File%3ABalloon_spiral_ball_whisks.jpg"
},
"pics/objects/colander.jpg": {
"file": "File:Mated colander pot two views RJP.jpg",
"license": "CC BY-SA 4.0",
"author": "Rickjpelleg",
"url": "https://commons.wikimedia.org/wiki/File%3AMated_colander_pot_two_views_RJP.jpg"
},
"pics/objects/fusilli-pasta.jpg": {
"file": "File:Fusilli lunghi bucati.jpg",
"license": "CC BY-SA 3.0",
"author": "Nnaluci",
"url": "https://commons.wikimedia.org/wiki/File%3AFusilli_lunghi_bucati.jpg"
},
"pics/objects/rice.jpg": {
"file": "File:Rice grains (IRRI).jpg",
"license": "CC BY 2.0",
"author": "IRRI Images",
"url": "https://commons.wikimedia.org/wiki/File%3ARice_grains_%28IRRI%29.jpg"
},
"pics/objects/sugar-cubes.jpg": {
"file": "File:Würfelzucker -- 2018 -- 3564.jpg",
"license": "CC BY-SA 4.0",
"author": "Dietmar Rabich",
"url": "https://commons.wikimedia.org/wiki/File%3AW%C3%BCrfelzucker_--_2018_--_3564.jpg"
},
"pics/objects/coffee-beans.jpg": {
"file": "File:Roasted coffee beans.jpg",
"license": "Public domain",
"author": "MarkSweep",
"url": "https://commons.wikimedia.org/wiki/File%3ARoasted_coffee_beans.jpg"
},
"pics/objects/towel.jpg": {
"file": "File:Towel blue decorativepattern closeup.jpg",
"license": "Public domain",
"author": "User Mike1024 on en.wikipedia",
"url": "https://commons.wikimedia.org/wiki/File%3ATowel_blue_decorativepattern_closeup.jpg"
},
"pics/objects/denim.jpg": {
"file": "File:Broken twill denim Wrangler 13MWZ jeans (2026-01-21).jpg",
"license": "CC BY-SA 4.0",
"author": "Olgierd Rudak",
"url": "https://commons.wikimedia.org/wiki/File%3ABroken_twill_denim_Wrangler_13MWZ_jeans_%282026-01-21%29.jpg"
},
"pics/objects/brick-wall.jpg": {
"file": "File:Brick wall close-up view.jpg",
"license": "CC BY-SA 3.0",
"author": "Pawel Wozniak",
"url": "https://commons.wikimedia.org/wiki/File%3ABrick_wall_close-up_view.jpg"
},
"pics/objects/sandpaper.jpg": {
"file": "File:Schleifpapier verschiedene Sorten.jpg",
"license": "CC BY-SA 3.0",
"author": "Simon Eugster – Simon / ?! 12:43, 14 May 2008 (UTC)",
"url": "https://commons.wikimedia.org/wiki/File%3ASchleifpapier_verschiedene_Sorten.jpg"
},
"pics/objects/marbles.jpg": {
"file": "File:Edinburgh Castle through Glass Marbles at the College of Art - geograph.org.uk - 973482.jpg",
"license": "CC BY-SA 2.0",
"author": "Sarah Charlesworth",
"url": "https://commons.wikimedia.org/wiki/File%3AEdinburgh_Castle_through_Glass_Marbles_at_the_College_of_Art_-_geograph.org.uk_-_973482.jpg"
},
"pics/objects/walnut.jpg": {
"file": "File:Walnuts - whole and open with halved kernel.jpg",
"license": "CC BY-SA 4.0",
"author": "Ivar Leidus",
"url": "https://commons.wikimedia.org/wiki/File%3AWalnuts_-_whole_and_open_with_halved_kernel.jpg"
},
"pics/faces/abraham-lincoln.jpg": {
"file": "File:Abraham Lincoln head on shoulders photo portrait.jpg",
"license": "Public domain",
"author": "Alexander Gardner",
"url": "https://commons.wikimedia.org/wiki/File%3AAbraham_Lincoln_head_on_shoulders_photo_portrait.jpg"
},
"pics/faces/george-washington.jpg": {
"file": "File:Gilbert Stuart Williamstown Portrait of George Washington.jpg",
"license": "Public domain",
"author": "Gilbert Stuart",
"url": "https://commons.wikimedia.org/wiki/File%3AGilbert_Stuart_Williamstown_Portrait_of_George_Washington.jpg"
},
"pics/faces/martin-luther-king-jr.jpg": {
"file": "File:Martin Luther King press conference 01269u edit.jpg",
"license": "Public domain",
"author": "Marion S. Trikosko",
"url": "https://commons.wikimedia.org/wiki/File%3AMartin_Luther_King_press_conference_01269u_edit.jpg"
},
"pics/faces/benjamin-franklin.jpg": {
"file": "File:Benjamin Franklin after Joseph Siffred Duplessis.jpg",
"license": "Public domain",
"author": "After Joseph-Siffred Duplessis",
"url": "https://commons.wikimedia.org/wiki/File%3ABenjamin_Franklin_after_Joseph_Siffred_Duplessis.jpg"
},
"pics/faces/napoleon-bonaparte.jpg": {
"file": "File:Jacques-Louis David - The Emperor Napoleon in His Study at the Tuileries - Google Art Project.jpg",
"license": "Public domain",
"author": "Jacques-Louis David",
"url": "https://commons.wikimedia.org/wiki/File%3AJacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg"
},
"pics/faces/mahatma-gandhi.jpg": {
"file": "File:Mahatma-Gandhi, studio, 1931.jpg",
"license": "Public domain",
"author": "Elliott &amp; Fry",
"url": "https://commons.wikimedia.org/wiki/File%3AMahatma-Gandhi%2C_studio%2C_1931.jpg"
},
"pics/faces/winston-churchill.jpg": {
"file": "File:Sir Winston Churchill - 19086236948.jpg",
"license": "Public domain",
"author": "",
"url": "https://commons.wikimedia.org/wiki/File%3ASir_Winston_Churchill_-_19086236948.jpg"
},
"pics/faces/john-f-kennedy.jpg": {
"file": "File:John F Kennedy Official Portrait.jpg",
"license": "Public domain",
"author": "Aaron Shikler",
"url": "https://commons.wikimedia.org/wiki/File%3AJohn_F_Kennedy_Official_Portrait.jpg"
},
"pics/faces/marilyn-monroe.jpg": {
"file": "File:Marilyn Monroe, Photoplay 1953.jpg",
"license": "Public domain",
"author": "Studio publicity still",
"url": "https://commons.wikimedia.org/wiki/File%3AMarilyn_Monroe%2C_Photoplay_1953.jpg"
},
"pics/faces/charlie-chaplin.jpg": {
"file": "File:Charlie Chaplin in unknown year.jpg",
"license": "Public domain",
"author": "Unknown authorUnknown author",
"url": "https://commons.wikimedia.org/wiki/File%3ACharlie_Chaplin_in_unknown_year.jpg"
},
"pics/faces/isaac-newton.jpg": {
"file": "File:Portrait of Sir Isaac Newton, 1689.jpg",
"license": "Public domain",
"author": "Godfrey Kneller",
"url": "https://commons.wikimedia.org/wiki/File%3APortrait_of_Sir_Isaac_Newton%2C_1689.jpg"
},
"pics/faces/william-shakespeare.jpg": {
"file": "File:Shakespeare.jpg",
"license": "Public domain",
"author": "Attributed to John Taylor",
"url": "https://commons.wikimedia.org/wiki/File%3AShakespeare.jpg"
},
"pics/faces/theodore-roosevelt.jpg": {
"file": "File:Theodore Roosevelt by the Pach Bros.jpg",
"license": "Public domain",
"author": "Adam Cuerden",
"url": "https://commons.wikimedia.org/wiki/File%3ATheodore_Roosevelt_by_the_Pach_Bros.jpg"
},
"pics/faces/marie-curie.jpg": {
"file": "File:Marie Curie c. 1920s.jpg",
"license": "Public domain",
"author": "Henri Manuel",
"url": "https://commons.wikimedia.org/wiki/File%3AMarie_Curie_c._1920s.jpg"
},
"pics/faces/frederick-douglass.jpg": {
"file": "File:Frederick Douglass (circa 1879).jpg",
"license": "Public domain",
"author": "George Kendall Warren",
"url": "https://commons.wikimedia.org/wiki/File%3AFrederick_Douglass_%28circa_1879%29.jpg"
},
"pics/faces/harriet-tubman.jpg": {
"file": "File:Harriet Tubman (circa 1885).jpg",
"license": "Public domain",
"author": "Horatio Seymour Squyer",
"url": "https://commons.wikimedia.org/wiki/File%3AHarriet_Tubman_%28circa_1885%29.jpg"
},
"pics/faces/charles-darwin.jpg": {
"file": "File:Charles Robert Darwin by John Collier.jpg",
"license": "Public domain",
"author": "John Collier",
"url": "https://commons.wikimedia.org/wiki/File%3ACharles_Robert_Darwin_by_John_Collier.jpg"
},
"pics/faces/thomas-edison.jpg": {
"file": "File:Thomas Edison2.jpg",
"license": "Public domain",
"author": "Louis Bachrach, Bachrach Studios, restored by Michel Vuijlsteke",
"url": "https://commons.wikimedia.org/wiki/File%3AThomas_Edison2.jpg"
},
"pics/faces/nikola-tesla.jpg": {
"file": "File:Nikola Tesla around 1890.jpg",
"license": "CC BY-SA 4.0",
"author": "The Nikola Tesla Museum",
"url": "https://commons.wikimedia.org/wiki/File%3ANikola_Tesla_around_1890.jpg"
},
"pics/faces/ludwig-van-beethoven.jpg": {
"file": "File:Joseph Karl Stieler's Beethoven mit dem Manuskript der Missa solemnis.jpg",
"license": "Public domain",
"author": "Joseph Karl Stieler",
"url": "https://commons.wikimedia.org/wiki/File%3AJoseph_Karl_Stieler%27s_Beethoven_mit_dem_Manuskript_der_Missa_solemnis.jpg"
},
"pics/faces/wolfgang-amadeus-mozart.jpg": {
"file": "File:Barbara Krafft - Porträt Wolfgang Amadeus Mozart (1819).jpg",
"license": "Public domain",
"author": "Barbara Krafft",
"url": "https://commons.wikimedia.org/wiki/File%3ABarbara_Krafft_-_Portr%C3%A4t_Wolfgang_Amadeus_Mozart_%281819%29.jpg"
},
"pics/faces/vincent-van-gogh.jpg": {
"file": "File:Vincent van Gogh - Self-Portrait - Google Art Project (454045).jpg",
"license": "Public domain",
"author": "Vincent van Gogh",
"url": "https://commons.wikimedia.org/wiki/File%3AVincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project_%28454045%29.jpg"
},
"pics/faces/frida-kahlo.jpg": {
"file": "File:Frida Kahlo, by Guillermo Kahlo.jpg",
"license": "Public domain",
"author": "Guillermo Kahlo",
"url": "https://commons.wikimedia.org/wiki/File%3AFrida_Kahlo%2C_by_Guillermo_Kahlo.jpg"
},
"pics/faces/queen-elizabeth-i.jpg": {
"file": "File:Queen Elizabeth I by George Gower.jpg",
"license": "Public domain",
"author": "Formerly attributed to George Gower",
"url": "https://commons.wikimedia.org/wiki/File%3AQueen_Elizabeth_I_by_George_Gower.jpg"
},
"pics/faces/henry-viii.jpg": {
"file": "File:After Hans Holbein the Younger - Portrait of Henry VIII - Google Art Project.jpg",
"license": "Public domain",
"author": "Workshop of Hans Holbein the Younger",
"url": "https://commons.wikimedia.org/wiki/File%3AAfter_Hans_Holbein_the_Younger_-_Portrait_of_Henry_VIII_-_Google_Art_Project.jpg"
},
"pics/faces/mark-twain.jpg": {
"file": "File:Mark Twain 1907.jpg",
"license": "Public domain",
"author": "Photographer: A.F. Bradley in his studio.",
"url": "https://commons.wikimedia.org/wiki/File%3AMark_Twain_1907.jpg"
},
"pics/faces/edgar-allan-poe.jpg": {
"file": "File:Edgar Allan Poe 2.jpg",
"license": "Public domain",
"author": "W.S. Hartshorn",
"url": "https://commons.wikimedia.org/wiki/File%3AEdgar_Allan_Poe_2.jpg"
},
"pics/faces/rosa-parks.jpg": {
"file": "File:Rosa Parks being fingerprinted by Deputy Sheriff D.H. Lackey after being arrested on February 22, 1956, during the Montgomery bus boycott.jpg",
"license": "Public domain",
"author": "Gene Herrick for the Associated Press; restored by Adam Cuerden",
"url": "https://commons.wikimedia.org/wiki/File%3ARosa_Parks_being_fingerprinted_by_Deputy_Sheriff_D.H._Lackey_after_being_arrested_on_February_22%2C_1956%2C_during_the_Montgomery_bus_boycott.jpg"
},
"pics/faces/florence-nightingale.jpg": {
"file": "File:Florence Nightingale. Coloured lithograph. Wellcome V0006579.jpg",
"license": "Public domain",
"author": "After Henrietta Rae",
"url": "https://commons.wikimedia.org/wiki/File%3AFlorence_Nightingale._Coloured_lithograph._Wellcome_V0006579.jpg"
},
"pics/faces/leonardo-da-vinci.jpg": {
"file": "File:Leonardo da Vinci - presumed self-portrait - WGA12798.jpg",
"license": "Public domain",
"author": "Leonardo da Vinci",
"url": "https://commons.wikimedia.org/wiki/File%3ALeonardo_da_Vinci_-_presumed_self-portrait_-_WGA12798.jpg"
},
"pics/faces/muhammad-ali.jpg": {
"file": "File:Muhammad Ali NYWTS.jpg",
"license": "Public domain",
"author": "Ira Rosenberg",
"url": "https://commons.wikimedia.org/wiki/File%3AMuhammad_Ali_NYWTS.jpg"
},
"pics/faces/ada-lovelace.jpg": {
"file": "File:Ada Lovelace portrait.jpg",
"license": "Public domain",
"author": "Alfred Edward Chalon",
"url": "https://commons.wikimedia.org/wiki/File%3AAda_Lovelace_portrait.jpg"
},
"pics/faces/sigmund-freud.jpg": {
"file": "File:Sigmund Freud LIFE.jpg",
"license": "Public domain",
"author": "Max Halberstadt",
"url": "https://commons.wikimedia.org/wiki/File%3ASigmund_Freud_LIFE.jpg"
},
"pics/faces/karl-marx.jpg": {
"file": "File:Karl Marx 001.jpg",
"license": "Public domain",
"author": "John Jabez Edwin Mayall",
"url": "https://commons.wikimedia.org/wiki/File%3AKarl_Marx_001.jpg"
},
"pics/faces/alexander-graham-bell.jpg": {
"file": "File:Alexander Graham Bell 1895 NPG 77 363.jpg",
"license": "CC0",
"author": "Unknown authorUnknown author",
"url": "https://commons.wikimedia.org/wiki/File%3AAlexander_Graham_Bell_1895_NPG_77_363.jpg"
},
"pics/faces/jane-austen.jpg": {
"file": "File:CassandraAusten-JaneAusten(c.1810) hires.jpg",
"license": "Public domain",
"author": "Cassandra Austen",
"url": "https://commons.wikimedia.org/wiki/File%3ACassandraAusten-JaneAusten%28c.1810%29_hires.jpg"
},
"pics/faces/galileo-galilei.jpg": {
"file": "File:Justus Sustermans - Portrait of Galileo Galilei (Uffizi).jpg",
"license": "Public domain",
"author": "Justus Sustermans",
"url": "https://commons.wikimedia.org/wiki/File%3AJustus_Sustermans_-_Portrait_of_Galileo_Galilei_%28Uffizi%29.jpg"
},
"pics/faces/johann-sebastian-bach.jpg": {
"file": "File:Johann Sebastian Bach.jpg",
"license": "Public domain",
"author": "Elias Gottlob Haussmann",
"url": "https://commons.wikimedia.org/wiki/File%3AJohann_Sebastian_Bach.jpg"
},
"pics/faces/catherine-the-great.jpg": {
"file": "File:Catherine II after Roslin, Rokotov (1780s, Kunsthistorisches Museum).jpg",
"license": "Public domain",
"author": "After Alexander Roslin",
"url": "https://commons.wikimedia.org/wiki/File%3ACatherine_II_after_Roslin%2C_Rokotov_%281780s%2C_Kunsthistorisches_Museum%29.jpg"
},
"pics/faces/marie-antoinette.jpg": {
"file": "File:Louise Elisabeth Vigée-Lebrun - Marie-Antoinette de Lorraine-Habsbourg, reine de France et ses enfants - Google Art Project.jpg",
"license": "Public domain",
"author": "Élisabeth Louise Vigée Le Brun",
"url": "https://commons.wikimedia.org/wiki/File%3ALouise_Elisabeth_Vig%C3%A9e-Lebrun_-_Marie-Antoinette_de_Lorraine-Habsbourg%2C_reine_de_France_et_ses_enfants_-_Google_Art_Project.jpg"
},
"pics/faces/ulysses-s-grant.jpg": {
"file": "File:Ulysses S. Grant 1870-1880.jpg",
"license": "Public domain",
"author": "Brady-Handy Photograph Collection, Library of Congress",
"url": "https://commons.wikimedia.org/wiki/File%3AUlysses_S._Grant_1870-1880.jpg"
},
"pics/faces/thomas-jefferson.jpg": {
"file": "File:Official Presidential portrait of Thomas Jefferson (by Rembrandt Peale, 1800).jpg",
"license": "Public domain",
"author": "Rembrandt Peale",
"url": "https://commons.wikimedia.org/wiki/File%3AOfficial_Presidential_portrait_of_Thomas_Jefferson_%28by_Rembrandt_Peale%2C_1800%29.jpg"
},
"pics/faces/wright-brothers.jpg": {
"file": "File:Orville Wilbur Wright.jpg",
"license": "Public domain",
"author": "unattributed",
"url": "https://commons.wikimedia.org/wiki/File%3AOrville_Wilbur_Wright.jpg"
},
"pics/faces/helen-keller.jpg": {
"file": "File:Helen Keller (circa 1904).jpg",
"license": "Public domain",
"author": "Unknown authorUnknown author",
"url": "https://commons.wikimedia.org/wiki/File%3AHelen_Keller_%28circa_1904%29.jpg"
},
"pics/faces/che-guevara.jpg": {
"file": "File:Che Guevara - Guerrillero Heroico by Alberto Korda.jpg",
"license": "Public domain",
"author": "Alberto Korda, restored by Adam Cuerden",
"url": "https://commons.wikimedia.org/wiki/File%3AChe_Guevara_-_Guerrillero_Heroico_by_Alberto_Korda.jpg"
},
"pics/decades/wright-flyer.jpg": {
"file": "File:First flight3.jpg",
"license": "Public domain",
"author": "John T. Daniels",
"url": "https://commons.wikimedia.org/wiki/File%3AFirst_flight3.jpg"
},
"pics/decades/moon-landing.jpg": {
"file": "File:Apollo 11 bootprint.jpg",
"license": "Public domain",
"author": "NASA / Buzz Aldrin",
"url": "https://commons.wikimedia.org/wiki/File%3AApollo_11_bootprint.jpg"
},
"pics/decades/dust-bowl.jpg": {
"file": "File:Dust storm approaching Stratford, Texas.jpg",
"license": "Public domain",
"author": "George Everett Marsh Jr.",
"url": "https://commons.wikimedia.org/wiki/File%3ADust_storm_approaching_Stratford%2C_Texas.jpg"
},
"pics/decades/woodstock.jpg": {
"file": "File:Woodstock redmond crowd (cropped).jpg",
"license": "CC BY-SA 3.0",
"author": "Derek Redmond and Paul Campbell",
"url": "https://commons.wikimedia.org/wiki/File%3AWoodstock_redmond_crowd_%28cropped%29.jpg"
},
"pics/decades/hindenburg.jpg": {
"file": "File:Hindenburg disaster, 1937.jpg",
"license": "Public domain",
"author": "Murray Becker / Associated Press",
"url": "https://commons.wikimedia.org/wiki/File%3AHindenburg_disaster%2C_1937.jpg"
},
"pics/decades/berlin-wall-falls.jpg": {
"file": "File:Juggling on the Berlin Wall 1a.jpg",
"license": "CC BY-SA 3.0",
"author": "Juggling_on_the_Berlin_Wall_1.jpg: Yann Forget\nderivative work: Durova (talk)",
"url": "https://commons.wikimedia.org/wiki/File%3AJuggling_on_the_Berlin_Wall_1a.jpg"
},
"pics/decades/vj-day.jpg": {
"file": "File:Kissing the War Goodbye.jpg",
"license": "Public domain",
"author": "Victor Jorgensen",
"url": "https://commons.wikimedia.org/wiki/File%3AKissing_the_War_Goodbye.jpg"
},
"pics/decades/golden-gate-construction.jpg": {
"file": "File:Fort Point, the Golden Gate bridge construction, and Crissy Field.jpg",
"license": "Public domain",
"author": "US National Park Service",
"url": "https://commons.wikimedia.org/wiki/File%3AFort_Point%2C_the_Golden_Gate_bridge_construction%2C_and_Crissy_Field.jpg"
},
"pics/decades/titanic.jpg": {
"file": "File:RMS Titanic 3.jpg",
"license": "Public domain",
"author": "Francis Godolphin Osbourne Stuart",
"url": "https://commons.wikimedia.org/wiki/File%3ARMS_Titanic_3.jpg"
},
"pics/decades/shuttle-launch.jpg": {
"file": "File:Space Shuttle Columbia launching.jpg",
"license": "Public domain",
"author": "NASA",
"url": "https://commons.wikimedia.org/wiki/File%3ASpace_Shuttle_Columbia_launching.jpg"
},
"pics/decades/skyscraper-lunch.jpg": {
"file": "File:Lunch atop a Skyscraper - Charles Clyde Ebbets.jpg",
"license": "Public domain",
"author": "Charles Clyde Ebbets",
"url": "https://commons.wikimedia.org/wiki/File%3ALunch_atop_a_Skyscraper_-_Charles_Clyde_Ebbets.jpg"
},
"pics/decades/beatles-arrive.jpg": {
"file": "File:The Beatles arrive at JFK Airport.jpg",
"license": "Public domain",
"author": "United Press International, photographer unknown",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Beatles_arrive_at_JFK_Airport.jpg"
},
"pics/decades/migrant-mother.jpg": {
"file": "File:Lange-MigrantMother02.jpg",
"license": "Public domain",
"author": "Dorothea Lange",
"url": "https://commons.wikimedia.org/wiki/File%3ALange-MigrantMother02.jpg"
},
"pics/decades/iwo-jima.jpg": {
"file": "File:Raising the Flag on Iwo Jima, larger.jpeg",
"license": "Public domain",
"author": "Joe Rosenthal",
"url": "https://commons.wikimedia.org/wiki/File%3ARaising_the_Flag_on_Iwo_Jima%2C_larger.jpeg"
},
"pics/decades/eiffel-construction.jpg": {
"file": "File:Louis-Emile Durandelle, The Eiffel Tower - State of the Construction, 1888.jpg",
"license": "Public domain",
"author": "Louis-Emile Durandelle",
"url": "https://commons.wikimedia.org/wiki/File%3ALouis-Emile_Durandelle%2C_The_Eiffel_Tower_-_State_of_the_Construction%2C_1888.jpg"
},
"pics/decades/penny-farthing.jpg": {
"file": "File:StateLibQld 2 270893 G. E. B. Timewell with a penny-farthing, 1885.jpg",
"license": "Public domain",
"author": "",
"url": "https://commons.wikimedia.org/wiki/File%3AStateLibQld_2_270893_G._E._B._Timewell_with_a_penny-farthing%2C_1885.jpg"
},
"pics/decades/suffrage-parade.jpg": {
"file": "File:Suffragettes - March to Wash. D.C. 1913. LCCN2001704312.jpg",
"license": "Public domain",
"author": "George Grantham Bain Collection",
"url": "https://commons.wikimedia.org/wiki/File%3ASuffragettes_-_March_to_Wash._D.C._1913._LCCN2001704312.jpg"
},
"pics/decades/march-on-washington.jpg": {
"file": "File:Civil Rights March on Washington, D.C. (Dr. Martin Luther King, Jr. and Mathew Ahmann in a crowd.) - NARA - 542015 - Restoration.jpg",
"license": "Public domain",
"author": "Rowland Scherman / Adam Cuerden",
"url": "https://commons.wikimedia.org/wiki/File%3ACivil_Rights_March_on_Washington%2C_D.C._%28Dr._Martin_Luther_King%2C_Jr._and_Mathew_Ahmann_in_a_crowd.%29_-_NARA_-_542015_-_Restoration.jpg"
},
"pics/decades/selma-march.jpg": {
"file": "File:Selma to Montgomery Marches.jpg",
"license": "Public domain",
"author": "Peter Pettus",
"url": "https://commons.wikimedia.org/wiki/File%3ASelma_to_Montgomery_Marches.jpg"
},
"pics/decades/riveter.jpg": {
"file": "File:R-1830 engine on C-47 at factory 1942.jpg",
"license": "Public domain",
"author": "Alfred T. Palmer",
"url": "https://commons.wikimedia.org/wiki/File%3AR-1830_engine_on_C-47_at_factory_1942.jpg"
},
"pics/decades/st-helens.jpg": {
"file": "File:MSH80 eruption mount st helens 05-18-80-dramatic-edit.jpg",
"license": "Public domain",
"author": "Austin Post",
"url": "https://commons.wikimedia.org/wiki/File%3AMSH80_eruption_mount_st_helens_05-18-80-dramatic-edit.jpg"
},
"pics/decades/brooklyn-bridge-construction.jpg": {
"file": "File:Brooklyn Bridge tower in construction, from Robert N. Dennis collection of stereoscopic views.jpg",
"license": "Public domain",
"author": "Unknown artistUnknown artist",
"url": "https://commons.wikimedia.org/wiki/File%3ABrooklyn_Bridge_tower_in_construction%2C_from_Robert_N._Dennis_collection_of_stereoscopic_views.jpg"
},
"pics/decades/civil-war.jpg": {
"file": "File:Sgt. Samuel Smith, African American soldier in Union uniform with wife and two daughters.jpg",
"license": "Public domain",
"author": "unattributed",
"url": "https://commons.wikimedia.org/wiki/File%3ASgt._Samuel_Smith%2C_African_American_soldier_in_Union_uniform_with_wife_and_two_daughters.jpg"
},
"pics/decades/rushmore-construction.jpg": {
"file": "File:Mount Rushmore unrestored.jpg",
"license": "Public domain",
"author": "Rise Studio, Rapid City, S. Dak. Copyright not renewed.",
"url": "https://commons.wikimedia.org/wiki/File%3AMount_Rushmore_unrestored.jpg"
},
"pics/decades/sf-earthquake.jpg": {
"file": "File:San Francisco City Hall 1906-04-20.jpg",
"license": "Public domain",
"author": "Walter Curran Mendenhall",
"url": "https://commons.wikimedia.org/wiki/File%3ASan_Francisco_City_Hall_1906-04-20.jpg"
},
"pics/decades/panama-canal.jpg": {
"file": "File:Italian Panama Canal construction workers (?), Juan Grande. Wellcome V0030235.jpg",
"license": "CC BY 4.0",
"author": "",
"url": "https://commons.wikimedia.org/wiki/File%3AItalian_Panama_Canal_construction_workers_%28%3F%29%2C_Juan_Grande._Wellcome_V0030235.jpg"
},
"pics/decades/hubble-deploy.jpg": {
"file": "File:Deployment of the Hubble Space Telescope (28248653761).jpg",
"license": "Public domain",
"author": "NASA Hubble Space Telescope",
"url": "https://commons.wikimedia.org/wiki/File%3ADeployment_of_the_Hubble_Space_Telescope_%2828248653761%29.jpg"
},
"pics/decades/ww1-trenches.jpg": {
"file": "File:Cheshire Regiment trench Somme 1916.jpg",
"license": "Public domain",
"author": "John Warwick Brooke",
"url": "https://commons.wikimedia.org/wiki/File%3ACheshire_Regiment_trench_Somme_1916.jpg"
},
"pics/decades/blitz.jpg": {
"file": "File:London Blitz 9 September 1940.jpg",
"license": "Public domain",
"author": "H. F. Davis",
"url": "https://commons.wikimedia.org/wiki/File%3ALondon_Blitz_9_September_1940.jpg"
},
"pics/decades/eniac.jpg": {
"file": "File:Classic shot of the ENIAC.jpg",
"license": "Public domain",
"author": "Unidentified U.S. Army photographer",
"url": "https://commons.wikimedia.org/wiki/File%3AClassic_shot_of_the_ENIAC.jpg"
},
"pics/decades/polaroid.jpg": {
"file": "File:First Lady Betty Ford Takes a Photograph using a Polaroid SX-70 Camera - NARA - 6829649.jpg",
"license": "Public domain",
"author": "Unknown authorUnknown author or not provided",
"url": "https://commons.wikimedia.org/wiki/File%3AFirst_Lady_Betty_Ford_Takes_a_Photograph_using_a_Polaroid_SX-70_Camera_-_NARA_-_6829649.jpg"
},
"pics/logos/apple.jpg": {
"file": "File:Apple logo black.svg",
"license": "Public domain",
"author": "Original:  Rob Janoff",
"url": "https://commons.wikimedia.org/wiki/File%3AApple_logo_black.svg"
},
"pics/logos/mcdonalds.jpg": {
"file": "File:McDonald's Golden Arches.svg",
"license": "Public domain",
"author": "McDonald's",
"url": "https://commons.wikimedia.org/wiki/File%3AMcDonald%27s_Golden_Arches.svg"
},
"pics/logos/mercedes.jpg": {
"file": "File:Mercedes-Benz Star 2022.svg",
"license": "Public domain",
"author": "Mercedes-Benz Group",
"url": "https://commons.wikimedia.org/wiki/File%3AMercedes-Benz_Star_2022.svg"
},
"pics/logos/olympics.jpg": {
"file": "File:Olympic rings without rims.svg",
"license": "Public domain",
"author": "Original author: Pierre de Coubertin (1863-1937)",
"url": "https://commons.wikimedia.org/wiki/File%3AOlympic_rings_without_rims.svg"
},
"pics/logos/target.jpg": {
"file": "File:Target 2004 bullseye.svg",
"license": "Public domain",
"author": "Wyatt123Fan",
"url": "https://commons.wikimedia.org/wiki/File%3ATarget_2004_bullseye.svg"
},
"pics/logos/chrome.jpg": {
"file": "File:Google Chrome icon (February 2022).svg",
"license": "Public domain",
"author": "Google",
"url": "https://commons.wikimedia.org/wiki/File%3AGoogle_Chrome_icon_%28February_2022%29.svg"
},
"pics/logos/recycling.jpg": {
"file": "File:Recycling symbol.svg",
"license": "Public domain",
"author": "Krdan",
"url": "https://commons.wikimedia.org/wiki/File%3ARecycling_symbol.svg"
},
"pics/logos/whatsapp.jpg": {
"file": "File:WhatsApp Logo green.svg",
"license": "Public domain",
"author": "WhatsApp",
"url": "https://commons.wikimedia.org/wiki/File%3AWhatsApp_Logo_green.svg"
},
"pics/logos/mitsubishi.jpg": {
"file": "File:Mitsubishi logo.svg",
"license": "Public domain",
"author": "Mitsubishi",
"url": "https://commons.wikimedia.org/wiki/File%3AMitsubishi_logo.svg"
},
"pics/logos/subaru.jpg": {
"file": "File:Subaru Logo Abstraktion.svg",
"license": "Public domain",
"author": "Unknown authorUnknown author",
"url": "https://commons.wikimedia.org/wiki/File%3ASubaru_Logo_Abstraktion.svg"
},
"pics/logos/honda.jpg": {
"file": "File:Logo Honda F1.svg",
"license": "Public domain",
"author": "Original: Honda Vector:  ReneeWrites",
"url": "https://commons.wikimedia.org/wiki/File%3ALogo_Honda_F1.svg"
},
"pics/logos/adidas.jpg": {
"file": "File:Adidas trefoil logo.svg",
"license": "Public domain",
"author": "Adidas",
"url": "https://commons.wikimedia.org/wiki/File%3AAdidas_trefoil_logo.svg"
},
"pics/logos/playstation.jpg": {
"file": "File:Playstation logo colour.svg",
"license": "Public domain",
"author": "Sony - Manabu Sakamoto",
"url": "https://commons.wikimedia.org/wiki/File%3APlaystation_logo_colour.svg"
},
"pics/logos/android.jpg": {
"file": "File:Android robot head.svg",
"license": "Public domain",
"author": "Android",
"url": "https://commons.wikimedia.org/wiki/File%3AAndroid_robot_head.svg"
},
"pics/logos/spotify.jpg": {
"file": "File:Spotify App Logo.svg",
"license": "Public domain",
"author": "Spotify",
"url": "https://commons.wikimedia.org/wiki/File%3ASpotify_App_Logo.svg"
},
"pics/logos/instagram.jpg": {
"file": "File:Instagram Glyph Gradient RGB logo.svg",
"license": "Public domain",
"author": "Meta Inc.",
"url": "https://commons.wikimedia.org/wiki/File%3AInstagram_Glyph_Gradient_RGB_logo.svg"
},
"pics/logos/bluetooth.jpg": {
"file": "File:Bluetooth figure mark (2016).svg",
"license": "Public domain",
"author": "Bluetooth SIG, Inc.",
"url": "https://commons.wikimedia.org/wiki/File%3ABluetooth_figure_mark_%282016%29.svg"
},
"pics/logos/pinterest.jpg": {
"file": "File:Pinterest Shiny Icon.svg",
"license": "Public domain",
"author": "Jessekoeckhoven",
"url": "https://commons.wikimedia.org/wiki/File%3APinterest_Shiny_Icon.svg"
},
"pics/logos/ubuntu.jpg": {
"file": "File:Logo-ubuntu cof-orange-hex.svg",
"license": "Public domain",
"author": "Canonical (http://design.ubuntu.com)",
"url": "https://commons.wikimedia.org/wiki/File%3ALogo-ubuntu_cof-orange-hex.svg"
},
"pics/stills/steamboat-willie.jpg": {
"file": "File:Steamboat Willie Whistleing.jpg",
"license": "Public domain",
"author": "Walt Disney / Ub Iwerks",
"url": "https://commons.wikimedia.org/wiki/File%3ASteamboat_Willie_Whistleing.jpg"
},
"pics/stills/metropolis.jpg": {
"file": "File:Horst von Harbou - Metropolis set photograph 05.jpg",
"license": "Public domain",
"author": "Horst von Harbou",
"url": "https://commons.wikimedia.org/wiki/File%3AHorst_von_Harbou_-_Metropolis_set_photograph_05.jpg"
},
"pics/stills/the-kid.jpg": {
"file": "File:Chaplin The Kid edit.jpg",
"license": "Public domain",
"author": "Unknown photographer",
"url": "https://commons.wikimedia.org/wiki/File%3AChaplin_The_Kid_edit.jpg"
},
"pics/stills/the-general.jpg": {
"file": "File:Buster Keaton on the cow-catcher in The General.jpg",
"license": "Public domain",
"author": "Buster Keaton Productions",
"url": "https://commons.wikimedia.org/wiki/File%3ABuster_Keaton_on_the_cow-catcher_in_The_General.jpg"
},
"pics/stills/charade.jpg": {
"file": "File:Audrey Hepburn and Cary Grant 1.jpg",
"license": "Public domain",
"author": "User BlueStar on en.wikipedia",
"url": "https://commons.wikimedia.org/wiki/File%3AAudrey_Hepburn_and_Cary_Grant_1.jpg"
},
"pics/stills/gold-rush.jpg": {
"file": "File:Chilkoot Pass—publicity still for upcoming film that would become The Gold Rush.jpg",
"license": "Public domain",
"author": "AnonymousUnknown author",
"url": "https://commons.wikimedia.org/wiki/File%3AChilkoot_Pass%E2%80%94publicity_still_for_upcoming_film_that_would_become_The_Gold_Rush.jpg"
},
"pics/stills/caligari.jpg": {
"file": "File:Publicity still for The Cabinet of Dr. Caligari (1920) 03.jpg",
"license": "Public domain",
"author": "Robert Wiene / Carl Mayer / Hans Janowitz",
"url": "https://commons.wikimedia.org/wiki/File%3APublicity_still_for_The_Cabinet_of_Dr._Caligari_%281920%29_03.jpg"
},
"pics/stills/hunchback-1923.jpg": {
"file": "File:The Hunchback of Notre Dame (1923) - 11.jpg",
"license": "Public domain",
"author": "Universal Pictures",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Hunchback_of_Notre_Dame_%281923%29_-_11.jpg"
},
"pics/stills/potemkin.jpg": {
"file": "File:Potemkinmarch.jpg",
"license": "Public domain",
"author": "",
"url": "https://commons.wikimedia.org/wiki/File%3APotemkinmarch.jpg"
},
"pics/stills/jazz-singer.jpg": {
"file": "File:May McAvoy and Al Jolson in The Jazz Singer.jpg",
"license": "Public domain",
"author": "Warner Brothers",
"url": "https://commons.wikimedia.org/wiki/File%3AMay_McAvoy_and_Al_Jolson_in_The_Jazz_Singer.jpg"
},
"pics/stills/wings-1927.jpg": {
"file": "File:Wings (1927) - gay kiss.jpg",
"license": "Public domain",
"author": "Paramount Pictures",
"url": "https://commons.wikimedia.org/wiki/File%3AWings_%281927%29_-_gay_kiss.jpg"
},
"pics/stills/all-quiet.jpg": {
"file": "File:Gleason, Russell (All Quiet on the Western Front) 01.jpg",
"license": "Public domain",
"author": "Employee(s) of Universal Pictures",
"url": "https://commons.wikimedia.org/wiki/File%3AGleason%2C_Russell_%28All_Quiet_on_the_Western_Front%29_01.jpg"
},
"pics/stills/plan-9.jpg": {
"file": "File:Plan 9 from Outer Space still 1.jpg",
"license": "Public domain",
"author": "unknown (Ed Wood Prod. / Valiant Pictures)",
"url": "https://commons.wikimedia.org/wiki/File%3APlan_9_from_Outer_Space_still_1.jpg"
},
"pics/stills/ben-hur-1925.jpg": {
"file": "File:The Chariot Race from Ben-Hur - The Movies Come From America.jpg",
"license": "Public domain",
"author": "Gilbert Seldes",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Chariot_Race_from_Ben-Hur_-_The_Movies_Come_From_America.jpg"
},
"pics/stills/animal-crackers.jpg": {
"file": "File:Marx Brothers (Animal Crackers) 05.jpg",
"license": "Public domain",
"author": "Employee(s) of Paramount-Publix",
"url": "https://commons.wikimedia.org/wiki/File%3AMarx_Brothers_%28Animal_Crackers%29_05.jpg"
},
"pics/stills/lost-world-1925.jpg": {
"file": "File:The Lost World (1925) 2.jpg",
"license": "Public domain",
"author": "film screenshot (First National Pictures)",
"url": "https://commons.wikimedia.org/wiki/File%3AThe_Lost_World_%281925%29_2.jpg"
},
"pics/stills/last-man-on-earth.jpg": {
"file": "File:Vincent Price (Last Man on Earth) 3.JPG",
"license": "Public domain",
"author": "Ubaldo Ragona",
"url": "https://commons.wikimedia.org/wiki/File%3AVincent_Price_%28Last_Man_on_Earth%29_3.JPG"
},
"pics/stills/detour.jpg": {
"file": "File:Ann Savage and Tom Neal in Detour.jpg",
"license": "Public domain",
"author": "Publicity still taken for the film.",
"url": "https://commons.wikimedia.org/wiki/File%3AAnn_Savage_and_Tom_Neal_in_Detour.jpg"
},
"pics/stills/doa-1950.jpg": {
"file": "File:Laurette Luez and Edmond O'Brien in DOA.jpg",
"license": "Public domain",
"author": "Film screenshot",
"url": "https://commons.wikimedia.org/wiki/File%3ALaurette_Luez_and_Edmond_O%27Brien_in_DOA.jpg"
},
"pics/stills/birth-of-a-nation.jpg": {
"file": "File:Publicity still for Birth of a Nation (1915) 03.jpg",
"license": "Public domain",
"author": "Employee(s) of Epoch Producing Corp",
"url": "https://commons.wikimedia.org/wiki/File%3APublicity_still_for_Birth_of_a_Nation_%281915%29_03.jpg"
},
"pics/stills/intolerance.jpg": {
"file": "File:Intolerance (1916) - 6.jpg",
"license": "Public domain",
"author": "Triangle Distributing Corporation",
"url": "https://commons.wikimedia.org/wiki/File%3AIntolerance_%281916%29_-_6.jpg"
},
"pics/stills/haxan.jpg": {
"file": "File:Häxan (1922 film) - Worshipping Satan.jpg",
"license": "CC0",
"author": "Svensk Filmindustri",
"url": "https://commons.wikimedia.org/wiki/File%3AH%C3%A4xan_%281922_film%29_-_Worshipping_Satan.jpg"
},
"pics/stills/movie-camera.jpg": {
"file": "File:Man with a Movie Camera by Dziga Vertov.jpg",
"license": "Public domain",
"author": "Dziga Vertov",
"url": "https://commons.wikimedia.org/wiki/File%3AMan_with_a_Movie_Camera_by_Dziga_Vertov.jpg"
}
};
