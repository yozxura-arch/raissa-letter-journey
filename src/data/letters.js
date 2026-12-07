/**
 * Story data, area definitions, and romantic poetry for Raissa Felia's journey.
 */
window.RaissaGame = window.RaissaGame || {};

window.RaissaGame.WORLD_CONFIG = {
  width: 7200,
  height: 540,
  groundY: 432,
  startX: 160,
  moveSpeed: 155,
  interactDistance: 96
};

window.RaissaGame.AREAS = [
  {
    id: 1,
    title: "The Beginning of Something Beautiful",
    subtitle: "Chapter I",
    startX: 0,
    endX: 1440,
    skyTop: 0x9fd5ff,
    skyBottom: 0xffd7e8,
    groundTop: 0x9bd48a,
    groundSoil: 0xc2937b,
    ambiance: "meadow"
  },
  {
    id: 2,
    title: "The Beauty of You",
    subtitle: "Chapter II",
    startX: 1440,
    endX: 2880,
    skyTop: 0xffb7d2,
    skyBottom: 0xfff0e6,
    groundTop: 0xa3d494,
    groundSoil: 0xc5927c,
    ambiance: "blossom"
  },
  {
    id: 3,
    title: "Your Gentle Heart",
    subtitle: "Chapter III",
    startX: 2880,
    endX: 4320,
    skyTop: 0xc8b8f0,
    skyBottom: 0xffd3e2,
    groundTop: 0x89be96,
    groundSoil: 0xa5847e,
    ambiance: "lake"
  },
  {
    id: 4,
    title: "The Love You Give",
    subtitle: "Chapter IV",
    startX: 4320,
    endX: 5760,
    skyTop: 0x3b3366,
    skyBottom: 0x9b7bb8,
    groundTop: 0x5c7c77,
    groundSoil: 0x584c66,
    ambiance: "night"
  },
  {
    id: 5,
    title: "Forever Begins With You",
    subtitle: "Chapter V",
    startX: 5760,
    endX: 7200,
    skyTop: 0x624d8c,
    skyBottom: 0xffa7be,
    groundTop: 0x8cb88a,
    groundSoil: 0x8c6d75,
    ambiance: "sunset"
  }
];

window.RaissaGame.LETTERS = [
  {
    id: "letter-1",
    index: 1,
    areaId: 1,
    x: 960,
    yOffset: -64,
    isFinal: false,
    title: "Letter I — My Little Princess",
    areaLabel: "The Beginning of Something Beautiful",
    poem: [
      "Before I knew what love could be,",
      "Life was quiet, drifting free.",
      "Then my cute little princess came my way,",
      "With playful giggles that brightened my day."
    ].join("\n")
  },
  {
    id: "letter-2",
    index: 2,
    areaId: 2,
    x: 2320,
    yOffset: -64,
    isFinal: false,
    title: "Letter II — The Prettiest Princess",
    areaLabel: "The Beauty of You",
    poem: [
      "If beauty had a name, it would be yours,",
      "My pretty princess, whom my heart adores.",
      "Your cute little smile, so bright and so sweet,",
      "Makes every moment with you feel complete."
    ].join("\n")
  },
  {
    id: "letter-3",
    index: 3,
    areaId: 3,
    x: 3740,
    yOffset: -64,
    isFinal: false,
    title: "Letter III — Your Sweet Loving Heart",
    areaLabel: "Your Gentle Heart",
    poem: [
      "I love your sweet heart, so gentle and true,",
      "The way you love me in all that you do.",
      "A little bit playful, endlessly kind,",
      "The dearest princess I ever could find."
    ].join("\n")
  },
  {
    id: "letter-4",
    index: 4,
    areaId: 4,
    x: 5140,
    yOffset: -64,
    isFinal: false,
    title: "Letter IV — My Cute Princess",
    areaLabel: "The Love You Give",
    poem: [
      "Even when you act all silly and cute,",
      "My love for you, princess, could never stay mute.",
      "You hold me so close and make my world bright,",
      "My favorite place in the quiet of night."
    ].join("\n")
  },
  {
    id: "letter-5",
    index: 5,
    areaId: 5,
    x: 6180,
    yOffset: -64,
    isFinal: false,
    title: "Letter V — Always My Princess",
    areaLabel: "Forever Begins With You",
    poem: [
      "If I could choose a thousand times,",
      "Across a thousand different skies,",
      "I'd find my princess in each life anew,",
      "And fall in love each time with you."
    ].join("\n")
  },
  {
    id: "letter-final",
    index: 6,
    areaId: 5,
    x: 6920,
    yOffset: -72,
    isFinal: true,
    title: "A Letter For Raissa",
    areaLabel: "December 13 ♡",
    poem: [
      "To My Dearest Raissa Felia,",
      "",
      "If I could gather every star above,",
      "I'd give them all to you, my love.",
      "If I could paint the endless sky,",
      "I'd fill it with the light in your eyes.",
      "",
      "Thank you for your patience,",
      "For every smile and every embrace.",
      "For loving me in your gentle way,",
      "And making life more beautiful every day.",
      "",
      "You may never see yourself the way I do,",
      "But every little thing about you",
      "Is something my heart holds precious and true.",
      "",
      "Your beauty is more than words can say,",
      "Your kindness brightens even the darkest day.",
      "And if forever is a place we can go,",
      "Then you're the only one I'd want to know.",
      "",
      "Happy Birthday, my beautiful girl.",
      "",
      "May December 13 always remind you",
      "How precious you are to me.",
      "",
      "No matter where life takes us,",
      "I hope I get to keep choosing you,",
      "Again and again.",
      "",
      "With all my love,",
      "Yours, Always. ♡"
    ].join("\n")
  }
];
