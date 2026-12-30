import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";

import { g } from "../game";

import {
  NPC_TYPES,
  SKIN_COLORS,
  cityRandom
} from "./CityConfig";

import {
  CITY_GEOMETRY,
  cityMaterial
} from "./CityMaterials";

function Part({
  position = [0, 0, 0],
  scale = [1, 1, 1],
  rotation = [0, 0, 0],
  color,
  shape = "box"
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

function Accessories({ type }) {
  switch (type) {
    case "office":
      return (
        <>
          <Part
            position={[0, 1.23, 0.185]}
            scale={[0.085, 0.44, 0.045]}
            color="#842d30"
          />

          <Part
            position={[0.39, 0.71, 0]}
            scale={[0.26, 0.35, 0.42]}
            color="#573b2d"
          />
        </>
      );

    case "student":
      return (
        <Part
          position={[0, 1.16, -0.245]}
          scale={[0.46, 0.58, 0.23]}
          color="#324678"
        />
      );

    case "police":
      return (
        <>
          <Part
            shape="cylinder"
            position={[0, 1.87, 0]}
            scale={[0.25, 0.15, 0.25]}
            color="#8a714b"
          />

          <Part
            position={[0, 1.82, 0.19]}
            scale={[0.34, 0.04, 0.23]}
            color="#473a27"
          />

          <Part
            position={[0, 0.96, 0]}
            scale={[0.51, 0.1, 0.37]}
            color="#432f24"
          />
        </>
      );

    case "saree":
      return (
        <>
          <Part
            shape="cylinder"
            position={[0, 0.59, 0]}
            scale={[0.3, 0.95, 0.25]}
            color="#ba2550"
          />

          <Part
            position={[0, 1.23, 0.207]}
            scale={[0.17, 0.78, 0.08]}
            rotation={[0, 0, -0.5]}
            color="#f3a344"
          />

          <Part
            shape="sphere"
            position={[0, 1.65, -0.2]}
            scale={[0.17, 0.17, 0.17]}
            color="#201a16"
          />
        </>
      );

    case "delivery":
      return (
        <>
          <Part
            position={[0, 1.23, -0.34]}
            scale={[0.55, 0.64, 0.38]}
            color="#e34324"
          />

          <Part
            position={[0, 1.25, -0.54]}
            scale={[0.46, 0.1, 0.025]}
            color="#ffdb9f"
          />

          <Part
            shape="sphere"
            position={[0, 1.78, 0]}
            scale={[0.245, 0.18, 0.25]}
            color="#e74926"
          />
        </>
      );

    case "worker":
      return (
        <>
          <Part
            shape="sphere"
            position={[0, 1.82, 0]}
            scale={[0.27, 0.16, 0.27]}
            color="#ffbe16"
          />

          <Part
            position={[0, 1.16, 0.195]}
            scale={[0.48, 0.07, 0.035]}
            color="#e8f1b9"
          />
        </>
      );

    case "dabbawala":
      return (
        <>
          <Part
            position={[0, 1.88, 0]}
            scale={[0.44, 0.15, 0.32]}
            color="#fffdf0"
          />

          {[-1, 1].map(side => (
            <group
              key={side}
              position={[side * 0.41, 0.74, 0]}
            >
              {[0, 1, 2].map(index => (
                <Part
                  key={index}
                  shape="cylinder"
                  position={[0, index * 0.133, 0]}
                  scale={[0.14, 0.12, 0.14]}
                  color="#a4b1b3"
                />
              ))}
            </group>
          ))}
        </>
      );

    case "vendor":
      return (
        <Part
          position={[0, 1.19, 0.2]}
          scale={[0.43, 0.65, 0.05]}
          color="#e5d6b5"
        />
      );

    case "jogger":
      return (
        <Part
          shape="cylinder"
          position={[0, 1.76, 0]}
          scale={[0.235, 0.07, 0.235]}
          color="#f2efe5"
        />
      );

    case "shopkeeper":
      return (
        <Part
          position={[0, 1.08, 0.192]}
          scale={[0.42, 0.42, 0.04]}
          color="#504437"
        />
      );

    default:
      return null;
  }
}

export default function NPC({
  id,
  x,
  z,
  horizontal = false,
  animationDistance = 55
}) {
  const root = useRef();
  const torso = useRef();
  const head = useRef();

  const leftLeg = useRef();
  const rightLeg = useRef();

  const leftArm = useRef();
  const rightArm = useRef();

  const reaction = useRef(0);
  const lastHorn = useRef(false);

  const type = NPC_TYPES[id % NPC_TYPES.length];

  const skin = SKIN_COLORS[
    Math.floor(cityRandom(id + 54) * SKIN_COLORS.length)
  ];

  const phase = cityRandom(id * 17) * Math.PI * 2;

  const height = 0.9 + cityRandom(id + 10) * 0.18;

  useFrame((_, delta) => {
    if (!root.current) return;

    const dt = Math.min(delta, 0.05);

    const t = g.clock;

    const walkPhase = t * type.speed * 0.145 + phase;

    const travel = Math.sin(walkPhase) * 6;

    const px = horizontal ? x + travel : x;
    const pz = horizontal ? z : z + travel;

    const distance = Math.hypot(
      px - g.x,
      pz - g.z
    );

    root.current.visible = distance < animationDistance + 14;

    if (!root.current.visible) return;

    const walkingDirection = Math.cos(walkPhase) >= 0 ? 1 : -1;

    root.current.position.set(px, 0.13, pz);

    root.current.rotation.y = horizontal
      ? walkingDirection * Math.PI / 2
      : walkingDirection === 1
        ? 0
        : Math.PI;

    if (
      g.horn > 0.4 &&
      !lastHorn.current &&
      distance < 14
    ) {
      reaction.current = 1.2;
    }

    lastHorn.current = g.horn > 0.4;

    if (g.screen !== "play") return;

    reaction.current = Math.max(
      0,
      reaction.current - dt
    );

    if (distance > animationDistance) return;

    const stride =
      Math.sin(t * type.speed * 5.3 + phase) *
      Math.abs(Math.cos(walkPhase));

    leftLeg.current.rotation.x = stride * 0.49;
    rightLeg.current.rotation.x = -stride * 0.49;

    leftArm.current.rotation.x = -stride * 0.38;
    rightArm.current.rotation.x = stride * 0.38;

    torso.current.position.y = Math.abs(stride) * 0.027;

    if (reaction.current > 0) {
      head.current.rotation.y = Math.sin(t * 6) * 0.6;

      rightArm.current.rotation.z =
        -1.3 + Math.sin(t * 11) * 0.32;
    } else {
      head.current.rotation.y =
        Math.sin(t * 0.9 + phase) * 0.1;

      rightArm.current.rotation.z = -0.08;
    }
  });

  return (
    <group
      ref={root}
      position={[x, 0.13, z]}
      scale={height}
    >
      <group ref={torso}>
        <Part
          shape="sphere"
          position={[0, 1.19, 0]}
          scale={[0.27, 0.38, 0.19]}
          color={type.shirt}
        />

        <Part
          position={[0, 1.03, 0]}
          scale={[0.46, 0.34, 0.33]}
          color={type.shirt}
        />

        <Part
          shape="cylinder"
          position={[0, 1.48, 0]}
          scale={[0.105, 0.18, 0.105]}
          color={skin}
        />

        <group ref={head} position={[0, 1.67, 0]}>
          <Part
            shape="sphere"
            scale={[0.215, 0.25, 0.205]}
            color={skin}
          />

          <Part
            shape="sphere"
            position={[0, 0.115, -0.035]}
            scale={[0.223, 0.15, 0.216]}
            color="#241c18"
          />

          {[-1, 1].map(side => (
            <Part
              key={side}
              shape="sphere"
              position={[side * 0.075, 0.018, 0.185]}
              scale={[0.023, 0.022, 0.018]}
              color="#241910"
            />
          ))}
        </group>

        <group ref={leftArm} position={[-0.295, 1.4, 0]}>
          <Part
            position={[0, -0.19, 0]}
            scale={[0.145, 0.37, 0.17]}
            color={type.shirt}
          />

          <Part
            position={[0, -0.46, 0]}
            scale={[0.115, 0.29, 0.135]}
            color={skin}
          />
        </group>

        <group ref={rightArm} position={[0.295, 1.4, 0]}>
          <Part
            position={[0, -0.19, 0]}
            scale={[0.145, 0.37, 0.17]}
            color={type.shirt}
          />

          <Part
            position={[0, -0.46, 0]}
            scale={[0.115, 0.29, 0.135]}
            color={skin}
          />
        </group>

        <Accessories type={type.name} />
      </group>

      {[-1, 1].map(side => (
        <group
          key={side}
          ref={side < 0 ? leftLeg : rightLeg}
          position={[side * 0.128, 0.92, 0]}
        >
          <Part
            position={[0, -0.41, 0]}
            scale={[0.18, 0.81, 0.22]}
            color={type.pants}
          />

          <Part
            position={[0, -0.84, 0.045]}
            scale={[0.19, 0.135, 0.32]}
            color="#352c25"
          />
        </group>
      ))}
    </group>
  );
}
