import React, {
  useMemo,
  useRef
} from "react";

import * as THREE from "three";

import {
  useFrame
} from "@react-three/fiber";

import {
  g,
  surfaceAt
} from "../game";

function RainStreaks({ count }) {
  const ref = useRef();

  const data = useMemo(() => {
    const positions =
      new Float32Array(count * 6);

    const drops = [];

    for (let i = 0; i < count; i++) {
      drops.push({
        x: Math.random() * 56 - 28,
        y: Math.random() * 24,
        z: Math.random() * 56 - 28,

        speed: 18 + Math.random() * 13,

        length: 0.24 + Math.random() * 0.54
      });
    }

    return {
      positions,
      drops
    };
  }, [count]);

  useFrame(({ camera }, delta) => {
    if (!ref.current) return;

    const dt = Math.min(delta, 0.05);

    const wind =
      2.2 + Math.sin(g.clock * 0.4) * 0.8;

    ref.current.position.set(
      camera.position.x,
      0,
      camera.position.z
    );

    for (let i = 0; i < count; i++) {
      const drop = data.drops[i];

      drop.y -= drop.speed * dt;

      drop.x += wind * dt;

      if (drop.x > 28) {
        drop.x -= 56;
      }

      if (drop.y < 0) {
        drop.y += 24;

        drop.x = Math.random() * 56 - 28;

        drop.z = Math.random() * 56 - 28;
      }

      const index = i * 6;

      data.positions[index] = drop.x;

      data.positions[index + 1] = drop.y;

      data.positions[index + 2] = drop.z;

      data.positions[index + 3] =
        drop.x - wind * 0.022;

      data.positions[index + 4] =
        drop.y + drop.length;

      data.positions[index + 5] =
        drop.z + 0.055;
    }

    ref.current.geometry.attributes
      .position.needsUpdate = true;
  });

  return (
    <lineSegments
      ref={ref}
      frustumCulled={false}
    >
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[data.positions, 3]}
          usage={THREE.DynamicDrawUsage}
        />
      </bufferGeometry>

      <lineBasicMaterial
        color="#bbd9f4"
        transparent
        opacity={0.34}
        depthWrite={false}
      />
    </lineSegments>
  );
}

function WheelParticles({
  count,
  wet
}) {
  const ref = useRef();

  const data = useMemo(() => {
    const positions =
      new Float32Array(count * 3);

    const particles = Array.from(
      { length: count },
      () => ({
        x: 0,
        y: -100,
        z: 0,

        vx: 0,
        vy: 0,
        vz: 0,

        life: 0
      })
    );

    return {
      positions,
      particles
    };
  }, [count]);

  useFrame((_, delta) => {
    if (!ref.current) return;

    const dt = Math.min(delta, 0.05);

    const speed = Math.abs(g.speed);

    const onDirt =
      surfaceAt(g.x, g.z) === "dirt";

    const enabled =
      g.screen === "play" &&
      speed > 4 &&
      (wet || onDirt);

    const sin = Math.sin(g.a);
    const cos = Math.cos(g.a);

    for (let i = 0; i < count; i++) {
      const p = data.particles[i];

      p.life -= dt;

      if (
        p.life <= 0 &&
        enabled &&
        Math.random() < Math.min(
          1,
          speed * dt * 0.7
        )
      ) {
        const side = Math.random() < 0.5
          ? -1
          : 1;

        const wheelOffset = side * 0.78;

        p.x =
          g.x +
          cos * wheelOffset -
          sin * 1.03;

        p.z =
          g.z +
          sin * wheelOffset +
          cos * 1.03;

        p.y = 0.16;

        const backward =
          1.8 + Math.random() * 3.5;

        const spread =
          side * Math.random() * 1.4;

        p.vx =
          -sin * backward +
          cos * spread;

        p.vz =
          cos * backward +
          sin * spread;

        p.vy =
          Math.random() *
          (wet ? 2.7 : 1.6);

        p.life =
          0.22 +
          Math.random() *
          (wet ? 0.36 : 0.72);
      }

      if (p.life > 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        p.vy -= (wet ? 6.5 : 1.1) * dt;

        if (p.y < 0) {
          p.life = 0;
        }
      }

      const index = i * 3;

      data.positions[index] = p.x;

      data.positions[index + 1] =
        p.life > 0 ? p.y : -100;

      data.positions[index + 2] = p.z;
    }

    ref.current.geometry.attributes
      .position.needsUpdate = true;
  });

  return (
    <points
      ref={ref}
      frustumCulled={false}
    >
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[data.positions, 3]}
          usage={THREE.DynamicDrawUsage}
        />
      </bufferGeometry>

      <pointsMaterial
        color={wet ? "#b9d9ed" : "#bd976a"}
        size={wet ? 0.095 : 0.18}
        transparent
        opacity={wet ? 0.45 : 0.26}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

export default function WeatherParticles({
  preset,
  weather
}) {
  const rain = weather === "rain";

  return (
    <>
      {rain && (
        <RainStreaks
          count={preset.rainParticles}
        />
      )}

      <WheelParticles
        key={rain ? "spray" : "dust"}
        count={
          rain
            ? preset.sprayParticles
            : preset.dustParticles
        }
        wet={rain}
      />
    </>
  );
}
