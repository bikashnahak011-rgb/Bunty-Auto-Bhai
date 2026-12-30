import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { g } from "./game";
import { Box, Cylinder } from "./world.jsx";
import MumbaiVehicle from "./city/MumbaiVehicles";
import {
  InstancedTraffic
} from "./city/GeometryInstancing";

import {
  MUMBAI_VEHICLES
} from "./city/CityConfig";


function Panel({
  p,
  s,
  color,
  radius = 0.08,
  metal = 0.2
}) {
  return (
    <RoundedBox
      position={p}
      args={s}
      radius={radius}
      smoothness={3}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        metalness={metal}
        roughness={0.38}
      />
    </RoundedBox>
  );
}

function Wheel({ p, index, front = false }) {
  const suspension = useRef();
  const steering = useRef();
  const spin = useRef();

  useFrame(() => {
    suspension.current.position.y = p[1] + g.suspension[index];
    steering.current.rotation.y = front ? -g.steer * 0.4 : 0;
    spin.current.rotation.x = -g.wheel;
  });

  return (
    <group ref={suspension} position={p}>
      <group ref={steering}>
        <group ref={spin}>
          <Cylinder
            p={[0, 0, 0]}
            radius={0.34}
            height={0.23}
            r={[0, 0, Math.PI / 2]}
            c="#171b1b"
            segments={24}
          />

          <Cylinder
            p={[0, 0, 0]}
            radius={0.2}
            height={0.245}
            r={[0, 0, Math.PI / 2]}
            c="#b6b8b0"
          />

          {[-1, 1].map(side => (
            <Box
              key={side}
              p={[side * 0.127, 0, 0]}
              s={[0.018, 0.085, 0.33]}
              c="#505854"
            />
          ))}
        </group>
      </group>
    </group>
  );
}

function Person({ passenger = false }) {
  const head = useRef();

  useFrame(() => {
    head.current.rotation.z = g.roll * -1.6;
    head.current.rotation.y =
      -g.steer * 0.23 +
      (passenger ? Math.sin(g.clock * 1.5) * 0.15 : 0);
  });

  return (
    <group
      position={passenger ? [0.25, 0.85, 0.66] : [0, 0.8, -0.38]}
    >
      <mesh position={[0, 0.38, 0]} scale={[0.78, 1.02, 0.52]}>
        <sphereGeometry args={[0.34, 28, 20]} />
        <meshStandardMaterial
          color={passenger ? "#b54437" : "#66acb0"}
          roughness={0.72}
        />
      </mesh>

      {[-1, 1].map(side => (
        <mesh
          key={side}
          position={[side * 0.29, 0.38, -0.03]}
          rotation={[0.18, 0, side * -0.32]}
          scale={[1, 1.2, 1]}
        >
          <capsuleGeometry args={[0.065, 0.42, 5, 12]} />
          <meshStandardMaterial
            color={passenger ? "#b54437" : "#66acb0"}
            roughness={0.68}
          />
        </mesh>
      ))}

      <group ref={head} position={[0, 0.92, 0]}>
        <mesh castShadow scale={[1, 1.08, 0.92]}>
          <sphereGeometry args={[0.225, 28, 20]} />
          <meshStandardMaterial color="#b97952" roughness={0.78} />
        </mesh>

        <mesh position={[0, 0.105, -0.015]} scale={[1.03, 0.62, 0.98]}>
          <sphereGeometry args={[0.235, 24, 16]} />
          <meshStandardMaterial color="#241d1a" roughness={1} />
        </mesh>

        {[-1, 1].map(side => (
          <mesh
            key={side}
            position={[side * 0.086, 0.015, -0.206]}
          >
            <sphereGeometry args={[0.018, 12, 8]} />
            <meshBasicMaterial color="#171515" />
          </mesh>
        ))}

        <mesh position={[0, -0.005, -0.228]} scale={[0.55, 0.7, 0.55]}>
          <sphereGeometry args={[0.042, 16, 12]} />
          <meshStandardMaterial color="#925b40" roughness={0.72} />
        </mesh>

        {!passenger && (
          <>
            <mesh position={[0, -0.07, -0.225]} scale={[1.15, 0.25, 0.35]}>
              <sphereGeometry args={[0.07, 16, 10]} />
              <meshStandardMaterial color="#241d1a" roughness={1} />
            </mesh>

            <mesh position={[0, 0.235, 0]} rotation={[0, 0, 0]}>
              <sphereGeometry args={[0.255, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#ffc21a" roughness={0.55} />
            </mesh>

            <mesh position={[0, 0.218, -0.17]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.035, 24]} />
              <meshStandardMaterial color="#ffc21a" roughness={0.55} />
            </mesh>
          </>
        )}
      </group>

      {!passenger && (
        <>
          <mesh position={[-0.32, 0.34, -0.28]} rotation={[0.55, 0.2, -0.18]}>
            <capsuleGeometry args={[0.065, 0.34, 5, 12]} />
            <meshStandardMaterial color="#b97952" roughness={0.72} />
          </mesh>
          <mesh position={[0.32, 0.34, -0.28]} rotation={[0.55, -0.2, 0.18]}>
            <capsuleGeometry args={[0.065, 0.34, 5, 12]} />
            <meshStandardMaterial color="#b97952" roughness={0.72} />
          </mesh>
        </>
      )}
    </group>
  );
}

function RearLights() {
  const brake = useRef();
  const left = useRef();
  const right = useRef();

  useFrame(() => {
    const braking = g.keys.KeyS || g.keys.ArrowDown || g.keys.Space;
    const flash = Math.floor(g.clock * 3.5) % 2;

    brake.current.color.set(braking ? "#ff1919" : "#7c1111");
    left.current.color.set(
      g.steer < -0.25 && flash ? "#ffbc16" : "#814c0c"
    );
    right.current.color.set(
      g.steer > 0.25 && flash ? "#ffbc16" : "#814c0c"
    );
  });

  return (
    <>
      <mesh position={[0, 0.9, 1.445]}>
        <boxGeometry args={[0.92, 0.115, 0.055]} />
        <meshBasicMaterial ref={brake} />
      </mesh>

      {[-1, 1].map(side => (
        <mesh key={side} position={[side * 0.68, 0.86, 1.445]}>
          <boxGeometry args={[0.21, 0.22, 0.055]} />
          <meshBasicMaterial ref={side < 0 ? left : right} />
        </mesh>
      ))}
    </>
  );
}

function Headlamp({ side }) {
  const light = useRef();
  const target = useRef();

  useFrame(() => {
    light.current.target = target.current;
    light.current.intensity =
      g.weather === "rain" ? 48 : 0;
  });

  return (
    <>
      <mesh position={[side * 0.36, 0.78, -1.44]}>
        <sphereGeometry args={[0.128, 16, 12]} />
        <meshStandardMaterial
          color="#fff2c0"
          emissive="#fff1a4"
          emissiveIntensity={1.2}
        />
      </mesh>

      <spotLight
        ref={light}
        position={[side * 0.36, 0.82, -1.45]}
        color="#ffe4ac"
        distance={32}
        angle={0.46}
        penumbra={0.65}
      />

      <object3D ref={target} position={[side * 1.6, 0, -14]} />
    </>
  );
}

export function Player() {
  const root = useRef();
  const shell = useRef();
  const passenger = useRef();
  const cargo = useRef();
  const boost = useRef();

  useFrame(() => {
    root.current.position.set(g.x, 0, g.z);
    root.current.rotation.y = -g.a;

    shell.current.position.y = g.bounce;
    shell.current.rotation.z = g.roll;

    passenger.current.visible = g.stage === "delivery";
    cargo.current.visible = g.stage === "delivery";

    cargo.current.rotation.z = g.cargoSwing * 0.35;
    cargo.current.position.x = -0.38 + g.cargoSwing * 0.1;

    boost.current.visible = g.boost;
    boost.current.scale.z = 0.8 + Math.random() * 0.5;
  });

  return (
    <group ref={root}>
      <Wheel p={[0, 0.35, -1.12]} index={0} front />
      <Wheel p={[-0.78, 0.35, 0.91]} index={1} />
      <Wheel p={[0.78, 0.35, 0.91]} index={2} />

      <group ref={shell}>
        <Panel
          p={[0, 0.48, 0.05]}
          s={[1.72, 0.34, 2.58]}
          color="#26302e"
          radius={0.16}
        />

        <Panel
          p={[0, 0.83, 0.78]}
          s={[1.76, 0.74, 1.26]}
          color="#087e4b"
          radius={0.23}
        />

        <Panel
          p={[0, 0.83, -0.92]}
          s={[1.52, 0.68, 1.02]}
          color="#07874e"
          radius={0.26}
        />

        <Panel
          p={[0, 1.15, -1.22]}
          s={[1.42, 0.32, 0.58]}
          color="#ffc21a"
          radius={0.16
          }
        />

        <Panel
          p={[0, 2.18, 0.03]}
          s={[1.94, 0.24, 2.82]}
          color="#ffbd0c"
          radius={0.18}
        />

        <Panel
          p={[0, 2.04, 0.03]}
          s={[1.88, 0.11, 2.76]}
          color="#34372f"
          radius={0.055
          }
        />

        {[-1, 1].map(side => (
          <group key={side}>
            <Cylinder
              p={[side * 0.88, 1.61, -1.17]}
              radius={0.055}
              height={1.12}
              r={[0.12, 0, 0]}
              c="#ffc21a"
              segments={12}
            />

            <Cylinder
              p={[side * 0.88, 1.61, 1.28]}
              radius={0.055}
              height={1.12}
              r={[-0.12, 0, 0]}
              c="#ffc21a"
              segments={12}
            />

            <Panel
              p={[side * 0.91, 1.42, 0.08]}
              s={[0.12, 0.82, 1.96]}
              color="#07884f"
              radius={0.06}
            />

            <Box
              p={[side * 0.92, 0.38, -0.05]}
              s={[0.23, 0.09, 1.15]}
              c="#757c76"
              metal={0.7}
            />

            <Box
              p={[side * 0.91, 1.48, -0.98]}
              s={[0.065, 0.07, 0.3]}
              c="#292d2c"
            />

            <mesh
              position={[side * 0.925, 1.55, 0.08]}
              rotation={[0, side * Math.PI / 2, 0]}
            >
              <planeGeometry args={[1.52, 0.58]} />
              <meshPhysicalMaterial
                color="#6e9aa2"
                transparent
                opacity={0.38}
                roughness={0.08}
                metalness={0.12}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>

            <Panel
              p={[side * 0.96, 1.52, -1.08]}
              s={[0.2, 0.23, 0.08]}
              color="#9bafb4"
              radius={0.035}
            />

            <Headlamp side={side} />
          </group>
        ))}

        <mesh position={[0, 1.56, -1.22]} rotation={[0.18, 0, 0]}>
          <planeGeometry args={[1.42, 0.64]} />
          <meshPhysicalMaterial
            color="#9ab7bb"
            transparent
            opacity={0.42}
            roughness={0.09}
            metalness={0.15}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        <Panel
          p={[0, 1.64, 1.31]}
          s={[1.64, 0.69, 0.22]}
          color="#d69b18"
          radius={0.1}
        />

        <Panel
          p={[0, 1.65, 1.43]}
          s={[1.28, 0.46, 0.06]}
          color="#263f40"
          radius={0.03}
        />

        <Panel
          p={[0, 0.97, 0.6]}
          s={[1.47, 0.18, 0.61]}
          color="#392e26"
        />

        <Panel
          p={[0, 0.83, -0.36]}
          s={[0.65, 0.17, 0.6]}
          color="#372d27"
        />

        <Box
          p={[0, 1.26, -0.79]}
          s={[0.7, 0.055, 0.065]}
          c="#202523"
          metal={0.5}
        />

        <Person />

        <group ref={passenger}>
          <Person passenger />
        </group>

        <group ref={cargo} position={[-0.38, 1.2, 0.77]}>
          <Box s={[0.55, 0.48, 0.52]} c="#cd8d4f" />
          <Box s={[0.1, 0.49, 0.53]} c="#f1d098" />
        </group>

        <RearLights />

        <Box
          p={[0, 0.55, 1.45]}
          s={[0.61, 0.18, 0.035]}
          c="#f5ca36"
        />

        <Box
          p={[0, 0.35, 1.43]}
          s={[1.78, 0.1, 0.09]}
          c="#aeb5af"
          metal={0.85}
          rough={0.24}
        />
      </group>

      <group ref={boost} position={[0, 0.42, 1.45]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.22, 1.6, 12]} />
          <meshBasicMaterial
            color="#4deaff"
            transparent
            opacity={0.85}
          />
        </mesh>
      </group>

      {[-1, 1].map(side => (
        <mesh
          key={side}
          position={[side * 0.78, 0.35, 0.91]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <torusGeometry args={[0.39, 0.075, 10, 24]} />
          <meshStandardMaterial
            color="#313735"
            roughness={0.72}
            metalness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

const paint = [
  "#e8e0cf",
  "#ab4034",
  "#19778a",
  "#e2ad45",
  "#ece6d8",
  "#628097",
  "#9d385e"
];

function TrafficVehicle({ vehicle }) {
  const ref = useRef();

  const { type, id } = vehicle;
  const bus = type.name === "bus";
  const auto = type.name === "auto";
  const bike = type.name === "scooter" || type.name === "cycle";

  useFrame(() => {
    const t = vehicle;

    ref.current.position.set(t.x, 0, t.z);

    ref.current.rotation.y = t.horizontal
      ? -t.direction * Math.PI / 2
      : t.direction > 0 ? Math.PI : 0;

    ref.current.visible = Math.hypot(
      t.x - g.x,
      t.z - g.z
    ) < 125;
  });

  const color = paint[id % paint.length];

  return (
    <group ref={ref}>
      {bike ? (
        <>
          <Box
            p={[0, 0.61, 0]}
            s={[0.36, 0.35, 1.26]}
            c={color}
          />

          <Box
            p={[0, 1.07, 0]}
            s={[0.42, 0.65, 0.4]}
            c="#55689a"
          />

          <mesh position={[0, 1.59, 0]}>
            <sphereGeometry args={[0.235, 12, 10]} />
            <meshStandardMaterial color="#3c3834" />
          </mesh>

          {[-0.62, 0.62].map(z => (
            <Cylinder
              key={z}
              p={[0, 0.32, z]}
              radius={0.31}
              height={0.14}
              r={[0, 0, Math.PI / 2]}
              c="#212524"
            />
          ))}
        </>
      ) : (
        <>
          <Box
            p={[0, 0.77, 0]}
            s={[type.w, 0.82, type.l]}
            c={auto ? "#158a51" : color}
            metal={0.3}
          />

          <Box
            p={[0, bus ? 1.91 : 1.41, 0.1]}
            s={[
              type.w * 0.91,
              bus ? 1.55 : 0.64,
              type.l * (bus ? 0.94 : 0.62)
            ]}
            c="#385463"
            metal={0.15}
          />

          <Box
            p={[0, bus ? 2.82 : 1.8, 0.1]}
            s={[
              type.w * 0.96,
              0.18,
              type.l * (bus ? 0.97 : 0.67)
            ]}
            c={auto ? "#ffc314" : color}
          />

          {[-1, 1].map(side =>
            [-1, 1].map(end => (
              <Cylinder
                key={`${side}:${end}`}
                p={[
                  side * type.w * 0.46,
                  0.35,
                  end * type.l * 0.32
                ]}
                radius={0.34}
                height={0.2}
                r={[0, 0, Math.PI / 2]}
                c="#202626"
              />
            ))
          )}

          {[-1, 1].map(side => (
            <Box
              key={side}
              p={[
                side * type.w * 0.32,
                0.85,
                -type.l / 2 - 0.02
              ]}
              s={[0.31, 0.16, 0.04]}
              c="#fff3c0"
              glow="#bdab64"
            />
          ))}
        </>
      )}
    </group>
  );
}

const mumbaiVehicleNames = new Set(
  MUMBAI_VEHICLES.map(vehicle => vehicle.name)
);

export function Traffic({ vehicles }) {
  return <InstancedTraffic vehicles={vehicles} />;
}

