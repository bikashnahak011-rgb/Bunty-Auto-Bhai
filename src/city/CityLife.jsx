import React, {
  useMemo,
  useRef,
  useState
} from "react";

import { useFrame } from "@react-three/fiber";

import {
  g,
  BLOCK,
  buildings
} from "../game";

import {
  cityRandom,
  getCityQuality
} from "./CityConfig";

import Animal from "./Animal";
import MumbaiProps from "./MumbaiProps";
import {
  InstancedNPCPopulation
} from "./GeometryInstancing";

import { updateCityAmbience } from "./CityAmbience";

function buildPopulation(cx, cz, settings) {
  const npcs = [];
  const animals = [];
  const decorations = [];

  for (let id = 0; id < settings.pedestrians; id++) {
    const blockX = cx + (id % 3) - 1;

    const blockZ =
      cz + (Math.floor(id / 3) % 3) - 1;

    const horizontal = id % 2 === 0;

    const side = cityRandom(id + 32) > 0.5 ? 1 : -1;

    const along =
      18 + cityRandom(id * 9 + 2) * 36;

    const offset =
      side * (10.4 + cityRandom(id + 100) * 0.85);

    const x = horizontal
      ? blockX * BLOCK + along
      : blockX * BLOCK + offset;

    const z = horizontal
      ? blockZ * BLOCK + offset
      : blockZ * BLOCK + along;

    npcs.push({
      id,
      x,
      z,
      horizontal
    });
  }

  for (let id = 0; id < settings.animals; id++) {
    const blockX = cx + (id % 3) - 1;

    const blockZ =
      cz + (Math.floor(id / 3) % 3) - 1;

    const horizontal = id % 2 === 1;

    const along =
      35 + cityRandom(id + 291) * 3;

    const offset =
      cityRandom(id + 301) > 0.5 ? 12.5 : -12.5;

    const x = horizontal
      ? blockX * BLOCK + along
      : blockX * BLOCK + offset;

    const z = horizontal
      ? blockZ * BLOCK + offset
      : blockZ * BLOCK + along;

    animals.push({
      id,
      x,
      z,
      horizontal
    });
  }

  for (
    let i = -settings.propRadius;
    i <= settings.propRadius;
    i++
  ) {
    for (
      let j = -settings.propRadius;
      j <= settings.propRadius;
      j++
    ) {
      const bx = cx + i;
      const bz = cz + j;

      const blockBuildings = buildings(bx, bz);

      decorations.push({
        id: `${bx}-${bz}`,
        x: bx * BLOCK,
        z: bz * BLOCK,
        seed: bx * 137 + bz * 281,
        building: blockBuildings[0],
        detailed: Math.abs(i) + Math.abs(j) <= 1
      });
    }
  }

  return {
    npcs,
    animals,
    decorations
  };
}

export default function CityLife({ quality }) {
  const [center, setCenter] = useState(() => [
    Math.round(g.x / BLOCK),
    Math.round(g.z / BLOCK)
  ]);

  const previous = useRef(`${center[0]}:${center[1]}`);

  const settings = getCityQuality(quality);

  const population = useMemo(
    () => buildPopulation(
      center[0],
      center[1],
      settings
    ),
    [center[0], center[1], settings]
  );

  useFrame((_, delta) => {
    const cx = Math.round(g.x / BLOCK);
    const cz = Math.round(g.z / BLOCK);

    const key = `${cx}:${cz}`;

    if (previous.current !== key) {
      previous.current = key;
      setCenter([cx, cz]);
    }

    updateCityAmbience(
      Math.min(delta, 0.05),
      population
    );
  });

  return (
    <group>
      <InstancedNPCPopulation
        npcs={population.npcs}
        animationDistance={settings.animationDistance}
      />

      {population.animals.map(animal => (
        <Animal
          key={`animal-${animal.id}`}
          {...animal}
          animationDistance={settings.animationDistance}
        />
      ))}

      {population.decorations.map(prop => (
        <MumbaiProps
          key={prop.id}
          {...prop}
        />
      ))}
    </group>
  );
}