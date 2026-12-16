// TriviaTime photo rounds (real photos). Load AFTER questions-picture.js.
// Item: [imagePath, correct, wrong1, wrong2, wrong3, altAnswers]. imagePath is relative to the site root; show it as <img>.
// Photos come from Wikimedia Commons (public domain / CC0 / CC BY / CC BY-SA). TT_PHOTO_CREDITS must stay reachable (e.g. a Credits screen) for the CC BY ones.
window.TT_PIC = window.TT_PIC || {}; window.TT_PIC_LEAD = window.TT_PIC_LEAD || {};
Object.assign(window.TT_PIC, {
 "Famous Landmarks": {
  "e": [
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
    "pics/landmarks/sydney-opera-house.jpg",
    "Sydney Opera House",
    "Guggenheim Bilbao",
    "Walt Disney Concert Hall",
    "Lotus Temple",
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
    "pics/landmarks/tower-bridge.jpg",
    "Tower Bridge",
    "London Bridge",
    "Golden Gate Bridge",
    "Charles Bridge",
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
    "pics/landmarks/petronas-towers.jpg",
    "Petronas Towers",
    "World Trade Center",
    "Marina Bay Sands",
    "Burj Khalifa",
    []
   ],
   [
    "pics/landmarks/hagia-sophia.jpg",
    "Hagia Sophia",
    "Blue Mosque",
    "St. Basil's Cathedral",
    "Dome of the Rock",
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
   ]
  ]
 }
});
Object.assign(window.TT_PIC_LEAD, {"Famous Landmarks": "Which famous landmark is this?"});
window.TT_PHOTO_CREDITS = {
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
"pics/landmarks/sydney-opera-house.jpg": {
"file": "File:Sydney Opera House - Dec 2008.jpg",
"license": "CC BY-SA 3.0",
"author": "Diliff",
"url": "https://commons.wikimedia.org/wiki/File%3ASydney_Opera_House_-_Dec_2008.jpg"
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
"pics/landmarks/tower-bridge.jpg": {
"file": "File:Tower Bridge London Feb 2006.jpg",
"license": "CC BY-SA 3.0",
"author": "Diliff",
"url": "https://commons.wikimedia.org/wiki/File%3ATower_Bridge_London_Feb_2006.jpg"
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
"pics/landmarks/petronas-towers.jpg": {
"file": "File:Petronas Towers at Night - from the base upwards.jpg",
"license": "CC BY-SA 3.0",
"author": "Dcubillas",
"url": "https://commons.wikimedia.org/wiki/File%3APetronas_Towers_at_Night_-_from_the_base_upwards.jpg"
},
"pics/landmarks/hagia-sophia.jpg": {
"file": "File:Hagia Sophia Mars 2013.jpg",
"license": "CC BY-SA 3.0",
"author": "Arild Vågen",
"url": "https://commons.wikimedia.org/wiki/File%3AHagia_Sophia_Mars_2013.jpg"
}
};
