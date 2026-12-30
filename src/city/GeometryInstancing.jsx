import React, {
  useLayoutEffect,
  useMemo,
  useRef
} from "react";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import {
  BLOCK,
  buildings,
  g
} from "../game";

import {
  NPC_TYPES,
  SKIN_COLORS,
  cityRandom
} from "./CityConfig";

import {
  CITY_GEOMETRY,
  cityMaterial
} from "./CityMaterials";

import {
  createPBRMaterials
} from "../cinematics/PBRTextures";

const paint = [
  "#e8e0cf",
  "#ab4034",
  "#19778a",
  "#e2ad45",
  "#ece6d8",
  "#628097",
  "#9d385e"
];

function setMatrix(mesh, index, matrix) {
  mesh.setMatrixAt(index, matrix);
  mesh.instanceMatrix.needsUpdate = true;
}

function setColor(mesh, index, color) {
  mesh.setColorAt(index, new THREE.Color(color));
  mesh.instanceColor.needsUpdate = true;
}

export function InstancedBuildings({ center, radius }) {
  const shell = useRef();
  const roof = useRef();

  const pbr = useMemo(
    () => createPBRMaterials(256),
    []
  );

  useLayoutEffect(() => {
    return () => pbr.dispose();
  }, [pbr]);

  const templates = useMemo(() => {
    const result = [];

    for (let i = -radius; i <= radius; i++) {
      for (let j = -radius; j <= radius; j++) {
        for (const building of buildings(
          center[0] + i,
          center[1] + j
        )) {
          result.push(building);
        }
      }
    }

    return result;
  }, [center[0], center[1], radius]);

  useLayoutEffect(() => {
    if (!shell.current || !roof.current) return;

    const object = new THREE.Object3D();
    const walls = [
      "#dfb895",
      "#d99870",
      "#9fbeb0",
      "#efcb8c",
      "#b2c4c5",
      "#dfaa9e",
      "#bca88d",
      "#e2d8bd"
    ];

    templates.forEach((building, index) => {
      object.position.set(
        building.x,
        building.h / 2,
        building.z
      );
      object.scale.set(
        building.w,
        building.h,
        building.d
      );
      object.rotation.set(0, 0, 0);
      object.updateMatrix();
      shell.current.setMatrixAt(index, object.matrix);

      object.position.set(
        building.x,
        building.h + 0.15,
        building.z
      );
      object.scale.set(
        building.w + 0.5,
        0.3,
        building.d + 0.5
      );
      object.updateMatrix();
      roof.current.setMatrixAt(index, object.matrix);

      const wall = walls[
        Math.floor(
          cityRandom(building.seed + 12) * walls.length
        )
      ];

      shell.current.setColorAt(
        index,
        new THREE.Color(wall)
      );
    });

    shell.current.instanceMatrix.needsUpdate = true;
    roof.current.instanceMatrix.needsUpdate = true;
    shell.current.instanceColor.needsUpdate = true;
  }, [templates]);

  return (
    <>
      <instancedMesh
        ref={shell}
        args={[
          CITY_GEOMETRY.box,
          pbr.concrete,
          templates.length
        ]}
        castShadow
        receiveShadow
      />

      <instancedMesh
        ref={roof}
        args={[
          CITY_GEOMETRY.box,
          pbr.metal,
          templates.length
        ]}
        castShadow
        receiveShadow
      />
    </>
  );
}

export function InstancedNPCPopulation({
  npcs,
  animationDistance
}) {
  const torso = useRef();
  const head = useRef();
  const pants = useRef();
  const arms = useRef();

  const count = npcs.length;
  const object = useMemo(() => new THREE.Object3D(), []);
  const rootMatrix = useMemo(() => new THREE.Matrix4(), []);

  useFrame(({ clock }) => {
    if (
      !torso.current ||
      !head.current ||
      !pants.current ||
      !arms.current
    ) {
      return;
    }

    const t = clock.elapsedTime;
    const hide = new THREE.Matrix4().makeScale(0, 0, 0);

    npcs.forEach((npc, index) => {
      const type = NPC_TYPES[
        npc.id % NPC_TYPES.length
      ];

      const skin = SKIN_COLORS[
        Math.floor(
          cityRandom(npc.id + 54) * SKIN_COLORS.length
        )
      ];

      const phase =
        cityRandom(npc.id * 17) * Math.PI * 2;
      const walkPhase =
        t * type.speed * 0.145 + phase;
      const travel = Math.sin(walkPhase) * 6;
      const horizontal = npc.horizontal;
      const px = horizontal
        ? npc.x + travel
        : npc.x;
      const pz = horizontal
        ? npc.z
        : npc.z + travel;
      const distance = Math.hypot(
        px - g.x,
        pz - g.z
      );

      if (distance > animationDistance + 14) {
        setMatrix(torso.current, index, hide);
        setMatrix(head.current, index, hide);
        setMatrix(pants.current, index, hide);
        setMatrix(arms.current, index, hide);
        return;
      }

      const height =
        0.9 + cityRandom(npc.id + 10) * 0.18;
      const direction =
        Math.cos(walkPhase) >= 0 ? 1 : -1;
      const rotation = horizontal
        ? direction * Math.PI / 2
        : direction > 0
          ? 0
          : Math.PI;
      const stride =
        Math.sin(t * type.speed * 5.3 + phase) *
        Math.abs(Math.cos(walkPhase));

      object.position.set(px, 0.13, pz);
      object.rotation.set(0, rotation, 0);
      object.scale.set(height, height, height);
      object.updateMatrix();
      rootMatrix.copy(object.matrix);

      object.position.set(
        0,
        1.03 + Math.abs(stride) * 0.027,
        0
      );
      object.rotation.set(0, 0, 0);
      object.scale.set(0.46, 0.34, 0.33);
      object.updateMatrix();
      setMatrix(
        torso.current,
        index,
        rootMatrix.clone().multiply(object.matrix)
      );

      object.position.set(0, 1.67, 0);
      object.rotation.set(0, 0, 0);
      object.scale.set(0.215, 0.25, 0.205);
      object.updateMatrix();
      setMatrix(
        head.current,
        index,
        rootMatrix.clone().multiply(object.matrix)
      );

      object.position.set(
        0,
        0.51,
        0
      );
      object.rotation.set(stride * 0.49, 0, 0);
      object.scale.set(0.18, 0.81, 0.22);
      object.updateMatrix();
      setMatrix(
        pants.current,
        index,
        rootMatrix.clone().multiply(object.matrix)
      );

      object.position.set(0, 1.21, 0);
      object.rotation.set(-stride * 0.38, 0, 0);
      object.scale.set(0.145, 0.37, 0.17);
      object.updateMatrix();
      setMatrix(
        arms.current,
        index,
        rootMatrix.clone().multiply(object.matrix)
      );

      setColor(torso.current, index, type.shirt);
      setColor(head.current, index, skin);
      setColor(pants.current, index, type.pants);
      setColor(arms.current, index, type.shirt);
    });
  });

  useLayoutEffect(() => {
    [torso, head, pants, arms].forEach(ref => {
      if (!ref.current) return;
      ref.current.instanceMatrix.setUsage(
        THREE.DynamicDrawUsage
      );
    });
  }, [count]);

  return (
    <>
      <instancedMesh
        ref={torso}
        args={[
          CITY_GEOMETRY.box,
          cityMaterial("#ffffff"),
          count
        ]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={head}
        args={[
          CITY_GEOMETRY.sphere,
          cityMaterial("#ffffff"),
          count
        ]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={pants}
        args={[
          CITY_GEOMETRY.box,
          cityMaterial("#ffffff"),
          count
        ]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={arms}
        args={[
          CITY_GEOMETRY.box,
          cityMaterial("#ffffff"),
          count
        ]}
        frustumCulled={false}
        castShadow
      />
    </>
  );
}

export function InstancedTraffic({ vehicles }) {
  const body = useRef();
  const cabin = useRef();
  const roof = useRef();
  const wheels = useRef();

  const count = vehicles.length;
  const object = useMemo(() => new THREE.Object3D(), []);
  const rootMatrix = useMemo(() => new THREE.Matrix4(), []);

  useFrame(() => {
    if (
      !body.current ||
      !cabin.current ||
      !roof.current ||
      !wheels.current
    ) {
      return;
    }

    const hide = new THREE.Matrix4().makeScale(0, 0, 0);

    vehicles.forEach((vehicle, index) => {
      const type = vehicle.type;
      const distance = Math.hypot(
        vehicle.x - g.x,
        vehicle.z - g.z
      );

      if (distance > 125) {
        [body, cabin, roof, wheels].forEach(ref => {
          setMatrix(ref.current, index, hide);
        });

        for (let wheel = 0; wheel < 4; wheel++) {
          setMatrix(
            wheels.current,
            index * 4 + wheel,
            hide
          );
        }

        return;
      }

      const rotation = vehicle.horizontal
        ? -vehicle.direction * Math.PI / 2
        : vehicle.direction > 0
          ? Math.PI
          : 0;

      object.position.set(
        vehicle.x,
        0,
        vehicle.z
      );
      object.rotation.set(0, rotation, 0);
      object.scale.set(1, 1, 1);
      object.updateMatrix();
      rootMatrix.copy(object.matrix);

      object.position.set(0, 0.77, 0);
      object.rotation.set(0, 0, 0);
      object.scale.set(type.w, 0.82, type.l);
      object.updateMatrix();
      setMatrix(
        body.current,
        index,
        rootMatrix.clone().multiply(object.matrix)
      );

      object.position.set(0, 1.41, 0.1);
      object.scale.set(
        type.w * 0.91,
        0.64,
        type.l * 0.62
      );
      object.updateMatrix();
      setMatrix(
        cabin.current,
        index,
        rootMatrix.clone().multiply(object.matrix)
      );

      object.position.set(0, 1.8, 0.1);
      object.scale.set(
        type.w * 0.96,
        0.18,
        type.l * 0.67
      );
      object.updateMatrix();
      setMatrix(
        roof.current,
        index,
        rootMatrix.clone().multiply(object.matrix)
      );

      for (let wheel = 0; wheel < 4; wheel++) {
        const side = wheel % 2 === 0 ? -1 : 1;
        const end = wheel < 2 ? -1 : 1;

        object.position.set(
          side * type.w * 0.46,
          0.35,
          end * type.l * 0.32
        );
        object.rotation.set(0, 0, Math.PI / 2);
        object.scale.set(0.34, 0.2, 0.34);
        object.updateMatrix();

        setMatrix(
          wheels.current,
          index * 4 + wheel,
          rootMatrix.clone().multiply(object.matrix)
        );
      }

      const color = type.name === "auto"
        ? "#158a51"
        : paint[vehicle.id % paint.length];

      setColor(body.current, index, color);
      setColor(cabin.current, index, "#385463");
      setColor(roof.current, index, color);
    });

    for (let index = 0; index < wheels.current.count; index++) {
      setColor(wheels.current, index, "#202626");
    }
  });

  useLayoutEffect(() => {
    [body, cabin, roof, wheels].forEach(ref => {
      if (!ref.current) return;

      ref.current.instanceMatrix.setUsage(
        THREE.DynamicDrawUsage
      );
    });
  }, [count]);

  return (
    <>
      <instancedMesh
        ref={body}
        args={[
          CITY_GEOMETRY.box,
          cityMaterial("#ffffff"),
          count
        ]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={cabin}
        args={[
          CITY_GEOMETRY.box,
          cityMaterial("#ffffff"),
          count
        ]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={roof}
        args={[
          CITY_GEOMETRY.box,
          cityMaterial("#ffffff"),
          count
        ]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={wheels}
        args={[
          CITY_GEOMETRY.cylinder,
          cityMaterial("#202626"),
          count * 4
        ]}
        frustumCulled={false}
        castShadow
      />
    </>
  );
}
