import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { g } from "../game";

function AnimalPart({
  position = [0, 0, 0],
  scale = [1, 1, 1],
  rotation = [0, 0, 0],
  color
}) {
  return (
    <mesh
      position={position}
      scale={scale}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial
        color={color}
        roughness={0.9}
      />
    </mesh>
  );
}

function AnimalModel({ type }) {
  const chicken = type === "chicken";
  const dog = type === "dog";
  const buffalo = type === "buffalo";

  const color = buffalo
    ? "#373b40"
    : dog
      ? "#b7814f"
      : chicken
        ? "#f2e9cf"
        : "#e8d8bf";

  const size = chicken ? 0.32 : buffalo ? 1.45 : dog ? 0.72 : 1.1;

  return (
    <group scale={size}>
      <AnimalPart
        position={[0, 0.72, 0]}
        scale={[0.82, 0.58, 1.25]}
        color={color}
      />
      <AnimalPart
        position={[0, 0.95, chicken ? 0.48 : 0.88]}
        scale={[0.48, 0.46, 0.48]}
        color={color}
      />

      {[-1, 1].map(side => (
        <React.Fragment key={side}>
          <AnimalPart
            position={[side * 0.34, 0.28, 0.52]}
            scale={[0.14, 0.55, 0.14]}
            color={chicken ? "#d5962f" : color}
          />
          <AnimalPart
            position={[side * 0.34, 0.28, -0.52]}
            scale={[0.14, 0.55, 0.14]}
            color={chicken ? "#d5962f" : color}
          />
        </React.Fragment>
      ))}

      {chicken && (
        <>
          <AnimalPart
            position={[0, 1.18, 0.62]}
            scale={[0.08, 0.16, 0.1]}
            color="#ce3027"
          />
          <AnimalPart
            position={[0, 0.98, 0.72]}
            scale={[0.08, 0.07, 0.18]}
            color="#efad24"
          />
        </>
      )}

      {dog && (
        <AnimalPart
          position={[0, 0.92, -0.88]}
          scale={[0.16, 0.16, 0.48]}
          rotation={[0.55, 0, 0]}
          color={color}
        />
      )}
    </group>
  );
}

function ChaosAnimal({ event }) {
  const root = useRef();

  useFrame((_, delta) => {
    if (!root.current) return;

    root.current.visible =
      g.screen === "play" &&
      Math.hypot(event.x - g.x, event.z - g.z) < 110;

    if (!root.current.visible) return;

    const walking = event.speed > 0;
    const bounce = walking
      ? Math.abs(Math.sin(g.clock * (event.type === "chicken" ? 14 : 7))) * 0.055
      : 0;

    root.current.position.set(event.x, bounce, event.z);
    root.current.rotation.y = event.horizontal
      ? event.moveDirection > 0
        ? Math.PI / 2
        : -Math.PI / 2
      : event.moveDirection > 0
        ? 0
        : Math.PI;
  });

  return (
    <group ref={root}>
      <AnimalModel type={event.type} />
    </group>
  );
}

export default function ChaosAnimals() {
  const events = g.chaos?.events || [];

  return (
    <group>
      {events.map(event => (
        <ChaosAnimal
          key={event.id}
          event={event}
        />
      ))}
    </group>
  );
}