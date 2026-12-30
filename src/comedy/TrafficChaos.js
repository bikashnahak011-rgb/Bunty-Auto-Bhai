import {
  passengerSpeak
} from "./PassengerSystem";

const TYPES = [
  {
    type: "cow",

    speed: 0,

    radius: 1.65,

    lifetime: 14,

    lines: [
      "Mata ji, thoda side please!",
      "Inka bhi permanent parking hai.",
      "Aaj road inki hai."
    ]
  },

  {
    type: "dog",

    speed: 3.6,

    radius: 0.75,

    lifetime: 9,

    lines: [
      "Arre Sheru! Side!",
      "Bhai, race nahi karni!"
    ]
  },

  {
    type: "chicken",

    speed: 2.7,

    radius: 0.55,

    lifetime: 10,

    lines: [
      "Chicken ko bhi office jaana hai!",
      "Road cross karne ka reason mil gaya."
    ]
  },

  {
    type: "buffalo",

    speed: 0.85,

    radius: 1.85,

    lifetime: 26,

    lines: [
      "Heavy vehicle ahead!",
      "Isko overtake karna mushkil hai."
    ]
  }
];

function randomItem(array) {
  return array[
    Math.floor(Math.random() * array.length)
  ];
}

export function resetChaos(g) {
  g.chaos = {
    events: [],

    nextSpawn: 6,

    nextId: 0,

    cowsEncountered: 0,

    animalsAvoided: 0
  };
}

function spawnEncounter(g) {
  const state = g.chaos;

  if (state.events.length >= 3) return false;

  const type = randomItem(TYPES);

  const fx = Math.sin(g.a);
  const fz = -Math.cos(g.a);

  const horizontal =
    Math.abs(fx) > Math.abs(fz);

  const direction = horizontal
    ? Math.sign(fx)
    : Math.sign(fz);

  const distance =
    35 + Math.random() * 18;

  const crossing = type.speed > 0;

  const side = Math.random() < 0.5
    ? -1
    : 1;

  const along = horizontal
    ? g.x + direction * distance
    : g.z + direction * distance;

  const playerCross = horizontal
    ? g.z
    : g.x;

  const roadCenter =
    Math.round(playerCross / 72) * 72;

  if (Math.abs(playerCross - roadCenter) > 8) {
    return false;
  }

  const cross = crossing
    ? roadCenter + side * 8.8
    : roadCenter + (
        playerCross >= roadCenter ? 3.3 : -3.3
      );

  const x = horizontal ? along : cross;
  const z = horizontal ? cross : along;

  if (
    g.target &&
    Math.hypot(
      x - g.target.x,
      z - g.target.z
    ) < 12
  ) {
    return false;
  }

  if (
    state.events.some(event =>
      Math.hypot(
        event.x - x,
        event.z - z
      ) < 15
    )
  ) {
    return false;
  }

  if (
    g.traffic.some(vehicle =>
      Math.hypot(
        vehicle.x - x,
        vehicle.z - z
      ) < 7
    )
  ) {
    return false;
  }

  state.events.push({
    ...type,

    id: state.nextId++,

    x,
    z,

    roadCenter,

    horizontal,

    moveDirection: -side,

    horns: 0,

    age: 0,

    announced: false,

    leaving: false
  });

  if (type.type === "cow") {
    state.cowsEncountered++;
  }

  return true;
}

export function updateChaos(g, dt) {
  if (!g.chaos) return;

  const state = g.chaos;

  state.nextSpawn -= dt;

  if (
    state.nextSpawn <= 0 &&
    Math.abs(g.speed) > 3
  ) {
    const spawned = spawnEncounter(g);

    state.nextSpawn = spawned
      ? 12 + Math.random() * 15
      : 2;
  }

  for (const event of state.events) {
    event.age += dt;

    const distance = Math.hypot(
      event.x - g.x,
      event.z - g.z
    );

    if (
      !event.announced &&
      distance < 19 &&
      !g.comedyMessage
    ) {
      event.announced = true;

      passengerSpeak(
        g,
        "🛺 Bunty",
        randomItem(event.lines),
        3
      );
    }

    if (
      event.type === "cow" &&
      event.age > event.lifetime
    ) {
      event.leaving = true;

      event.speed = 1.7;

      const cross = event.horizontal
        ? event.z
        : event.x;

      event.moveDirection =
        cross >= event.roadCenter
          ? 1
          : -1;
    }

    if (event.speed > 0) {
      const movement =
        event.moveDirection *
        event.speed *
        dt;

      if (event.horizontal) {
        event.z += movement;
      } else {
        event.x += movement;
      }
    }
  }

  state.events = state.events.filter(event => {
    const cross = event.horizontal
      ? event.z
      : event.x;

    const completed =
      Math.abs(
        cross - event.roadCenter
      ) > 10.5;

    const farAway = Math.hypot(
      event.x - g.x,
      event.z - g.z
    ) > 100;

    if (completed) {
      state.animalsAvoided++;
    }

    return (
      !completed &&
      !farAway &&
      event.age < event.lifetime + 12
    );
  });
}

export function chaosHonk(g) {
  if (!g.chaos) return;

  for (const event of g.chaos.events) {
    const distance = Math.hypot(
      event.x - g.x,
      event.z - g.z
    );

    if (distance > 17) continue;

    event.horns++;

    if (event.type === "cow") {
      const lines = [
        "Mata ji, please!",
        "Horn ka koi effect nahi hai.",
        "Inse appointment lena padega."
      ];

      passengerSpeak(
        g,
        "🛺 Bunty",

        lines[
          Math.min(
            event.horns - 1,
            lines.length - 1
          )
        ],

        2.5
      );
    }

    if (event.type === "dog") {
      event.speed = 5.4;

      passengerSpeak(
        g,
        "🐕 Sheru",
        "BHOW! BHOW!",
        2
      );
    }

    if (event.type === "chicken") {
      event.speed = 4.6;
    }

    break;
  }
}

export function animalSpeedLimit(
  g,
  forward
) {
  if (
    !g.chaos ||
    forward <= 0
  ) {
    return forward;
  }

  const fx = Math.sin(g.a);
  const fz = -Math.cos(g.a);

  const rx = Math.cos(g.a);
  const rz = Math.sin(g.a);

  let limit = forward;

  for (const event of g.chaos.events) {
    const dx = event.x - g.x;
    const dz = event.z - g.z;

    const ahead = dx * fx + dz * fz;

    const lateral = Math.abs(
      dx * rx + dz * rz
    );

    if (
      ahead > 0 &&
      ahead < 30 &&
      lateral < event.radius + 1.05
    ) {
      const gap = Math.max(
        0,
        ahead - event.radius - 2
      );

      const safeSpeed = Math.sqrt(
        2 * 12 * gap
      );

      limit = Math.min(
        limit,
        safeSpeed
      );
    }
  }

  return limit;
}
