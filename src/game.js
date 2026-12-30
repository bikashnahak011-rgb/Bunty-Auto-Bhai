import RAPIER from "@dimforge/rapier3d-compat";
import { audio } from "./audio";
import {
  MUMBAI_VEHICLES,
  getCityQuality
} from "./city/CityConfig";

import {
  resetChaos,
  updateChaos,
  chaosHonk,
  animalSpeedLimit
} from "./comedy/TrafficChaos";

import {
  startPassenger,
  updatePassenger,
  passengerReaction,
  passengerMoodMultiplier
} from "./comedy/PassengerSystem";
import { voiceManager } from "./voice/VoiceManager";

export const BLOCK = 72;
export const ROAD = 10;
export const STEP = 1 / 60;

export const clamp = (v, min, max) =>
  Math.max(min, Math.min(max, v));

export const distance = (a, b) =>
  Math.hypot(a.x - b.x, a.z - b.z);

export function randomSeed(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const missions = [
  {
    title: "Village Delivery",
    district: "GULMOHAR VILLAGE",
    passenger: "Chintu • College student",
    cargo: "Grandma's mysterious steel dabba",
    pickup: [-3, 0],
    safe: [[-3, -72]],
    risk: [[36, -36]],
    finish: [72, -75],
    limit: 85,
    reward: 350,
    weather: "sun",
    intro: "Bhaiya, don't open the dabba. Even I signed an NDA.",
    crash: "That was my lunch, not a crash-test dummy!",
    success: "Plot twist: it was just aloo paratha."
  },
  {
    title: "Market Madness",
    district: "CHANDNI BAZAAR",
    passenger: "Mr. Mehta • Businessman",
    cargo: "Thirty-six extremely urgent samosas",
    pickup: [-3, -72],
    safe: [[-3, -144], [72, -147]],
    risk: [[36, -108]],
    finish: [144, -147],
    limit: 73,
    reward: 600,
    weather: "sun",
    intro: "My meeting starts in ten minutes. So does the chutney leak.",
    crash: "That samosa had shareholders!",
    success: "Excellent. The board has approved your chutney handling."
  },
  {
    title: "Rainy Night Rush",
    district: "MONSOON ROAD",
    passenger: "Inspector Desai • Police officer",
    cargo: "Fragile evidence: six glass trophies",
    pickup: [-3, 0],
    safe: [[-3, -72], [72, -75], [72, -147]],
    risk: [[36, -36], [108, -108]],
    finish: [144, -147],
    limit: 82,
    reward: 850,
    weather: "rain",
    intro: "Drive carefully. I am technically off duty. Technically.",
    crash: "I have a notebook, Bunty. And a very good memory.",
    success: "No fine today. That is my five-star review."
  },
  {
    title: "Highway Challenge",
    district: "RING ROAD EXPRESS",
    passenger: "Alex • Confused tourist",
    cargo: "A suitcase and an impossible itinerary",
    pickup: [-3, -72],
    safe: [[-3, -144], [72, -147], [216, -147]],
    risk: [[36, -108], [144, -147]],
    finish: [288, -147],
    limit: 55,
    reward: 1150,
    weather: "sunset",
    intro: "Is the airport always moving farther away?",
    crash: "Was that included in the sightseeing package?",
    success: "I saw the whole city. Mostly sideways."
  },
  {
    title: "The Last Delivery",
    district: "PURANA CINEMA",
    passenger: "The customer • Unknown number",
    cargo: "One sealed red envelope",
    pickup: [-3, -72],
    safe: [[-3, -144], [72, -147], [144, -147], [144, -219]],
    risk: [[36, -108], [108, -180]],
    finish: [216, -219],
    limit: 75,
    reward: 2000,
    weather: "rain",
    intro: "No questions. Just bring the envelope before the lights go out.",
    crash: "Careful. There is a whole future inside that envelope.",
    success:
      "Inside is a photograph of your first ride, signed by every passenger. " +
      "The cinema lights up: BUNTY — OUR CITY'S FAVOURITE DRIVER."
  }
];

const defaultSave = () => ({
  money: 0,
  unlocked: 0,

  best: {},

  engine: 0,
  grip: 0,
  armour: 0,

  coins: [],

  quality: "medium",

  sound: true,

  voiceEnabled: true,
  voiceCaptions: true,
  voiceVolume: 1,

  camera: 8,

  motionBlur: true,

  blurStrength: 0.65
});


function readSave() {
  try {
    return {
      ...defaultSave(),
      ...JSON.parse(localStorage.getItem("auto-bhai-v1") || "{}")
    };
  } catch {
    return defaultSave();
  }
}

export const g = {
  screen: "menu",
  save: readSave(),
  ready: false,
  keys: {},
  world: null,
  body: null,
  physicsBlocks: new Map(),
  traffic: [],
  passengerComedy: null,
  comedyMessage: null,
  chaos: null,
  mission: 0,
  x: -3,
  z: 28,
  a: 0,
  speed: 0,
  steer: 0,
  wheel: 0,
  roll: 0,
  bounce: 0,
  cargo: 100,
  health: 100,
  mood: 100,
  nitro: 100,
  elapsed: 0,
  time: 0,
  clock: 0,
  hit: 0,
  horn: 0,
  message: "",
  messageTime: 0,
  target: null,
  route: [],
  routeIndex: 0,
  stage: "pickup",
  risky: false,
  stars: 0,
  earned: 0,
  crashes: 0,
  boost: false,
  weather: "sun",
  failure: "",
  bonus: 0,
  routeLabel: "",
  suspension: [0, 0, 0],
  cargoSwing: 0,
  cargoVelocity: 0
};

export function saveGame() {
  try {
    localStorage.setItem("auto-bhai-v1", JSON.stringify(g.save));
  } catch {
    // Private browsing may restrict storage.
  }
}

export function say(text, duration = 4) {
  g.message = text;
  g.messageTime = duration;

  voiceManager.configure({
    enabled: g.save.voiceEnabled && g.save.sound,
    volume: g.save.voiceVolume
  });
  voiceManager.play(text, "bunty");
}

export function newGame() {
  const {
    quality,
    sound,
    voiceEnabled,
    voiceCaptions,
    voiceVolume,
    camera,
    motionBlur,
    blurStrength
  } = g.save;

  g.save = {
    ...defaultSave(),

    quality,
    sound,
    voiceEnabled,
    voiceCaptions,
    voiceVolume,
    camera,
    motionBlur,
    blurStrength
  };

  saveGame();

  startMission(0);
}


export function upgrade(type) {
  const level = g.save[type];
  const cost = (level + 1) * 300;

  if (level >= 3 || g.save.money < cost) return;

  g.save.money -= cost;
  g.save[type]++;
  saveGame();
}

export function buildings(i, j) {
  const n = i * 131 + j * 179;

  return [
    {
      x: i * BLOCK + 22,
      z: j * BLOCK + 22,
      w: 19,
      d: 19,
      h: 5 + Math.floor(randomSeed(n) * 5) * 3,
      seed: n
    },
    {
      x: i * BLOCK + 50,
      z: j * BLOCK + 50,
      w: 19,
      d: 19,
      h: 7 + Math.floor(randomSeed(n + 9) * 5) * 3,
      seed: n + 9
    }
  ];
}

export function collectible(i, j) {
  return {
    x: i * BLOCK + 36,
    z: j * BLOCK + 36,
    id: `${i}:${j}`
  };
}

export async function initPhysics() {
  if (g.ready) return;

  await RAPIER.init();

  g.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  g.world.timestep = STEP;

  const desc = RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(-3, 0.8, 28)
    .setLinearDamping(0.06)
    .setCcdEnabled(true);

  g.body = g.world.createRigidBody(desc);
  g.body.lockRotations(true, true);

  const shape = RAPIER.ColliderDesc.cuboid(0.82, 0.68, 1.38)
    .setFriction(0.12)
    .setRestitution(0.12)
    .setMass(420);

  g.world.createCollider(shape, g.body);

  refreshPhysicsBlocks();
  resetTraffic();

  g.ready = true;
}

function refreshPhysicsBlocks() {
  const cx = Math.floor(g.x / BLOCK);
  const cz = Math.floor(g.z / BLOCK);
  const keep = new Set();

  for (let i = cx - 2; i <= cx + 2; i++) {
    for (let j = cz - 2; j <= cz + 2; j++) {
      const id = `${i}:${j}`;
      keep.add(id);

      if (g.physicsBlocks.has(id)) continue;

      const shapes = buildings(i, j).map(b => {
        const collider = RAPIER.ColliderDesc
          .cuboid(b.w / 2, b.h / 2, b.d / 2)
          .setTranslation(b.x, b.h / 2, b.z);

        return g.world.createCollider(collider);
      });

      g.physicsBlocks.set(id, shapes);
    }
  }

  for (const [id, shapes] of g.physicsBlocks) {
    if (keep.has(id)) continue;
    shapes.forEach(c => g.world.removeCollider(c, true));
    g.physicsBlocks.delete(id);
  }
}

export const vehicleTypes = [
  {
    name: "car",
    w: 1.8,
    l: 3.9,
    speed: 11
  },
  {
    name: "bus",
    w: 2.5,
    l: 7.8,
    speed: 8
  },
  {
    name: "auto",
    w: 1.55,
    l: 2.8,
    speed: 9
  },
  {
    name: "scooter",
    w: 0.7,
    l: 1.8,
    speed: 10
  },
  {
    name: "cycle",
    w: 0.6,
    l: 1.7,
    speed: 5
  },

  ...MUMBAI_VEHICLES
];


function resetTraffic() {
  g.traffic.forEach(t => g.world.removeRigidBody(t.body));
  g.traffic = [];

  const citySettings = getCityQuality(g.save.quality);

for (let i = 0; i < citySettings.traffic; i++) {
    const type = vehicleTypes[i % vehicleTypes.length];
const horizontal = i % 2 === 0;

const direction =
  Math.floor(i / 2) % 2 === 0
    ? -1
    : 1;

const laneIndex =
  Math.floor(i / 4) % 5 - 2;

const lane = laneIndex * BLOCK;

const row = Math.floor(i / 20);

const along =
  -112 +
  row * 83 +
  (i % 4) * 13 +
  laneIndex * 5;

let x = horizontal
  ? along
  : lane + direction * 3.3;

let z = horizontal
  ? lane - direction * 3.3
  : along;

if (Math.hypot(x - g.x, z - g.z) < 16) {
  if (horizontal) {
    x += 40;
  } else {
    z += 40;
  }
}


    const body = g.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(x, 0.8, z)
    );

    g.world.createCollider(
      RAPIER.ColliderDesc.cuboid(
        horizontal ? type.l / 2 : type.w / 2,
        0.65,
        horizontal ? type.w / 2 : type.l / 2
      ).setFriction(0.1),
      body
    );

    g.traffic.push({
      id: i,
      type,
      body,
      horizontal,
      direction,
      x,
      z,
      speed: type.speed * 0.7,
      wait: 0,
      yield: 0,
      offset: 0
    });
  }
}

export function lightGreen(horizontal) {
  return (g.clock % 14 < 7) === horizontal;
}

function updateTraffic(dt) {
  for (const t of g.traffic) {
    const h = t.horizontal;
    const dir = t.direction;

    let wanted = t.type.speed * (g.mission === 3 ? 1.2 : 1);
    let along = h ? t.x : t.z;
    const cross = h ? t.z : t.x;

    const next = dir > 0
      ? Math.ceil(along / BLOCK) * BLOCK
      : Math.floor(along / BLOCK) * BLOCK;

    const junction = (next - along) * dir;

    if (!lightGreen(h) && junction > 7 && junction < 16) {
      wanted = Math.min(wanted, Math.max(0, (junction - 9) * 2));
    }

    for (const other of g.traffic) {
      if (other === t || h !== other.horizontal) continue;

      const lateral = Math.abs(
        cross - (h ? other.z : other.x)
      );

      const gap = ((h ? other.x : other.z) - along) * dir;

      if (lateral < 2.1 && gap > 0 && gap < 13) {
        wanted = Math.min(
          wanted,
          Math.max(0, (gap - (t.type.l + other.type.l) / 2 - 2) * 1.5)
        );
      }
    }

    const playerGap = ((h ? g.x : g.z) - along) * dir;
    const playerCross = Math.abs(cross - (h ? g.z : g.x));

    if (playerCross < 2.4 && playerGap > 0 && playerGap < 13) {
      wanted = Math.min(wanted, Math.max(0, playerGap - 5));
    }

    if (g.chaos) {
      for (const animal of g.chaos.events) {
        const animalAlong = h ? animal.x : animal.z;
        const animalCross = h ? animal.z : animal.x;
        const animalGap = (animalAlong - along) * dir;
        const animalLateral = Math.abs(animalCross - cross);

        if (
          animalGap > 0 &&
          animalGap < 18 &&
          animalLateral < animal.radius + 2
        ) {
          wanted = Math.min(
            wanted,
            Math.max(0, (animalGap - animal.radius - 2) * 1.6)
          );
        }
      }
    }

    t.yield = Math.max(0, t.yield - dt);

    if (t.yield > 0) wanted *= 0.35;

    t.speed += clamp(wanted - t.speed, -10 * dt, 3 * dt);
    t.wait = t.speed < 0.3 ? t.wait + dt : 0;

    along += dir * t.speed * dt;

    if (h) t.x = along;
    else t.z = along;

    const playerAlong = h ? g.x : g.z;
    const playerLateral = h ? g.z : g.x;

    let teleport = false;

    if (Math.abs(along - playerAlong) > 165 || t.wait > 18) {
      const spawn = playerAlong - dir * 145;
      if (h) t.x = spawn;
      else t.z = spawn;
      t.wait = 0;
      teleport = true;
    }

    if (Math.abs(cross - playerLateral) > 165) {
      const newLane =
        Math.round(playerLateral / BLOCK) * BLOCK +
        ((t.id % 3) - 1) * BLOCK;

      if (h) t.z = newLane - dir * 3.3;
      else t.x = newLane + dir * 3.3;

      teleport = true;
    }

    const pos = { x: t.x, y: 0.8, z: t.z };

    if (teleport) t.body.setTranslation(pos, true);
    t.body.setNextKinematicTranslation(pos);
  }
}

export function startMission(index) {
  if (!g.ready || index > g.save.unlocked) return;

  const m = missions[index];

  Object.assign(g, {
    screen: "play",
    mission: index,
    weather: m.weather,
    x: -3,
    z: 28,
    a: 0,
    speed: 0,
    steer: 0,
    wheel: 0,
    roll: 0,
    cargo: 100,
    health: 100,
    mood: 100,
    nitro: 100,
    elapsed: 0,
    time: m.limit,
    hit: 0,
    horn: 0,
    stage: "pickup",
    routeIndex: 0,
    risky: false,
    earned: 0,
    crashes: 0,
    bonus: 0,
    boost: false,
    cargoSwing: 0,
    cargoVelocity: 0,
    routeLabel: "",
    target: { x: m.pickup[0], z: m.pickup[1] },
    keys: {}
  });
  g.passengerComedy = null;
  g.comedyMessage = null;
  resetChaos(g);

  g.body.setTranslation({ x: -3, y: 0.8, z: 28 }, true);
  g.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  g.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);

  refreshPhysicsBlocks();
  resetTraffic();

  audio.unlock();

  say("Bunty: First ride, first impression! Follow the golden marker.", 5);
}

export function chooseRoute(risky) {
  const m = missions[g.mission];
  g.stage = "delivery";

  g.risky = risky;
  g.route = [...(risky ? m.risk : m.safe), m.finish];
  g.routeIndex = 0;
  g.stage = "delivery";
  g.screen = "play";
  g.routeLabel = risky ? "SHORTCUT +25%" : "SAFE ROUTE";
startPassenger(g);

  const p = g.route[0];
  g.target = { x: p[0], z: p[1] };

  g.keys = {};

  say(m.intro, 5);
  audio.effect("pickup");
}

export function honk() {
  if (g.screen !== "play" || g.horn > 0) return;

  g.horn = 0.7;
  audio.effect("horn");

  let heard = false;

  for (const t of g.traffic) {
    if (distance(g, t) < 18) {
      t.yield = 1.5;
      heard = true;
    }
  }

  if (heard && Math.random() < 0.35) {
    say("Bunty: The horn is my second language.", 2);
  }

  if (g.stage === "delivery") {
    g.mood = Math.max(
  0,
  g.mood -
  0.7 * passengerMoodMultiplier(g)
);

if (Math.random() < 0.36) {
  passengerReaction(g, "horn");
}

    chaosHonk(g);
  }
}

export function recover() {
  if (g.screen !== "play") return;

  const roadX = Math.round(g.x / BLOCK) * BLOCK - 3;
  const roadZ = Math.round(g.z / BLOCK) * BLOCK - 3;

  if (Math.abs(g.x - roadX) < Math.abs(g.z - roadZ)) {
    g.x = roadX;
    g.a = 0;
  } else {
    g.z = roadZ;
    g.a = Math.PI / 2;
  }

  g.body.setTranslation({ x: g.x, y: 0.8, z: g.z }, true);
  g.body.setLinvel({ x: 0, y: 0, z: 0 }, true);

  g.time -= 4;
  g.speed = 0;

  say("Roadside rescue: four seconds lost.", 2);
}

function fail(reason) {
  g.failure = reason;
  g.screen = "failed";
  g.keys = {};
  audio.effect("break");
}

function finishMission() {
  const m = missions[g.mission];

  g.stars = 1;

  if (g.cargo >= 70 && g.mood >= 60) g.stars++;
  if (g.time > m.limit * 0.28 && g.health >= 75) g.stars++;

  g.earned = Math.round(
    m.reward *
    (g.risky ? 1.25 : 1) *
    (0.7 + g.stars * 0.1)
  ) + g.bonus;

  g.save.money += g.earned;

  const old = g.save.best[g.mission] || {};

  g.save.best[g.mission] = {
    stars: Math.max(old.stars || 0, g.stars),
    time: Math.min(old.time || Infinity, g.elapsed)
  };

  g.save.unlocked = Math.min(
    missions.length - 1,
    Math.max(g.save.unlocked, g.mission + 1)
  );

  saveGame();

  g.screen = "complete";
  g.keys = {};
  audio.effect("finish");
}

function impact(force) {
  if (g.hit > 0 || force < 3.3) return;

  g.hit = 0.55;
  g.crashes++;

  const damage = 10;

  g.health -= damage;

  if (g.stage === "delivery") {
    const fragile = g.mission === 2 ? 1.65 : 1;

    g.cargo -= damage * fragile;
    g.mood -=
  damage *
  0.75 *
  passengerMoodMultiplier(g);

    g.cargoVelocity += force * 0.65;

    say(missions[g.mission].crash, 2.8);
    passengerReaction(g, "crash");

  } else {
    say("Bunty: That was already scratched. Probably.", 2);
  }

  audio.effect("crash");
}

function updateObjective() {
  if (!g.target) return;

  const d = distance(g, g.target);

  if (g.stage === "pickup") {
    if (d < 6 && Math.abs(g.speed) < 3.8) {
      g.screen = "route";
      g.keys = {};
      g.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      audio.effect("pickup");
    }
    return;
  }

  const final = g.routeIndex === g.route.length - 1;

  if (d < (final ? 7 : 10)) {
    if (final) {
      if (Math.abs(g.speed) < 5) finishMission();
    } else {
      g.routeIndex++;
      const p = g.route[g.routeIndex];
      g.target = { x: p[0], z: p[1] };

      audio.effect("checkpoint");
      say("Checkpoint cleared! Next stop ahead.", 2);
    }
  }
}

function checkCollectibles() {
  const i = Math.floor(g.x / BLOCK);
  const j = Math.floor(g.z / BLOCK);
  const coin = collectible(i, j);

  if (
    distance(g, coin) < 3.4 &&
    !g.save.coins.includes(coin.id)
  ) {
    g.save.coins.push(coin.id);
    g.save.money += 75;
    saveGame();

    g.nitro = Math.min(100, g.nitro + 35);

    say("Hidden golden token! ₹75 + nitro refill.", 3);
    audio.effect("pickup");
  }
}

export function surfaceAt(x, z) {
  const dx = Math.abs(x - Math.round(x / BLOCK) * BLOCK);
  const dz = Math.abs(z - Math.round(z / BLOCK) * BLOCK);

  return Math.min(dx, dz) < ROAD ? "road" : "dirt";
}

let streamTick = 0;

export function simulate(g, dt = STEP) {
  if (!g.ready || g.screen !== "play") return;

  g.clock += dt;
  g.elapsed += dt;
  g.time -= dt;

  g.hit = Math.max(0, g.hit - dt);
  g.horn = Math.max(0, g.horn - dt);
  g.messageTime = Math.max(0, g.messageTime - dt);

  updatePassenger(g, dt);
  updateChaos(g, dt);

  streamTick += dt;

  if (streamTick > 0.25) {
    refreshPhysicsBlocks();
    streamTick = 0;
  }

  const k = g.keys;
  const gas = k.KeyW || k.ArrowUp;
  const reverse = k.KeyS || k.ArrowDown;
  const handbrake = k.Space;

  const turn =
    Number(!!(k.KeyD || k.ArrowRight)) -
    Number(!!(k.KeyA || k.ArrowLeft));

  const dirt = surfaceAt(g.x, g.z) === "dirt";
  const rain = g.weather === "rain";

  let grip = dirt ? 3.5 : rain ? 5 : 9;
  grip *= 1 + g.save.grip * 0.13;

  if (handbrake) grip *= 0.23;

  const v = g.body.linvel();

  let fx = Math.sin(g.a);
  let fz = -Math.cos(g.a);

  const rx = Math.cos(g.a);
  const rz = Math.sin(g.a);

  let forward = v.x * fx + v.z * fz;
  let lateral = v.x * rx + v.z * rz;

  g.boost = !!(
    (k.ShiftLeft || k.ShiftRight) &&
    g.nitro > 0 &&
    gas &&
    forward > 2
  );

  const maxSpeed = 20 + g.save.engine * 2.4 +
    (g.boost ? 10 : 0);

  if (gas) {
    forward += (
      forward < 0
        ? 16
        : 8.5 + g.save.engine * 1.3 + (g.boost ? 13 : 0)
    ) * dt;
  }

  if (reverse) {
    forward -= (forward > 0 ? 17 : 5.5) * dt;
  }

  if (handbrake) {
    forward *= Math.exp(-1.65 * dt);
  }

  if (!gas && !reverse) {
    forward *= Math.exp(-0.47 * dt);
  }

  forward *= Math.exp(-(dirt ? 0.32 : 0.055) * dt);
  forward = clamp(
    animalSpeedLimit(g, forward),
    -7,
    maxSpeed
  );

  g.nitro = clamp(
    g.nitro + (g.boost ? -29 : 2.7) * dt,
    0,
    100
  );

  g.steer += (turn - g.steer) * (1 - Math.exp(-9 * dt));

  const steeringLimit = 0.53 /
    (1 + Math.abs(forward) * 0.043);

  const yawRate = clamp(
    Math.tan(g.steer * steeringLimit) * forward / 2.1,
    -1.55,
    1.55
  );

  g.a += yawRate * dt * (handbrake ? 1.28 : 1);

  const oldX = fx * forward + rx * lateral;
  const oldZ = fz * forward + rz * lateral;

  fx = Math.sin(g.a);
  fz = -Math.cos(g.a);

  forward = oldX * fx + oldZ * fz;

  lateral = (
    oldX * Math.cos(g.a) +
    oldZ * Math.sin(g.a)
  ) * Math.exp(-grip * dt);

  const vx = fx * forward + Math.cos(g.a) * lateral;
  const vz = fz * forward + Math.sin(g.a) * lateral;

  g.body.setRotation({
    x: 0,
    y: -Math.sin(g.a / 2),
    z: 0,
    w: Math.cos(g.a / 2)
  }, true);

  g.body.setLinvel({ x: vx, y: 0, z: vz }, true);

  updateTraffic(dt);
  g.world.step();

  const pos = g.body.translation();
  const after = g.body.linvel();

  g.x = pos.x;
  g.z = pos.z;

  const velocityLoss = Math.hypot(vx - after.x, vz - after.z);
  impact(velocityLoss);

  g.speed = after.x * fx + after.z * fz;
  g.wheel += g.speed * dt / 0.34;

  g.roll += (
    clamp(-yawRate * g.speed * 0.006, -0.14, 0.14) - g.roll
  ) * 0.16;

  g.bounce = Math.sin(g.wheel * 0.7) *
    (dirt ? 0.045 : 0.009) *
    Math.min(1, Math.abs(g.speed) / 5);

  for (let i = 0; i < 3; i++) {
    g.suspension[i] = g.bounce * Math.sin(g.wheel + i * 2);
  }

  g.cargoVelocity += (
    -g.cargoSwing * 17 -
    g.cargoVelocity * 4 -
    yawRate * g.speed * 0.22
  ) * dt;

  g.cargoSwing += g.cargoVelocity * dt;

  if (g.stage === "delivery") {
    const stress = Math.max(0, Math.abs(g.cargoSwing) - 0.34);

    g.cargo -= stress * dt * (g.mission === 2 ? 9 : 4);
    g.mood -= dt * (
      0.13 +
      Math.abs(lateral) * 0.15 +
      (dirt && Math.abs(forward) > 13 ? 0.9 : 0)
    );

    if (g.time < 12 && g.messageTime <= 0) {
      say("Passenger: Bunty! The clock is winning!", 4);
    }
  }

  checkCollectibles();

  if (g.time <= 0) return fail("Time ran out.");
  if (g.health <= 0) return fail("The auto needs serious repairs.");
  if (g.cargo <= 0) return fail("The cargo was destroyed.");
  if (g.mood <= 0) return fail("Your passenger cancelled the ride.");

  updateObjective();
}
