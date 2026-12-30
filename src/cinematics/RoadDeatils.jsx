import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";

import * as THREE from "three";

import {
  useFrame
} from "@react-three/fiber";

import {
  BLOCK,
  g
} from "../game";

import {
  createArchitecturePBR
} from "./PBRTextures";

function Batch({
  items,
  geometry,
  material
}) {
  const ref = useRef();

  useLayoutEffect(() => {
    if (!ref.current) return;

    const temp = new THREE.Object3D();

    items.forEach((item, index) => {
      temp.position.set(...item.p);

      temp.scale.set(...item.s);

      temp.rotation.set(
        ...(item.r || [0, 0, 0])
      );

      temp.updateMatrix();

      ref.current.setMatrixAt(
        index,
        temp.matrix
      );
    });

    ref.current.instanceMatrix.needsUpdate =
      true;

    ref.current.computeBoundingSphere();
  }, [items]);

  if (!items.length) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[
        geometry,
        material,
        items.length
      ]}
      receiveShadow
      dispose={null}
    />
  );
}

function generateDetails(cx, cz, radius) {
  const covers = [];
  const rims = [];
  const slots = [];
  const slabs = [];
  const reflectors = [];

  for (let i = -radius; i <= radius; i++) {
    for (let j = -radius; j <= radius; j++) {
      const x = (cx + i) * BLOCK;
      const z = (cz + j) * BLOCK;

      const mx = x + 5.8;
      const mz = z + 29;

      covers.push({
        p: [mx, 0.017, mz],

        s: [0.55, 0.031, 0.55]
      });

      rims.push({
        p: [mx, 0.037, mz],

        s: [0.49, 0.49, 0.49],

        r: [-Math.PI / 2, 0, 0]
      });

      for (let k = -2; k <= 2; k++) {
        slots.push({
          p: [
            mx + k * 0.135,
            0.038,
            mz
          ],

          s: [0.052, 0.012, 0.55]
        });
      }

      for (let k = 0; k < 10; k++) {
        slabs.push({
          p: [
            x + 13 + k * 1.9,
            0.166,
            z + 11.25
          ],

          s: [1.86, 0.032, 2.12]
        });

        slabs.push({
          p: [
            x + 41.5 + k * 1.9,
            0.166,
            z + 60.75
          ],

          s: [1.86, 0.032, 2.12]
        });
      }

      for (let k = 0; k < 7; k++) {
        reflectors.push({
          p: [
            x,
            0.032,
            z + 15 + k * 7
          ],

          s: [0.125, 0.045, 0.17]
        });

        reflectors.push({
          p: [
            x + 15 + k * 7,
            0.032,
            z
          ],

          s: [0.17, 0.045, 0.125]
        });
      }
    }
  }

  return {
    covers,
    rims,
    slots,
    slabs,
    reflectors
  };
}

export default function RoadDetails({
  preset,
  weather
}) {
  const [center, setCenter] =
    useState([0, 0]);

  const previous = useRef("");

  const materials = useMemo(
    () => createArchitecturePBR(
      Math.min(256, preset.textureSize),
      weather === "rain"
    ),

    [preset.textureSize, weather]
  );

  const resources = useMemo(() => {
    const dark = new THREE.MeshStandardMaterial({
      color: "#171a1d",
      roughness: 0.65,
      metalness: 0.45
    });

    dark.userData.cinematicPBR = true;

    const reflector =
      new THREE.MeshStandardMaterial({
        color: "#fff5bf",
        emissive: "#ffcf62",
        emissiveIntensity:
          weather === "rain" ? 1.6 : 0.15,
        roughness: 0.23
      });

    reflector.userData.cinematicPBR = true;

    return {
      box: new THREE.BoxGeometry(1, 1, 1),

      cylinder: new THREE.CylinderGeometry(
        1,
        1,
        1,
        32
      ),

      rim: new THREE.TorusGeometry(
        1,
        0.036,
        8,
        32
      ),

      dark,
      reflector
    };
  }, [weather]);

  useEffect(() => {
    return () => materials.dispose();
  }, [materials]);

  useEffect(() => {
    return () => {
      Object.values(resources).forEach(
        resource => resource.dispose()
      );
    };
  }, [resources]);

  useFrame(() => {
    const x = Math.floor(g.x / BLOCK);
    const z = Math.floor(g.z / BLOCK);

    const key = `${x}:${z}`;

    if (key !== previous.current) {
      previous.current = key;

      setCenter([x, z]);
    }
  });

  const data = useMemo(
    () => generateDetails(
      center[0],
      center[1],
      preset.geometryRadius
    ),

    [center, preset.geometryRadius]
  );

  return (
    <group>
      <Batch
        items={data.covers}
        geometry={resources.cylinder}
        material={materials.steel}
      />

      <Batch
        items={data.rims}
        geometry={resources.rim}
        material={materials.steel}
      />

      <Batch
        items={data.slots}
        geometry={resources.box}
        material={resources.dark}
      />

      <Batch
        items={data.slabs}
        geometry={resources.box}
        material={materials.pavement}
      />

      <Batch
        items={data.reflectors}
        geometry={resources.box}
        material={resources.reflector}
      />
    </group>
  );
}
