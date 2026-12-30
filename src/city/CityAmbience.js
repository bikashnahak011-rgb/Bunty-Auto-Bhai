import { g } from "../game";

import { audio } from "../audio";

import { ANIMAL_TYPES } from "./CityConfig";

let animalTimer = 3;
let trafficTimer = 6;
let footstepTimer = 0.4;
let environmentTimer = 9;

function spatialSound({
  x,
  z,
  frequency,
  endFrequency,
  duration,
  volume,
  type = "sine",
  delay = 0
}) {
  if (
    !audio.ctx ||
    !audio.master ||
    !g.save.sound ||
    g.screen !== "play"
  ) return;

  const ctx = audio.ctx;

  const dx = x - g.x;
  const dz = z - g.z;

  const distance = Math.hypot(dx, dz);

  if (distance > 35) return;

  const side =
    dx * Math.cos(g.a) +
    dz * Math.sin(g.a);

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const panner = ctx.createStereoPanner();

  const t = ctx.currentTime + delay;

  const attenuation = 1 / (1 + distance * 0.22);

  oscillator.type = type;

  oscillator.frequency.setValueAtTime(
    frequency,
    t
  );

  oscillator.frequency.exponentialRampToValueAtTime(
    Math.max(1, endFrequency),
    t + duration
  );

  gain.gain.setValueAtTime(0.0001, t);

  gain.gain.linearRampToValueAtTime(
    volume * attenuation,
    t + 0.018
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    t + duration
  );

  panner.pan.value = Math.max(
    -1,
    Math.min(1, side / 12)
  );

  oscillator.connect(gain);
  gain.connect(panner);
  panner.connect(audio.master);

  oscillator.start(t);
  oscillator.stop(t + duration + 0.02);

  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
    panner.disconnect();
  };
}

function playAnimal(animal) {
  const type =
    ANIMAL_TYPES[animal.id % ANIMAL_TYPES.length];

  const base = {
    x: animal.x,
    z: animal.z
  };

  if (type.name === "cow" || type.name === "calf") {
    spatialSound({
      ...base,
      frequency: 148,
      endFrequency: 88,
      duration: 1.15,
      volume: 0.21,
      type: "triangle"
    });

    spatialSound({
      ...base,
      frequency: 290,
      endFrequency: 181,
      duration: 0.93,
      volume: 0.07,
      type: "triangle"
    });
  }

  if (type.name === "dog") {
    [0, 0.29].forEach(delay => {
      spatialSound({
        ...base,
        frequency: 290,
        endFrequency: 105,
        duration: 0.19,
        volume: 0.17,
        type: "sawtooth",
        delay
      });
    });
  }

  if (type.name === "cat") {
    spatialSound({
      ...base,
      frequency: 620,
      endFrequency: 280,
      duration: 0.57,
      volume: 0.12,
      type: "triangle"
    });
  }

  if (type.name === "goat") {
    spatialSound({
      ...base,
      frequency: 350,
      endFrequency: 230,
      duration: 0.47,
      volume: 0.11,
      type: "sawtooth"
    });
  }

  if (type.name === "chicken") {
    [0, 0.15, 0.32].forEach(delay => {
      spatialSound({
        ...base,
        frequency: 750,
        endFrequency: 510,
        duration: 0.095,
        volume: 0.1,
        delay
      });
    });
  }
}

export function updateCityAmbience(dt, population) {
  if (
    g.screen !== "play" ||
    !audio.ctx ||
    !g.save.sound
  ) return;

  animalTimer -= dt;
  trafficTimer -= dt;
  footstepTimer -= dt;
  environmentTimer -= dt;

  if (animalTimer <= 0) {
    animalTimer = 5 + Math.random() * 8;

    const nearby = population.animals.filter(animal =>
      Math.hypot(
        animal.x - g.x,
        animal.z - g.z
      ) < 22
    );

    if (nearby.length) {
      const animal = nearby[
        Math.floor(Math.random() * nearby.length)
      ];

      playAnimal(animal);
    }
  }

  if (trafficTimer <= 0) {
    trafficTimer = 3 + Math.random() * 6;

    const nearby = g.traffic.filter(vehicle =>
      Math.hypot(
        vehicle.x - g.x,
        vehicle.z - g.z
      ) < 24
    );

    if (nearby.length) {
      const vehicle = nearby[
        Math.floor(Math.random() * nearby.length)
      ];

      spatialSound({
        x: vehicle.x,
        z: vehicle.z,
        frequency: 405,
        endFrequency: 390,
        duration: 0.31,
        volume: 0.14,
        type: "square"
      });

      spatialSound({
        x: vehicle.x,
        z: vehicle.z,
        frequency: 505,
        endFrequency: 490,
        duration: 0.25,
        volume: 0.08,
        type: "square"
      });
    }
  }

  if (footstepTimer <= 0) {
    footstepTimer = 0.38 + Math.random() * 0.15;

    const npc = population.npcs.find(person =>
      Math.hypot(
        person.x - g.x,
        person.z - g.z
      ) < 8
    );

    if (npc) {
      spatialSound({
        x: npc.x,
        z: npc.z,
        frequency: 110,
        endFrequency: 48,
        duration: 0.08,
        volume: 0.04,
        type: "triangle"
      });
    }
  }

  if (environmentTimer <= 0) {
    environmentTimer = 8 + Math.random() * 12;

    if (g.weather === "rain") {
      audio.noise(1.4, 0.2);

      audio.tone(
        47,
        1.8,
        0.18,
        "triangle"
      );
    } else {
      const x = g.x + Math.random() * 24 - 12;
      const z = g.z + Math.random() * 24 - 12;

      [0, 0.16, 0.34].forEach(delay => {
        spatialSound({
          x,
          z,
          frequency: 1800,
          endFrequency: 2700,
          duration: 0.13,
          volume: 0.06,
          delay
        });
      });
    }
  }
}
