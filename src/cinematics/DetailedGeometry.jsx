import React, {
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";

import RoadDetails from "./RoadDeatils";

import * as THREE from "three";

import {
  useFrame,
  useThree
} from "@react-three/fiber";

import { g, BLOCK } from "../game";

import {
  applyCinematicSurfaceDetails,
  createPBRMaterials
} from "./PBRTextures";

function Instances({
  transforms,
  geometry,
  material
}) {
  const mesh = useRef();

  useLayoutEffect(() => {
    if (!mesh.current) return;

    const temp = new THREE.Object3D();

    transforms.forEach((item, index) => {
      temp.position.set(...item.p);

      temp.scale.set(...item.s);

      temp.rotation.set(
        ...(item.r || [0, 0, 0])
      );

      temp.updateMatrix();

      mesh.current.setMatrixAt(
        index,
        temp.matrix
      );
    });

    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();

  }, [transforms]);

  if (!transforms.length) return null;

  return (
    <instancedMesh
      ref={mesh}
      args={[
        geometry,
        material,
        transforms.length
      ]}
      receiveShadow
      dispose={null}
    />
  );
}

function generateStreetGeometry(cx, cz, preset) {
  const result = {
    concrete: [],
    yellow: [],
    black: [],
    drainage: [],
    metal: [],
    studs: [],
    bollards: [],
    reflective: []
  };

  const radius = preset.geometryRadius;

  for (let i = -radius; i <= radius; i++) {
    for (let j = -radius; j <= radius; j++) {
      const x = (cx + i) * BLOCK;
      const z = (cz + j) * BLOCK;

      const nearby = Math.abs(i) + Math.abs(j) <= 2;

      for (const side of [-1, 1]) {
        for (const horizontal of [true, false]) {
          for (let k = 0; k < 24; k++) {
            const along = 12 + k * 2;

            // Preserve entrances to courtyard shortcuts.
            if (along > 30 && along < 42) continue;

            const px = horizontal
              ? x + along
              : x + side * 9.92;

            const pz = horizontal
              ? z + side * 9.92
              : z + along;

            const rotation = horizontal
              ? [0, 0, 0]
              : [0, Math.PI / 2, 0];

            const material =
              k % 2 === 0 ? "yellow" : "black";

            result[material].push({
              p: [px, 0.105, pz],
              s: [1.965, 0.21, 0.29],
              r: rotation
            });

            result.concrete.push({
              p: [
                horizontal ? px : px + side * 0.32,
                0.079,
                horizontal ? pz + side * 0.32 : pz
              ],
              s: [1.965, 0.155, 0.38],
              r: rotation
            });

            if (
              preset.roadStuds &&
              nearby &&
              k % 3 === 0
            ) {
              result.studs.push({
                p: [
                  horizontal
                    ? px
                    : x + side * 8.5,

                  0.028,

                  horizontal
                    ? z + side * 8.5
                    : pz
                ],

                s: [0.13, 0.052, 0.19],
                r: rotation
              });
            }

            if (
              preset.drainage &&
              nearby &&
              k % 8 === 2
            ) {
              const dx = horizontal
                ? px
                : x + side * 9.38;

              const dz = horizontal
                ? z + side * 9.38
                : pz;

              result.drainage.push({
                p: [dx, 0.023, dz],
                s: [1.28, 0.042, 0.51],
                r: rotation
              });

              for (let bar = 0; bar < 8; bar++) {
                const offset = -0.51 + bar * 0.145;

                result.metal.push({
                  p: [
                    horizontal
                      ? dx + offset
                      : dx,

                    0.054,

                    horizontal
                      ? dz
                      : dz + offset
                  ],

                  s: [0.055, 0.04, 0.43],
                  r: rotation
                });
              }
            }
          }
        }
      }

      if (nearby) {
        for (const side of [-1, 1]) {
          result.bollards.push({
            p: [
              x + side * 10.45,
              0.46,
              z + 12.8
            ],

            s: [0.105, 0.92, 0.105]
          });

          result.reflective.push({
            p: [
              x + side * 10.45,
              0.76,
              z + 12.8
            ],

            s: [0.11, 0.15, 0.11]
          });
        }
      }
    }
  }

  return result;
}

function RegistrationPlate() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 128;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#f3c834";
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = "#24251e";
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 502, 118);

    ctx.fillStyle = "#20231d";
    ctx.font = "900 65px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
      "MH 01 AB 0727",
      256,
      65,
      475
    );

    const map = new THREE.CanvasTexture(canvas);

    map.colorSpace = THREE.SRGBColorSpace;

    return map;
  }, []);

  useLayoutEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return (
    <mesh position={[0, 0.55, 1.485]}>
      <planeGeometry args={[0.66, 0.165]} />

      <meshStandardMaterial
        map={texture}
        roughness={0.43}
        metalness={0.12}
      />
    </mesh>
  );
}

function AutoDetails({ materials }) {
  const root = useRef();
  const shell = useRef();
  const brake = useRef();

  useFrame(() => {
    if (!root.current) return;

    root.current.position.set(
      g.x,
      0,
      g.z
    );


    root.current.rotation.y = -g.a;

    shell.current.position.y = g.bounce;
    shell.current.rotation.z = g.roll;

    const braking =
      g.keys.KeyS ||
      g.keys.ArrowDown ||
      g.keys.Space;

    brake.current.emissiveIntensity = braking
      ? 4.5
      : 0.48;
  });

  return (
    <group ref={root}>
      <group ref={shell}>
        <RegistrationPlate />

        {/* Chrome rear bumper */}

        <mesh
          position={[0, 0.35, 1.52]}
          rotation={[0, 0, Math.PI / 2]}
          material={materials.chrome}
        >
          <cylinderGeometry
            args={[0.038, 0.038, 1.81, 20]}
          />
        </mesh>

        {/* Engine ventilation */}

        {Array.from({ length: 6 }, (_, i) => (
          <mesh
            key={i}
            position={[
              -0.35 + i * 0.14,
              1.095,
              1.447
            ]}
            material={materials.darkMetal}
          >
            <boxGeometry
              args={[0.085, 0.115, 0.025]}
            />
          </mesh>
        ))}

        {/* Brake light strip */}

        <mesh position={[0, 0.91, 1.482]}>
          <boxGeometry
            args={[0.88, 0.055, 0.025]}
          />

          <meshStandardMaterial
            ref={brake}
            color="#bb2014"
            emissive="#ff1d13"
            emissiveIntensity={0.48}
            roughness={0.19}
          />
        </mesh>

        {[-1, 1].map(side => (
          <group key={side}>
            {/* Vertical protection rail */}

            <mesh
              position={[
                side * 0.831,
                0.78,
                1.486
              ]}
              material={materials.chrome}
            >
              <cylinderGeometry
                args={[0.024, 0.024, 0.84, 16]}
              />
            </mesh>

            {/* Rubber mud flap */}

            <mesh
              position={[
                side * 0.77,
                0.24,
                1.28
              ]}
              material={materials.rubber}
            >
              <boxGeometry
                args={[0.32, 0.37, 0.04]}
              />
            </mesh>

            {/* Small rear reflector */}

            <mesh
              position={[
                side * 0.655,
                0.59,
                1.46
              ]}
            >
              <circleGeometry args={[0.065, 20]} />

              <meshStandardMaterial
                color="#e45622"
                emissive="#ff4518"
                emissiveIntensity={1.35}
                roughness={0.2}
              />
            </mesh>

            {/* Side chrome strip */}

            <mesh
              position={[
                side * 0.91,
                1.015,
                0.66
              ]}
              rotation={[Math.PI / 2, 0, 0]}
              material={materials.chrome}
            >
              <cylinderGeometry
                args={[0.018, 0.018, 1.35, 12]}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export default function DetailedGeometry({
  preset,
  weather
}) {
  const { scene } = useThree();
  const [center, setCenter] = useState([0, 0]);

  const previous = useRef("");
  const surfaceTick = useRef(0);

  const materials = useMemo(
    () => createPBRMaterials(
      preset.textureSize,
      weather === "rain"
    ),
    [preset.textureSize, weather]
  );

  const geometry = useMemo(() => ({
    box: new THREE.BoxGeometry(1, 1, 1),

    cylinder: new THREE.CylinderGeometry(
      1,
      1,
      1,
      12
    )
  }), []);

  useLayoutEffect(() => {
    return () => {
      materials.dispose();
    };
  }, [materials]);

  useLayoutEffect(() => {
    return () => {
      geometry.box.dispose();
      geometry.cylinder.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    surfaceTick.current += delta;

    if (surfaceTick.current >= 0.5) {
      surfaceTick.current = 0;

      applyCinematicSurfaceDetails(
        scene,
        materials
      );
    }

    const cx = Math.floor(g.x / BLOCK);
    const cz = Math.floor(g.z / BLOCK);

    const key = `${cx}:${cz}`;

    if (previous.current !== key) {
      previous.current = key;
      setCenter([cx, cz]);
    }
  });

  const streets = useMemo(
    () => generateStreetGeometry(
      center[0],
      center[1],
      preset
    ),
    [center[0], center[1], preset]
  );

  return (
    <>
      {preset.streetDetails && (
        <group>
          <Instances
            transforms={streets.concrete}
            geometry={geometry.box}
            material={materials.concrete}
          />

          <Instances
            transforms={streets.yellow}
            geometry={geometry.box}
            material={materials.yellow}
          />

          <Instances
            transforms={streets.black}
            geometry={geometry.box}
            material={materials.black}
          />

          <Instances
            transforms={streets.drainage}
            geometry={geometry.box}
            material={materials.darkMetal}
          />

          <Instances
            transforms={streets.metal}
            geometry={geometry.box}
            material={materials.metal}
          />

          <Instances
            transforms={streets.studs}
            geometry={geometry.box}
            material={materials.roadStud}
          />

          <Instances
            transforms={streets.bollards}
            geometry={geometry.cylinder}
            material={materials.black}
          />

          <Instances
            transforms={streets.reflective}
            geometry={geometry.cylinder}
            material={materials.yellow}
          />
        </group>
      )}

      {preset.vehicleDetails && (
        <AutoDetails materials={materials} />
      )}

      {preset.extraGeometry && (
        <RoadDetails
          preset={preset}
          weather={weather}
        />
      )}
    </>
  );
}