import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";

import { g } from "../game";

import {
  ANIMAL_TYPES,
  cityRandom
} from "./CityConfig";

import {
  CITY_GEOMETRY,
  cityMaterial
} from "./CityMaterials";

function AnimalPart({
  position = [0, 0, 0],
  scale = [1, 1, 1],
  rotation = [0, 0, 0],
  color,
  shape = "sphere"
}) {
  return (
    <mesh
      dispose={null}
      position={position}
      scale={scale}
      rotation={rotation}
      geometry={CITY_GEOMETRY[shape]}
      material={cityMaterial(color)}
    />
  );
}

export default function Animal({
  id,
  x,
  z,
  horizontal = true,
  animationDistance = 55
}) {
  const root = useRef();
  const head = useRef();
  const tail = useRef();

  const legs = useRef([]);

  const escape = useRef(0);

  const type = ANIMAL_TYPES[
    id % ANIMAL_TYPES.length
  ];

  const cow = ["cow", "calf"].includes(type.name);
  const goat = type.name === "goat";
  const cat = type.name === "cat";
  const dog = type.name === "dog";
  const chicken = type.name === "chicken";

  const phase = cityRandom(id + 818) * Math.PI * 2;

  const legLength = cow ? 0.75 : 0.55;

  useFrame((_, delta) => {
    if (!root.current) return;

    const dt = Math.min(delta, 0.05);
    const t = g.clock;

    const movement = t * type.speed * 0.28 + phase;

    const travel = Math.sin(movement) * 3.7;

    let px = horizontal ? x + travel : x;
    let pz = horizontal ? z : z + travel;

    const d = Math.hypot(px - g.x, pz - g.z);

    root.current.visible = d < animationDistance + 12;

    if (!root.current.visible) return;

    if (g.screen === "play") {
      if (
        d < 4 ||
        (g.horn > 0.35 && d < 10)
      ) {
        escape.current = 1;
      }

      escape.current = Math.max(
        0,
        escape.current - dt * 0.7
      );
    }

    const avoid = escape.current * 1.35;

    if (d > 0.01) {
      px += ((px - g.x) / d) * avoid;
      pz += ((pz - g.z) / d) * avoid;
    }

    root.current.position.set(px, 0.08, pz);

    const forward = Math.cos(movement) >= 0 ? 1 : -1;

    root.current.rotation.y = horizontal
      ? forward * Math.PI / 2
      : forward === 1
        ? 0
        : Math.PI;

    if (
      g.screen !== "play" ||
      d > animationDistance
    ) return;

    const walk =
      Math.sin(t * type.speed * 7 + phase) *
      Math.abs(Math.cos(movement));

    legs.current.forEach((leg, index) => {
      if (!leg) return;

      leg.rotation.x =
        walk * (index === 0 || index === 3 ? 0.37 : -0.37);
    });

    if (tail.current) {
      tail.current.rotation.y =
        Math.sin(t * (dog ? 8 : 2.2) + phase) *
        (dog ? 0.85 : 0.35);
    }

    if (head.current) {
      head.current.rotation.x =
        Math.sin(t * 1.5 + phase) * 0.16;

      head.current.rotation.y =
        Math.sin(t * 0.85 + phase) * 0.18;
    }
  });

  if (chicken) {
    return (
      <group ref={root} scale={type.scale}>
        <AnimalPart
          position={[0, 0.76, 0]}
          scale={[0.38, 0.42, 0.58]}
          color={type.color}
        />

        <group ref={head} position={[0, 1.18, 0.39]}>
          <AnimalPart
            scale={[0.245, 0.25, 0.25]}
            color="#f1e5cc"
          />

          <AnimalPart
            position={[0, 0.23, 0]}
            scale={[0.09, 0.17, 0.19]}
            color="#ce2f22"
          />

          <AnimalPart
            shape="cone"
            position={[0, 0, 0.29]}
            scale={[0.105, 0.25, 0.105]}
            rotation={[Math.PI / 2, 0, 0]}
            color="#f0aa25"
          />

          {[-1, 1].map(side => (
            <AnimalPart
              key={side}
              position={[side * 0.13, 0.05, 0.19]}
              scale={[0.04, 0.04, 0.04]}
              color="#191816"
            />
          ))}
        </group>

        {[-1, 1].map((side, index) => (
          <group
            key={side}
            ref={el => {
              legs.current[index] = el;
            }}
            position={[side * 0.16, 0.48, 0]}
          >
            <AnimalPart
              shape="cylinder"
              position={[0, -0.23, 0]}
              scale={[0.045, 0.46, 0.045]}
              color="#d69329"
            />
          </group>
        ))}

        <group ref={tail} position={[0, 0.85, -0.45]}>
          <AnimalPart
            position={[0, 0.17, -0.13]}
            scale={[0.24, 0.36, 0.17]}
            rotation={[-0.55, 0, 0]}
            color="#804833"
          />
        </group>
      </group>
    );
  }

  return (
    <group ref={root} scale={type.scale}>
      <AnimalPart
        position={[0, legLength + 0.26, 0]}
        scale={[
          cow ? 0.49 : 0.34,
          cow ? 0.5 : 0.34,
          cow ? 0.94 : 0.68
        ]}
        color={type.color}
      />

      {cow && (
        <>
          <AnimalPart
            position={[0.34, 1.04, 0.15]}
            scale={[0.19, 0.34, 0.39]}
            color="#775340"
          />

          <AnimalPart
            position={[-0.35, 1.06, -0.35]}
            scale={[0.17, 0.28, 0.35]}
            color="#8b6449"
          />
        </>
      )}

      <group
        ref={head}
        position={[
          0,
          legLength + (cow ? 0.55 : 0.45),
          cow ? 0.84 : 0.61
        ]}
      >
        <AnimalPart
          scale={
            cow
              ? [0.34, 0.39, 0.41]
              : [0.29, 0.29, 0.29]
          }
          color={type.color}
        />

        <AnimalPart
          position={[0, -0.09, cow ? 0.31 : 0.235]}
          scale={
            cow
              ? [0.28, 0.17, 0.23]
              : [0.18, 0.135, 0.17]
          }
          color={cow ? "#b98575" : "#a57355"}
        />

        <AnimalPart
          position={[0, -0.035, cow ? 0.51 : 0.38]}
          scale={[0.095, 0.062, 0.045]}
          color="#382923"
        />

        {[-1, 1].map(side => (
          <group key={side}>
            <AnimalPart
              position={[
                side * (cow ? 0.18 : 0.13),
                0.065,
                cow ? 0.316 : 0.235
              ]}
              scale={[0.047, 0.055, 0.038]}
              color="#171715"
            />

            <AnimalPart
              shape={cat ? "cone" : "sphere"}
              position={[
                side * 0.25,
                cat ? 0.27 : 0.14,
                0
              ]}
              scale={
                cat
                  ? [0.12, 0.24, 0.1]
                  : [0.18, 0.1, 0.11]
              }
              rotation={[0, 0, side * 0.38]}
              color={type.color}
            />

            {(cow || goat) && (
              <AnimalPart
                shape="cone"
                position={[side * 0.224, 0.34, -0.03]}
                scale={[0.075, 0.33, 0.075]}
                rotation={[-0.3, 0, -side * 0.32]}
                color="#c3b19a"
              />
            )}
          </group>
        ))}

        {goat && (
          <AnimalPart
            shape="cone"
            position={[0, -0.32, 0.18]}
            rotation={[Math.PI, 0, 0]}
            scale={[0.115, 0.29, 0.12]}
            color="#ded3be"
          />
        )}
      </group>

      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ].map(([side, end], index) => (
        <group
          key={index}
          ref={el => {
            legs.current[index] = el;
          }}
          position={[
            side * (cow ? 0.3 : 0.205),
            legLength + 0.1,
            end * (cow ? 0.57 : 0.4)
          ]}
        >
          <AnimalPart
            shape="cylinder"
            position={[0, -legLength / 2, 0]}
            scale={[
              cow ? 0.103 : 0.069,
              legLength,
              cow ? 0.103 : 0.069
            ]}
            color={type.color}
          />

          <AnimalPart
            position={[0, -legLength, 0.025]}
            scale={[0.105, 0.09, 0.14]}
            color="#483a30"
          />
        </group>
      ))}

      <group
        ref={tail}
        position={[
          0,
          legLength + 0.35,
          cow ? -0.8 : -0.58
        ]}
      >
        <AnimalPart
          shape="cylinder"
          position={[
            0,
            cat || dog ? 0.18 : -0.24,
            -0.16
          ]}
          rotation={[
            cat || dog ? -0.75 : 0.35,
            0,
            0
          ]}
          scale={[0.055, 0.65, 0.055]}
          color={type.color}
        />
      </group>
    </group>
  );
}
