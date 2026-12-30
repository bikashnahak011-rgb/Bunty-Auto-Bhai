import React, {
  useEffect,
  useMemo,
  useRef
} from "react";

import * as THREE from "three";

import { useFrame } from "@react-three/fiber";

import {
  g,
  BLOCK,
  buildings
} from "../game";

import {
  createAsphaltPBR
} from "./PBRTextures";

import {
  getGraphicsPreset
} from "./GraphicsConfig";

const ROAD_SIZE = 576;
const BOX_COUNT = 18;

const shaderFunctions = `

varying vec3 vRoadWorld;

uniform float uRoadRain;
uniform float uRoadTime;

#ifdef ROAD_RAY_TRACE

uniform vec3 uBoxMin[18];
uniform vec3 uBoxMax[18];

#endif

float roadHash(vec2 p) {
  return fract(
    sin(dot(p, vec2(127.1, 311.7)))
    * 43758.5453
  );
}

float roadNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);

  f = f * f * (3.0 - 2.0 * f);

  return mix(
    mix(
      roadHash(i),
      roadHash(i + vec2(1.0, 0.0)),
      f.x
    ),
    mix(
      roadHash(i + vec2(0.0, 1.0)),
      roadHash(i + vec2(1.0, 1.0)),
      f.x
    ),
    f.y
  );
}

#ifdef ROAD_RAY_TRACE

float intersectRoadBox(
  vec3 origin,
  vec3 direction,
  vec3 bmin,
  vec3 bmax
) {
  vec3 safeDirection =
    mix(
      vec3(-1.0),
      vec3(1.0),
      step(vec3(0.0), direction)
    ) * max(
      abs(direction),
      vec3(0.00001)
    );

  vec3 inv = 1.0 / safeDirection;

  vec3 a = (bmin - origin) * inv;
  vec3 b = (bmax - origin) * inv;

  vec3 nearPlane = min(a, b);
  vec3 farPlane = max(a, b);

  float nearHit = max(
    max(nearPlane.x, nearPlane.y),
    nearPlane.z
  );

  float farHit = min(
    min(farPlane.x, farPlane.y),
    farPlane.z
  );

  if (
    farHit < max(nearHit, 0.0) ||
    nearHit < 0.02
  ) {
    return 10000.0;
  }

  return nearHit;
}

vec4 traceRoadReflection(
  vec3 origin,
  vec3 direction
) {
  float nearest = 10000.0;

  vec3 hitColor = vec3(0.0);

  for (int i = 0; i < 18; i++) {
    float distanceToBox = intersectRoadBox(
      origin,
      direction,
      uBoxMin[i],
      uBoxMax[i]
    );

    if (distanceToBox < nearest) {
      nearest = distanceToBox;

      vec3 hit =
        origin + direction * nearest;

      vec2 facade =
        vec2(hit.x + hit.z, hit.y);

      vec2 windowCell = fract(
        facade / vec2(4.0, 3.0)
      );

      float windowShape =
        step(0.2, windowCell.x) *
        step(windowCell.x, 0.78) *
        step(0.2, windowCell.y) *
        step(windowCell.y, 0.75);

      float lit = step(
        0.52,
        roadHash(
          floor(facade / vec2(4.0, 3.0))
        )
      );

      vec3 wall =
        vec3(0.065, 0.083, 0.105);

      vec3 windowLight =
        vec3(1.35, 0.72, 0.23);

      hitColor = mix(
        wall,
        windowLight,
        windowShape * lit
      );
    }
  }

  float valid =
    1.0 - smoothstep(
      28.0,
      64.0,
      nearest
    );

  return vec4(hitColor, valid);
}

#endif
`;

export default function RayTracedRoad({
  quality
}) {
  const mesh = useRef();

  const lastBlock = useRef("");

  const preset = getGraphicsPreset(quality);

  const road = useMemo(
    () => createAsphaltPBR(
      preset.roadTextureSize
    ),
    [preset.roadTextureSize]
  );

  const uniforms = useMemo(() => ({
    uRoadRain: {
      value: 0
    },

    uRoadTime: {
      value: 0
    },

    uBoxMin: {
      value: Array.from(
        { length: BOX_COUNT },
        () => new THREE.Vector3()
      )
    },

    uBoxMax: {
      value: Array.from(
        { length: BOX_COUNT },
        () => new THREE.Vector3()
      )
    }
  }), []);

  const material = useMemo(() => {
    const mat = road.material;

    mat.roughness = 1;

    mat.metalness = 0;

    mat.envMapIntensity = 0.85;

    mat.defines = {
      ...mat.defines
    };

    if (preset.rayReflections) {
      mat.defines.ROAD_RAY_TRACE = 1;
    }

    mat.onBeforeCompile = shader => {
      Object.assign(
        shader.uniforms,
        uniforms
      );

      shader.vertexShader = `
        varying vec3 vRoadWorld;
      ` + shader.vertexShader;

      shader.vertexShader =
        shader.vertexShader.replace(
          "#include <worldpos_vertex>",

          `
          #include <worldpos_vertex>

          vRoadWorld = (
            modelMatrix *
            vec4(transformed, 1.0)
          ).xyz;
          `
        );

      shader.fragmentShader =
        shaderFunctions +
        shader.fragmentShader;

      shader.fragmentShader =
        shader.fragmentShader.replace(
          "#include <map_fragment>",

          `
          #include <map_fragment>

          vec2 roadP = vRoadWorld.xz;

          vec2 roadGrid = abs(
            mod(
              roadP + 36.0,
              72.0
            ) - 36.0
          );

          float roadDistance = min(
            roadGrid.x,
            roadGrid.y
          );

          float roadJunction = max(
            roadGrid.x,
            roadGrid.y
          );

          float roadAlong =
            roadGrid.x < roadGrid.y
            ? roadP.y
            : roadP.x;

          float roadMask =
            1.0 - smoothstep(
              9.65,
              10.25,
              roadDistance
            );

          float groundVariation =
            roadNoise(roadP * 0.28);

          float groundGravel =
            roadNoise(roadP * 3.4);

          vec3 groundSoil =
            vec3(0.28, 0.155, 0.075);

          vec3 groundGrass =
            vec3(0.067, 0.155, 0.055);

          vec3 groundColor = mix(
            groundSoil,
            groundGrass,
            smoothstep(
              0.3,
              0.78,
              groundVariation
            )
          );

          groundColor +=
            groundGravel * 0.035;

          groundColor *= mix(
            1.0,
            0.62,
            uRoadRain
          );

          diffuseColor.rgb = mix(
            groundColor,
            diffuseColor.rgb,
            roadMask
          );

          float roadAway = smoothstep(
            10.0,
            13.0,
            roadJunction
          );

          float roadDash = step(
            3.0,
            mod(roadAlong, 7.0)
          );

          float roadCenter =
            1.0 - smoothstep(
              0.065,
              0.14,
              roadDistance
            );

          float roadWear = mix(
            0.6,
            1.0,
            roadNoise(roadP * 8.0)
          );

          diffuseColor.rgb = mix(
            diffuseColor.rgb,

            vec3(0.82, 0.64, 0.23),

            roadCenter *
            roadDash *
            roadAway *
            roadWear
          );

          float roadEdge =
            1.0 - smoothstep(
              0.04,
              0.12,
              abs(roadDistance - 8.7)
            );

          diffuseColor.rgb = mix(
            diffuseColor.rgb,

            vec3(0.72, 0.72, 0.65),

            roadEdge *
            roadAway *
            roadWear
          );

          float zebra =
            (1.0 - smoothstep(
              1.25,
              1.5,
              abs(roadJunction - 10.0)
            )) *
            (1.0 - smoothstep(
              7.0,
              8.0,
              roadDistance
            )) *
            step(
              0.55,
              mod(roadDistance, 1.1)
            );

          diffuseColor.rgb = mix(
            diffuseColor.rgb,
            vec3(0.72),
            zebra * roadWear
          );

          float tyreWear =
            1.0 - smoothstep(
              0.18,
              0.58,
              abs(roadDistance - 3.3)
            );

          diffuseColor.rgb *=
            1.0 -
            tyreWear *
            roadAway *
            0.13;

          float roadWetness =
            uRoadRain *
            roadMask *
            mix(
              0.45,
              1.0,
              smoothstep(
                0.3,
                0.7,
                roadNoise(roadP * 0.21)
              )
            );

          diffuseColor.rgb *=
            1.0 - roadWetness * 0.31;
          `
        );

      shader.fragmentShader =
        shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",

          `
          #include <roughnessmap_fragment>

          roughnessFactor = mix(
            0.94,
            roughnessFactor,
            roadMask
          );

          roughnessFactor = mix(
            roughnessFactor,
            0.105,
            roadWetness
          );

          roughnessFactor = clamp(
            roughnessFactor,
            0.08,
            1.0
          );
          `
        );

      shader.fragmentShader =
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",

          `
          #ifdef ROAD_RAY_TRACE

          float roadCameraDistance =
            distance(
              cameraPosition,
              vRoadWorld
            );

          if (
            roadWetness > 0.35 &&
            roadCameraDistance < 48.0
          ) {
            vec3 roadViewDirection =
              normalize(
                vRoadWorld -
                cameraPosition
              );

            vec3 roadNormal =
              inverseTransformDirection(
                normal,
                viewMatrix
              );

            roadNormal = normalize(
              mix(
                vec3(0.0, 1.0, 0.0),
                roadNormal,
                0.13
              )
            );

            float roadRipple =
              sin(
                roadP.x * 17.0 +
                uRoadTime * 3.2
              ) *
              cos(
                roadP.y * 13.0 -
                uRoadTime * 2.8
              );

            roadNormal.x +=
              roadRipple * 0.009;

            vec3 roadRay = reflect(
              roadViewDirection,
              normalize(roadNormal)
            );

            vec4 roadReflection =
              traceRoadReflection(
                vRoadWorld +
                vec3(0.0, 0.035, 0.0),

                roadRay
              );

            float roadFresnel = pow(
              1.0 - clamp(
                dot(
                  -roadViewDirection,
                  roadNormal
                ),
                0.0,
                1.0
              ),
              3.0
            );

            float rayBlend =
              roadReflection.a *
              roadWetness *
              roadFresnel *
              0.58 *
              (
                1.0 -
                smoothstep(
                  30.0,
                  48.0,
                  roadCameraDistance
                )
              );

            outgoingLight = mix(
              outgoingLight,
              roadReflection.rgb,
              rayBlend
            );
          }

          #endif

          #include <opaque_fragment>
          `
        );
    };

    mat.customProgramCacheKey = () =>
      `auto-road-v3-${preset.rayReflections}`;

    mat.needsUpdate = true;

    return mat;

  }, [road, uniforms, preset.rayReflections]);

  useEffect(() => {
    return () => road.dispose();
  }, [road]);

  useFrame(() => {
    if (!mesh.current) return;

    const cx = Math.floor(g.x / BLOCK);
    const cz = Math.floor(g.z / BLOCK);

    mesh.current.position.x = cx * BLOCK;
    mesh.current.position.z = cz * BLOCK;

    uniforms.uRoadRain.value =
      g.weather === "rain" ? 1 : 0;

    uniforms.uRoadTime.value = g.clock;

    const normalStrength =
      g.weather === "rain" ? 0.34 : 0.72;

    material.normalScale.set(
      normalStrength,
      normalStrength
    );

    const key = `${cx}:${cz}`;

    if (lastBlock.current !== key) {
      lastBlock.current = key;

      let index = 0;

      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const list = buildings(
            cx + i,
            cz + j
          );

          for (const b of list) {
            if (index >= BOX_COUNT) break;

            uniforms.uBoxMin.value[index].set(
              b.x - b.w / 2,
              0,
              b.z - b.d / 2
            );

            uniforms.uBoxMax.value[index].set(
              b.x + b.w / 2,
              b.h,
              b.z + b.d / 2
            );

            index++;
          }
        }
      }
    }
  });

  return (
    <mesh
      ref={mesh}
      rotation={[-Math.PI / 2, 0, 0]}
      material={material}
      receiveShadow
      frustumCulled={false}
    >
      <planeGeometry
        args={[ROAD_SIZE, ROAD_SIZE]}
      />
    </mesh>
  );
}
