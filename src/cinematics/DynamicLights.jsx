import React, {
  useMemo,
  useRef
} from "react";

import {
  useFrame
} from "@react-three/fiber";

import {
  g,
  BLOCK
} from "../game";

export default function DynamicLights({
  preset,
  weather
}) {
  const lights = useRef([]);

  const tick = useRef(0);

  const targets = useRef([]);

  const count = preset.dynamicLights;

  const slots = useMemo(
    () => Array.from(
      { length: count },
      (_, i) => i
    ),
    [count]
  );

  useFrame((_, delta) => {
    if (!count) return;

    tick.current += delta;

    if (
      tick.current > 0.25 ||
      targets.current.length !== count
    ) {
      tick.current = 0;

      const cx = Math.floor(g.x / BLOCK);
      const cz = Math.floor(g.z / BLOCK);

      const candidates = [];

      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const x = (cx + i) * BLOCK;
          const z = (cz + j) * BLOCK;

          const positions = [
            [x + 11.3, z + 24],
            [x + 62.3, z + 45]
          ];

          for (const [px, pz] of positions) {
            const distance = Math.hypot(
              px - g.x,
              pz - g.z
            );

            candidates.push({
              x: px,
              z: pz,
              distance
            });
          }
        }
      }

      candidates.sort(
        (a, b) => a.distance - b.distance
      );

      targets.current = candidates.slice(
        0,
        count
      );
    }

    lights.current.forEach((light, i) => {
      if (!light) return;

      const target = targets.current[i];

      if (!target) {
        light.intensity = 0;
        return;
      }

      light.position.set(
        target.x,
        5.65,
        target.z
      );

      const strength =
        weather === "rain"
          ? 105
          : weather === "sunset"
            ? 52
            : 0;

      const distanceFade = Math.max(
        0,
        Math.min(
          1,
          (65 - target.distance) / 25
        )
      );

      const wanted =
        strength * distanceFade;

      light.intensity += (
        wanted - light.intensity
      ) * (
        1 - Math.exp(-5 * delta)
      );
    });
  });

  if (!count) return null;

  return (
    <group>
      {slots.map(index => (
        <pointLight
          key={index}
          ref={element => {
            lights.current[index] =
              element;
          }}
          color="#ffd39a"
          intensity={0}
          distance={22}
          decay={2}
          castShadow={false}
        />
      ))}
    </group>
  );
}
