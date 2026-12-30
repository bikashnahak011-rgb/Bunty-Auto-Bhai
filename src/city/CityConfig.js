export const CITY_QUALITY = {
  low: {
    pedestrians: 16,
    animals: 6,
    traffic: 28,
    propRadius: 1,
    animationDistance: 32
  },

  medium: {
    pedestrians: 38,
    animals: 14,
    traffic: 42,
    propRadius: 1,
    animationDistance: 55
  },

  high: {
    pedestrians: 65,
    animals: 24,
    traffic: 58,
    propRadius: 2,
    animationDistance: 75
  }
};

export const NPC_TYPES = [
  {
    name: "office",
    shirt: "#e8ecea",
    pants: "#263854",
    speed: 1.25
  },
  {
    name: "student",
    shirt: "#398cc1",
    pants: "#253d59",
    speed: 1.6
  },
  {
    name: "police",
    shirt: "#bc9d68",
    pants: "#9d8258",
    speed: 1.1
  },
  {
    name: "vendor",
    shirt: "#e8bd67",
    pants: "#76563c",
    speed: 0.65
  },
  {
    name: "saree",
    shirt: "#b92958",
    pants: "#df794d",
    speed: 1.05
  },
  {
    name: "delivery",
    shirt: "#ef542e",
    pants: "#262a35",
    speed: 1.85
  },
  {
    name: "worker",
    shirt: "#e89023",
    pants: "#48596b",
    speed: 1.3
  },
  {
    name: "dabbawala",
    shirt: "#f6f1de",
    pants: "#e3e7dc",
    speed: 1.55
  },
  {
    name: "jogger",
    shirt: "#239c7b",
    pants: "#323d48",
    speed: 2.8
  },
  {
    name: "shopkeeper",
    shirt: "#9765b1",
    pants: "#544839",
    speed: 0.8
  }
];

export const SKIN_COLORS = [
  "#8e5135",
  "#a66040",
  "#b97650",
  "#c8875b",
  "#92573c",
  "#d59a70"
];

export const ANIMAL_TYPES = [
  {
    name: "cow",
    color: "#e4d2ae",
    scale: 1.15,
    speed: 0.5
  },
  {
    name: "calf",
    color: "#b5835b",
    scale: 0.72,
    speed: 0.85
  },
  {
    name: "goat",
    color: "#e5e0d2",
    scale: 0.73,
    speed: 0.95
  },
  {
    name: "dog",
    color: "#bd8250",
    scale: 0.65,
    speed: 1.5
  },
  {
    name: "cat",
    color: "#ce9359",
    scale: 0.43,
    speed: 1.2
  },
  {
    name: "chicken",
    color: "#f1e2bf",
    scale: 0.45,
    speed: 0.75
  }
];

export const MUMBAI_VEHICLES = [
  {
    name: "taxi",
    w: 1.75,
    l: 3.9,
    speed: 12
  },
  {
    name: "redbus",
    w: 2.5,
    l: 8.4,
    speed: 8
  },
  {
    name: "doublebus",
    w: 2.5,
    l: 8.8,
    speed: 7
  },
  {
    name: "van",
    w: 1.9,
    l: 4.7,
    speed: 10
  },
  {
    name: "truck",
    w: 2.4,
    l: 6.8,
    speed: 8
  },
  {
    name: "tanker",
    w: 2.35,
    l: 6.7,
    speed: 7
  },
  {
    name: "policecar",
    w: 1.85,
    l: 4.1,
    speed: 12
  },
  {
    name: "ambulance",
    w: 2,
    l: 4.9,
    speed: 13
  },
  {
    name: "motorbike",
    w: 0.75,
    l: 2,
    speed: 14
  },
  {
    name: "handcart",
    w: 1.4,
    l: 2.3,
    speed: 3.5
  }
];

export function cityRandom(seed) {
  const value = Math.sin(seed * 78.233 + 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

export function getCityQuality(quality) {
  return CITY_QUALITY[quality] || CITY_QUALITY.medium;
}
