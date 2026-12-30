import React, {
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import RayTracedRoad from "./cinematics/RayTracedRoad";

import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

import {
  createPBRMaterials
} from "./cinematics/PBRTextures";

import {
  g,
  BLOCK,
  buildings,
  collectible,
  randomSeed,
  lightGreen
} from "./game";
import {
  InstancedBuildings
} from "./city/GeometryInstancing";

import {
  advancedRoadVertex,
  advancedRoadFragment
} from "./cinematics/AdvancedRoadShader";

const shops = [
  ["BUNTY TEA HOUSE", "#b53624"],
  ["SHARMA SWEETS", "#e78c1f"],
  ["RAJU AUTO PARTS", "#126a62"],
  ["CHANDNI BAZAAR", "#a33d65"],
  ["MUMBAI VADAPAV", "#d55428"],
  ["GUPTA GENERAL STORE", "#30529b"],
  ["APNA MEDICAL", "#188567"],
  ["ROYAL TAILORS", "#72469a"],
  ["DIL SE CHAI", "#854433"],
  ["LAXMI FRUITS", "#4a853c"],
  ["GARAM SAMOSA", "#bd3927"],
  ["BHAI MOBILE REPAIR", "#22445e"]
];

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

const signCache = new Map();

function signTexture(label, background) {
  const key = label + background;

  if (signCache.has(key)) return signCache.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;

  const c = canvas.getContext("2d");

  c.fillStyle = background;
  c.fillRect(0, 0, 512, 128);

  c.strokeStyle = "#f6dd9a";
  c.lineWidth = 6;
  c.strokeRect(6, 6, 500, 116);

  c.fillStyle = "#fff7d3";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "900 43px sans-serif";
  c.fillText(label, 256, 53, 475);

  c.font = "bold 16px sans-serif";
  c.fillText("★  SINCE 1987  •  BEST IN TOWN  ★", 256, 95);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  signCache.set(key, texture);
  return texture;
}

export function Box({
  p = [0, 0, 0],
  s = [1, 1, 1],
  c = "#ffffff",
  r = [0, 0, 0],
  metal = 0,
  rough = 0.75,
  glow = "#000000"
}) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={c}
        roughness={rough}
        metalness={metal}
        emissive={glow}
      />
    </mesh>
  );
}

export function Cylinder({
  p,
  radius,
  height,
  c,
  r = [0, 0, 0],
  segments = 16
}) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, height, segments]} />
      <meshStandardMaterial color={c} roughness={0.7} />
    </mesh>
  );
}

const terrainVertex = `
varying vec3 vWorld;

void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vWorld = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;

const terrainFragment = `
varying vec3 vWorld;

uniform float uRain;
uniform vec3 uFog;
uniform float uNight;
uniform float uEvening;
uniform sampler2D uSurfaceAlbedo;
uniform sampler2D uSurfaceNormal;
uniform sampler2D uSurfaceOrm;

float hash(vec2 p) {
  return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.0-2.0*f);

  return mix(
    mix(hash(i),hash(i+vec2(1,0)),f.x),
    mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),
    f.y
  );
}

void main() {
  vec2 p = vWorld.xz;
  vec2 surfaceUv = p * 0.082;

  vec4 surfaceAlbedo = texture2D(
    uSurfaceAlbedo,
    surfaceUv
  );

  vec4 surfaceNormal = texture2D(
    uSurfaceNormal,
    surfaceUv
  );

  vec4 surfaceOrm = texture2D(
    uSurfaceOrm,
    surfaceUv
  );

  vec2 grid = abs(mod(p+36.0,72.0)-36.0);
  float roadDistance = min(grid.x,grid.y);

  float n = noise(p*0.28);
  float fine = hash(floor(p*32.0));
  float gravel = noise(p*3.5);

  vec3 asphalt = vec3(0.115,0.126,0.137)
    + (fine-0.5)*0.045
    + n*0.025;

  vec3 grass = vec3(0.12,0.23,0.085) + n*0.08;
  vec3 soil = vec3(0.39,0.235,0.12) + gravel*0.06;
  vec3 stone = vec3(0.34,0.31,0.255)+fine*0.075;
  vec3 mud = vec3(0.185,0.105,0.055)+n*0.04;

  vec3 offroad = mix(soil,grass,smoothstep(0.3,0.83,n));
  offroad = mix(offroad,stone,smoothstep(0.7,0.95,gravel));
  offroad = mix(offroad,mud,uRain*0.68);

  float asphaltMask =
    1.0-smoothstep(9.3,10.5,roadDistance+n*0.4);

  vec3 col = mix(offroad,asphalt,asphaltMask);

  float surfaceBump =
    (surfaceNormal.r + surfaceNormal.g) * 0.5;

  float roadPbr =
    (1.0 - smoothstep(9.3,10.5,roadDistance)) *
    0.46;

  vec3 pbrRoad =
    surfaceAlbedo.rgb *
    mix(0.72, 1.12, surfaceBump);

  col = mix(col,pbrRoad,roadPbr);

  float surfaceRoughness =
    surfaceOrm.g;

  col *= mix(
    0.93,
    1.08,
    1.0 - surfaceRoughness
  );

  float center = 1.0-smoothstep(0.07,0.15,roadDistance);
  float along = grid.x < grid.y ? p.y : p.x;
  float dash = step(3.0,mod(along,7.0));
  float away = smoothstep(10.0,13.0,max(grid.x,grid.y));

  col = mix(col,vec3(0.86,0.76,0.43),center*dash*away);

  float edge = 1.0-smoothstep(
    0.045,0.115,abs(roadDistance-8.7)
  );

  col = mix(col,vec3(0.78),edge*away);

  float crossing =
    (1.0-smoothstep(1.25,1.5,abs(max(grid.x,grid.y)-10.0))) *
    (1.0-smoothstep(7.0,8.0,roadDistance)) *
    step(0.55,mod(roadDistance,1.1));

  col = mix(col,vec3(0.65),crossing*0.7);

  col *= mix(1.0,0.64,uRain);
  col *= mix(1.0,0.36,uNight);

  vec3 eveningTint =
    vec3(1.02,0.79,0.88);

  col = mix(
    col,
    col * eveningTint,
    uEvening
  );

  col += vec3(
    0.018,
    -0.008,
    0.028
  ) * uEvening;

  float fog = smoothstep(45.0,150.0,
    distance(cameraPosition,vWorld));

  gl_FragColor = vec4(mix(col,uFog,fog),1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function Ground({ quality }) {
  const mesh = useRef();

  const textureSize =
    quality === "high"
      ? 1024
      : quality === "medium"
        ? 512
        : 256;

  const qualityLevel =
    quality === "high"
      ? 2
      : quality === "medium"
        ? 1
        : 0;

  const pbr = useMemo(() => {
    const materials =
      createPBRMaterials(textureSize);

    const material =
      materials.asphalt ||
      materials.concrete;

    const textures = [
      material.map,
      material.normalMap,
      material.roughnessMap
    ];

    textures.forEach(texture => {
      if (!texture) return;

      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;

      texture.anisotropy =
        quality === "high"
          ? 8
          : quality === "medium"
            ? 4
            : 1;

      texture.needsUpdate = true;
    });

    if (material.normalMap) {
      material.normalMap.colorSpace =
        THREE.NoColorSpace;
    }

    if (material.roughnessMap) {
      material.roughnessMap.colorSpace =
        THREE.NoColorSpace;
    }

    return {
      materials,
      material
    };
  }, [textureSize, quality]);

  const uniforms = useMemo(() => ({
    uRain: {
      value: 0
    },

    uNight: {
      value: 0
    },

    uEvening: {
      value: 0
    },

    uTime: {
      value: 0
    },

    uQuality: {
      value: qualityLevel
    },

    uFog: {
      value: new THREE.Color("#d9a66f")
    },

    uSunDirection: {
      value: new THREE.Vector3(
        -30,
        45,
        22
      ).normalize()
    },

    uSunColor: {
      value: new THREE.Color("#ffc77a")
    },

    uSurfaceAlbedo: {
      value: pbr.material.map
    },

    uSurfaceNormal: {
      value: pbr.material.normalMap
    },

    uSurfaceOrm: {
      value: pbr.material.roughnessMap
    }
  }), [pbr, qualityLevel]);

  useEffect(() => {
    return () => {
      pbr.materials.dispose();
    };
  }, [pbr]);

  useFrame(({ scene }) => {
    if (!mesh.current) return;

    mesh.current.position.x =
      Math.round(g.x / 50) * 50;

    mesh.current.position.z =
      Math.round(g.z / 50) * 50;

    const rain =
      g.weather === "rain";

    const sunset =
      g.weather === "sunset";

    uniforms.uTime.value = g.clock;

    uniforms.uRain.value =
      rain ? 1 : 0;

    uniforms.uNight.value =
      rain ? 1 : 0;

    uniforms.uEvening.value =
      sunset ? 1 : 0;

    uniforms.uSunColor.value.set(
      rain
        ? "#b0c7e7"
        : sunset
          ? "#ffb46f"
          : "#ffc77a"
    );

    if (scene.fog) {
      uniforms.uFog.value.copy(
        scene.fog.color
      );
    }
  });

  return (
    <mesh
      ref={mesh}
      rotation={[-Math.PI / 2, 0, 0]}
      frustumCulled={false}
    >
      <planeGeometry args={[520, 520]} />

      <shaderMaterial
        uniforms={uniforms}
        vertexShader={advancedRoadVertex}
        fragmentShader={advancedRoadFragment}
      />
    </mesh>
  );
}


const waterFragment = `
varying vec3 vWorld;
uniform float uTime;

void main() {
  vec2 p = vWorld.xz;

  float ripple =
    sin(p.x*13.0 + uTime*3.0) *
    cos(p.y*11.0 - uTime*2.0);

  vec3 normal = normalize(vec3(
    ripple*0.07,
    1.0,
    sin(p.y*19.0+uTime)*0.06
  ));

  vec3 viewDir = normalize(cameraPosition-vWorld);

  float fresnel = pow(
    1.0-max(0.0,dot(normal,viewDir)),3.0
  );

  vec3 light = normalize(vec3(-0.4,0.8,-0.5));

  float spec = pow(
    max(dot(reflect(-light,normal),viewDir),0.0),
    48.0
  );

  vec3 water = mix(
    vec3(0.035,0.085,0.115),
    vec3(0.24,0.37,0.49),
    fresnel
  );

  water += spec*0.8;

  gl_FragColor = vec4(water,0.56+fresnel*0.3);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function Puddle({ x, z }) {
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }
  }), []);

  useFrame(() => {
    uniforms.uTime.value = g.clock;
  });

  return (
    <mesh
      position={[x, 0.018, z]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[1.6, 3.1, 1]}
    >
      <circleGeometry args={[1, 24]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={terrainVertex}
        fragmentShader={waterFragment}
      />
    </mesh>
  );
}

function Building({ b, detail }) {
  const shop = shops[
    Math.floor(randomSeed(b.seed + 3) * shops.length)
  ];

  const sign = signTexture(...shop);
  const floors = Math.floor((b.h - 3) / 3);

  return (
    <group position={[b.x, 0, b.z]}>
      {detail && (
        <>
          <Cylinder
            p={[4, b.h + 1.05, -3]}
            radius={1.4}
            height={2}
            c="#343f45"
          />

          {[-1, 1].map(side => (
            <group
              key={side}
              position={[0, 0, side * (b.d / 2 + 0.035)]}
              rotation={[0, side === 1 ? 0 : Math.PI, 0]}
            >
              <Box
                p={[0, 1.45, 0]}
                s={[15, 2.9, 0.1]}
                c="#3d4c49"
              />

              <mesh position={[0, 3.25, 0.12]}>
                <planeGeometry args={[13, 2.25]} />
                <meshStandardMaterial
  map={sign}
  emissive="#ffffff"
  emissiveMap={sign}
  emissiveIntensity={
    g.weather === "rain"
      ? 2.3
      : 0.42
  }
  roughness={0.52}
/>

              </mesh>

              <Box
                p={[0, 2.18, 0.75]}
                s={[16, 0.16, 1.7]}
                r={[0.13, 0, 0]}
                c={shop[1]}
              />

              {Array.from({ length: floors }, (_, f) =>
                [-6, -2, 2, 6].map((x, n) => (
                  <Box
                    key={`${f}-${n}`}
                    p={[x, 5 + f * 3, 0.07]}
                    s={[2.35, 1.65, 0.12]}
                    c={
                      randomSeed(b.seed + f * 12 + n) > 0.65
                        ? "#eebd70"
                        : "#47616c"
                    }
                  />
                ))
              )}

              {floors > 1 && (
                <Box
                  p={[0, 4.05, 0.37]}
                  s={[17.5, 0.18, 0.85]}
                  c="#eee1c4"
                />
              )}
            </group>
          ))}

          {[-1, 1].map(side => (
            <Box
              key={side}
              p={[side * (b.w / 2 + 0.04), 2, 0]}
              s={[0.1, 3.2, 8]}
              c="#55645d"
            />
          ))}
        </>
      )}
    </group>
  );
}

function Tree({ x, z, seed }) {
  const canopyRefs = useRef([]);

  useFrame(({ clock }) => {
    canopyRefs.current.forEach((canopy, index) => {
      if (!canopy) return;

      const phase =
        clock.elapsedTime * 1.35 +
        seed * 0.19 +
        index * 1.7;

      canopy.rotation.z =
        Math.sin(phase) * 0.035;

      canopy.rotation.x =
        Math.sin(phase * 0.83) * 0.025;
    });
  });

  return (
    <group position={[x, 0, z]}>
      <Cylinder
        p={[0, 1.45, 0]}
        radius={0.22}
        height={3}
        c="#76513c"
      />

      {[0, 1, 2].map(i => (
        <mesh
          key={i}
          ref={element => {
            canopyRefs.current[i] = element;
          }}
          position={[
            Math.sin(i * 2.1) * 0.85,
            3.5 + randomSeed(seed + i),
            Math.cos(i * 2.1) * 0.85
          ]}
          scale={[1.5, 1.15, 1.4]}
          castShadow
        >
          <icosahedronGeometry args={[1.25, 1]} />
          <meshStandardMaterial
            color={["#427843", "#659445", "#346b42"][i]}
            roughness={1}
          />
        </mesh>
      ))}
    </group>
  );
}

function TeaStall({ x, z }) {
  const awning = useRef();

  useFrame(({ clock }) => {
    if (!awning.current) return;

    awning.current.rotation.z =
      Math.sin(clock.elapsedTime * 1.8) * 0.012;

    awning.current.position.y =
      2.8 +
      Math.sin(clock.elapsedTime * 2.2) * 0.018;
  });

  return (
    <group position={[x, 0, z]}>
      <Box
        p={[0, 0.65, 0]}
        s={[3.5, 1.3, 1.7]}
        c="#b64a26"
      />

      <Box
        p={[0, 1.36, 0]}
        s={[3.8, 0.14, 1.9]}
        c="#bfb59b"
      />

      {[-1.5, 1.5].map(side => (
        <Cylinder
          key={side}
          p={[side, 1.9, 0]}
          radius={0.06}
          height={2}
          c="#504236"
        />
      ))}

      <group ref={awning} position={[0, 2.8, 0]}>
        {Array.from({ length: 7 }, (_, i) => (
          <Box
            key={i}
            p={[-1.5 + i * 0.5, 0, 0]}
            s={[0.5, 0.15, 2.5]}
            c={i % 2 ? "#ffdb88" : "#be4533"}
          />
        ))}
      </group>

      <Cylinder
        p={[0.6, 1.7, 0]}
        radius={0.33}
        height={0.6}
        c="#c1c2bd"
      />

      <mesh position={[0, 2.2, 0.3]}>
        <planeGeometry args={[2.9, 0.72]} />
        <meshBasicMaterial map={signTexture("DIL SE CHAI", "#903521")} />
      </mesh>
    </group>
  );
}

function StreetLamp({ x, z, rain }) {
  return (
    <group position={[x, 0, z]}>
      <Cylinder
        p={[0, 3, 0]}
        radius={0.085}
        height={6}
        c="#465258"
      />

      <Cylinder
        p={[0, 0.21, 0]}
        radius={0.21}
        height={0.42}
        c="#353c40"
      />

      <Box
        p={[0.65, 5.96, 0]}
        s={[1.4, 0.12, 0.12]}
        c="#596264"
        metal={0.7}
      />

      <Box
        p={[1.3, 5.96, 0]}
        s={[0.83, 0.18, 0.42]}
        c="#303a40"
        metal={0.72}
      />

      <mesh position={[1.3, 5.84, 0]}>
        <boxGeometry
          args={[0.72, 0.09, 0.35]}
        />

        <meshStandardMaterial
          color="#fff2ce"
          emissive="#ffcc77"
          emissiveIntensity={
            rain
              ? g.save.quality === "high"
                ? 4.2
                : 2.8
              : 0.45
          }
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}


function TrafficSignal({ x, z }) {
  const red = useRef();
  const green = useRef();

  useFrame(() => {
    const open = lightGreen(false);
    red.current.color.set(open ? "#441414" : "#ff3025");
    green.current.color.set(open ? "#29ff87" : "#103a22");
  });

  return (
    <group position={[x, 0, z]}>
      <Cylinder p={[0, 1.8, 0]} radius={0.09} height={3.6} c="#485353" />
      <Box p={[0, 3.6, 0]} s={[0.65, 1.55, 0.48]} c="#242a2a" />

      {[0, 1].map(i => (
        <mesh key={i} position={[0, 3.98 - i * 0.75, 0.26]}>
          <circleGeometry args={[0.23, 16]} />
          <meshBasicMaterial ref={i ? green : red} />
        </mesh>
      ))}
    </group>
  );
}

function Token({ i, j }) {
  const ref = useRef();
  const coin = collectible(i, j);

  useFrame(() => {
    ref.current.visible = !g.save.coins.includes(coin.id);
    ref.current.rotation.y = g.clock * 2.2;
    ref.current.position.y = 1.35 + Math.sin(g.clock * 3) * 0.16;
  });

  return (
    <group ref={ref} position={[coin.x, 1.35, coin.z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.14, 32]} />
        <meshStandardMaterial
          color="#ffc327"
          emissive="#925300"
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>

      <mesh position={[0, 0, 0.09]}>
        <torusGeometry args={[0.43, 0.04, 8, 32]} />
        <meshStandardMaterial color="#fff0a5" />
      </mesh>
    </group>
  );
}

function Pedestrian({ x, z, seed }) {
  const group = useRef();
  const legs = useRef([]);

  useFrame(() => {
    const phase = g.clock * 0.55 + seed;

    group.current.position.z = z + Math.sin(phase) * 6;
    group.current.rotation.y = Math.cos(phase) > 0 ? 0 : Math.PI;

    legs.current.forEach((leg, index) => {
      if (leg) {
        leg.rotation.x = Math.sin(g.clock * 6 + index * Math.PI) * 0.4;
      }
    });
  });

  return (
    <group ref={group} position={[x, 0, z]}>
      <Box p={[0, 1.08, 0]} s={[0.42, 0.65, 0.3]} c="#bd724a" />

      <mesh position={[0, 1.63, 0]}>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color="#a96542" />
      </mesh>

      {[-1, 1].map((side, i) => (
        <group
          key={side}
          ref={e => { legs.current[i] = e; }}
          position={[side * 0.12, 0.78, 0]}
        >
          <Box p={[0, -0.35, 0]} s={[0.16, 0.7, 0.2]} c="#354257" />
        </group>
      ))}
    </group>
  );
}

const CityBlock = React.memo(function CityBlock({
  i,
  j,
  detail,
  rain
}) {
  const x = i * BLOCK;
  const z = j * BLOCK;

  return (
    <group>
      {buildings(i, j).map(b => (
        <Building key={b.x} b={b} detail={detail} />
      ))}

      <Box
        p={[x + 21.8, 0.075, z + 11.25]}
        s={[20, 0.15, 2.2]}
        c="#9d9888"
      />

      <Box
        p={[x + 50, 0.075, z + 60.75]}
        s={[20, 0.15, 2.2]}
        c="#9d9888"
      />

      <Token i={i} j={j} />

      {detail && (
        <>
          <Tree x={x + 11.5} z={z + 38} seed={i * 11 + j} />
          <Tree x={x + 60} z={z + 32} seed={i - j * 7} />

          <TeaStall x={x + 49} z={z + 11.6} />

          <StreetLamp
  x={x + 10}
  z={z + 24}
  rain={rain}
/>

<StreetLamp
  x={x + 61}
  z={z + 45}
  rain={rain}
/>


          <TrafficSignal x={x + 9.4} z={z + 9.4} />

          <Pedestrian
            x={x + 11.1}
            z={z + 23}
            seed={i * 7 + j}
          />

          {rain && <Puddle x={x + 5.5} z={z + 28} />}
        </>
      )}
    </group>
  );
});

function Rain() {
  const ref = useRef();

  const count = g.save.quality === "low" ? 300 : 1100;

  const positions = useMemo(() => {
    const array = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      array[i * 3] = Math.random() * 60 - 30;
      array[i * 3 + 1] = Math.random() * 24;
      array[i * 3 + 2] = Math.random() * 60 - 30;
    }

    return array;
  }, [count]);

  useFrame((_, dt) => {
    if (!ref.current) return;

    ref.current.position.set(g.x, 0, g.z);

    for (let i = 1; i < positions.length; i += 3) {
      positions[i] -= Math.min(dt, 0.05) * 23;

      if (positions[i] < 0) positions[i] = 24;
    }

    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>

      <pointsMaterial
        color="#b9d7e8"
        size={0.065}
        transparent
        opacity={0.68}
        depthWrite={false}
      />
    </points>
  );
}

function ObjectiveMarker() {
  const ref = useRef();
  const arrow = useRef();

  useFrame(() => {
    ref.current.visible = !!g.target && g.screen === "play";

    if (!g.target) return;

    ref.current.position.set(g.target.x, 0.05, g.target.z);
    arrow.current.position.y = 4 + Math.sin(g.clock * 3) * 0.3;
    arrow.current.rotation.y = g.clock;
  });

  return (
    <group ref={ref}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.5, 5.2, 64]} />
        <meshBasicMaterial
          color="#ffca32"
          transparent
          opacity={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh ref={arrow} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.15, 2.1, 6]} />
        <meshBasicMaterial color="#ffd044" />
      </mesh>

      <mesh position={[0, 3.5, 0]}>
        <cylinderGeometry args={[4.8, 4.8, 7, 48, 1, true]} />
        <meshBasicMaterial
          color="#ffb91f"
          transparent
          opacity={0.075}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function World({ quality, weather }) {
  const [center, setCenter] = useState([0, 0]);
  const current = useRef("0:0");

  useFrame(() => {
    const x = Math.floor(g.x / BLOCK);
    const z = Math.floor(g.z / BLOCK);
    const id = `${x}:${z}`;

    if (id !== current.current) {
      current.current = id;
      setCenter([x, z]);
    }
  });

  const radius = quality === "low" ? 1 : 2;

  const blocks = [];

  for (let i = -radius; i <= radius; i++) {
    for (let j = -radius; j <= radius; j++) {
      const x = center[0] + i;
      const z = center[1] + j;

      const detail =
        quality === "low"
          ? i === 0 && j === 0
          : Math.abs(i) <= 1 && Math.abs(j) <= 1;

      blocks.push(
        <CityBlock
          key={`${x}:${z}`}
          i={x}
          j={z}
          detail={detail}
          rain={weather === "rain"}
        />
      );
    }
  }

  return (
  <>
  
    <RayTracedRoad
      quality={quality}
    />

    <InstancedBuildings
      center={center}
      radius={radius}
    />

    {blocks}

    <ObjectiveMarker />
  </>
);
}
