import React, { useMemo } from "react";
import * as THREE from "three";

import {
  CITY_GEOMETRY,
  cityMaterial,
  citySign
} from "./CityMaterials";

import { cityRandom } from "./CityConfig";

const SHOPS = [
  ["मुंबई वडापाव", "MUMBAI VADA PAV", "#b94126"],

  ["कटिंग चहा", "CUTTING CHAI", "#754326"],

  ["श्री गणेश फळे", "FRESH FRUIT MARKET", "#28834e"],

  ["आपली भाजी", "VEGETABLE MARKET", "#31754b"],

  ["दादर नाश्ता", "DADAR SNACKS", "#d57a1c"],

  ["नारळ पाणी", "COCONUT WATER", "#267664"],

  ["साई जनरल स्टोअर्स", "GENERAL STORE", "#265483"],

  ["मुंबई टेलर्स", "MUMBAI TAILORS", "#884465"]
];

function P({
  p = [0, 0, 0],
  s = [1, 1, 1],
  c,
  shape = "box",
  r = [0, 0, 0]
}) {
  return (
    <mesh
      dispose={null}
      position={p}
      scale={s}
      rotation={r}
      geometry={CITY_GEOMETRY[shape]}
      material={cityMaterial(c)}
    />
  );
}

function Sign({
  text,
  sub,
  color,
  p,
  width = 4.5,
  height = 1.25,
  rotation = [0, 0, 0]
}) {
  const texture = useMemo(
    () => citySign(text, sub, color),
    [text, sub, color]
  );

  return (
    <mesh position={p} rotation={rotation}>
      <planeGeometry args={[width, height]} />

      <meshBasicMaterial
        map={texture}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function FoodStall({ x, z, seed }) {
  const shop = SHOPS[
    Math.floor(cityRandom(seed) * SHOPS.length)
  ];

  const fruitShop = seed % 2 === 0;

  return (
    <group position={[x, 0, z]}>
      <P
        p={[0, 0.72, 0]}
        s={[4.1, 1.43, 2.05]}
        c={shop[2]}
      />

      <P
        p={[0, 1.5, 0]}
        s={[4.35, 0.15, 2.17]}
        c="#b9aa87"
      />

      {[-1, 1].map(side => (
        <P
          key={side}
          p={[side * 1.85, 2.16, 0]}
          shape="cylinder"
          s={[0.06, 2.12, 0.06]}
          c="#504638"
        />
      ))}

      {Array.from({ length: 8 }, (_, i) => (
        <P
          key={i}
          p={[-2.1 + i * 0.6, 3.24, 0]}
          s={[0.61, 0.14, 2.92]}
          r={[0.08, 0, 0]}
          c={i % 2 ? "#f5df9b" : shop[2]}
        />
      ))}

      <Sign
        text={shop[0]}
        sub={shop[1]}
        color={shop[2]}
        p={[0, 2.62, 0.98]}
        width={4.15}
        height={1.05}
      />

      {fruitShop ? (
        Array.from({ length: 15 }, (_, i) => (
          <P
            key={i}
            shape="sphere"
            p={[
              (i % 5 - 2) * 0.48,
              1.78,
              (Math.floor(i / 5) - 1) * 0.47
            ]}
            s={[0.245, 0.22, 0.235]}
            c={
              ["#e18a21", "#9cbd43", "#ce4228", "#668f39"][
                i % 4
              ]
            }
          />
        ))
      ) : (
        <>
          <P
            shape="cylinder"
            p={[-0.8, 1.93, 0]}
            s={[0.39, 0.68, 0.39]}
            c="#b7bdb7"
          />

          <P
            shape="cylinder"
            p={[0.58, 1.75, 0]}
            s={[0.5, 0.23, 0.5]}
            c="#535852"
          />

          {[0, 1, 2, 3].map(i => (
            <P
              key={i}
              shape="cylinder"
              p={[0.12 + i * 0.25, 1.74, 0.7]}
              s={[0.084, 0.28, 0.084]}
              c="#dfc19d"
            />
          ))}
        </>
      )}
    </group>
  );
}

function BusStop({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      {[-2.6, 2.6].map(side => (
        <P
          key={side}
          p={[side, 1.55, -0.65]}
          s={[0.16, 3.1, 0.16]}
          c="#545e59"
        />
      ))}

      <P
        p={[0, 3.15, 0]}
        s={[6.4, 0.24, 2.36]}
        c="#a63324"
      />

      <P
        p={[0, 0.68, 0]}
        s={[5.3, 0.18, 0.69]}
        c="#7e8881"
      />

      <P
        p={[0, 1.17, -0.42]}
        s={[5.3, 0.83, 0.15]}
        c="#828d84"
      />

      {[-2, 2].map(side => (
        <P
          key={side}
          p={[side, 0.34, 0]}
          s={[0.16, 0.68, 0.38]}
          c="#555f58"
        />
      ))}

      <Sign
        text="बस थांबा"
        sub="DADAR BUS STOP"
        color="#a72d28"
        p={[0, 2.66, 0.73]}
        width={5.4}
        height={0.86}
      />
    </group>
  );
}

function RailwayEntrance({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      {[-3.7, 3.7].map(side => (
        <P
          key={side}
          p={[side, 2.4, 0]}
          s={[0.66, 4.8, 0.75]}
          c="#d6c6ad"
        />
      ))}

      <P
        p={[0, 4.65, 0]}
        s={[8.8, 0.52, 1.8]}
        c="#854a39"
      />

      <P
        p={[0, 3.87, 0]}
        s={[7.65, 1.13, 0.46]}
        c="#e0c447"
      />

      <Sign
        text="दादर"
        sub="DADAR • LOCAL RAILWAY"
        color="#9b6725"
        p={[0, 3.88, 0.25]}
        width={7.3}
        height={1.09}
      />

      {[0, 1, 2, 3].map(i => (
        <P
          key={i}
          p={[0, 0.11 + i * 0.17, -i * 0.38]}
          s={[6.8, 0.22, 0.66]}
          c="#a69d8b"
        />
      ))}
    </group>
  );
}

function DirectionBoard({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <P
        shape="cylinder"
        p={[0, 2.35, 0]}
        s={[0.105, 4.7, 0.105]}
        c="#6b7770"
      />

      <P
        p={[0, 4.43, 0]}
        s={[5.15, 2.16, 0.18]}
        c="#1b654a"
      />

      <Sign
        text="← बांद्रा   BANDRA"
        sub="DADAR ↑     ANDHERI →"
        color="#175f47"
        p={[0, 4.43, 0.105]}
        width={5.02}
        height={2.03}
      />
    </group>
  );
}

function ElectricWire({ start, end }) {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);

    const middle = a.clone().lerp(b, 0.5);
    middle.y -= 1.15;

    return new THREE.QuadraticBezierCurve3(
      a,
      middle,
      b
    );
  }, [
    start[0],
    start[1],
    start[2],
    end[0],
    end[1],
    end[2]
  ]);

  return (
    <mesh>
      <tubeGeometry args={[curve, 12, 0.023, 5, false]} />
      <meshStandardMaterial color="#282923" />
    </mesh>
  );
}

function ElectricalPoles({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      {[0, 32].map(offset => (
        <group key={offset} position={[0, 0, offset]}>
          <P
            shape="cylinder"
            p={[0, 3.65, 0]}
            s={[0.13, 7.3, 0.13]}
            c="#80776b"
          />

          <P
            p={[0, 7, 0]}
            s={[2.1, 0.14, 0.16]}
            c="#514c43"
          />
        </group>
      ))}

      {[-0.8, 0, 0.8].map(offset => (
        <ElectricWire
          key={offset}
          start={[offset, 7.12, 0]}
          end={[offset, 7.12, 32]}
        />
      ))}
    </group>
  );
}

function BalconyDetails({ x, z, height, seed }) {
  const colors = [
    "#bd3b30",
    "#2283a0",
    "#e2ba45",
    "#dfd2bf",
    "#4c9368",
    "#8a579a"
  ];

  if (height < 7) return null;

  return (
    <group position={[x, 0, z]}>
      {[0, 1].map(floor => {
        const y = 4.2 + floor * 3;

        if (y > height - 0.5) return null;

        return (
          <group key={floor} position={[0, y, 0]}>
            <P
              p={[0, 0, 0.66]}
              s={[8.6, 0.18, 1.52]}
              c="#c9b79d"
            />

            <P
              p={[0, 1, 1.31]}
              s={[8.6, 0.065, 0.065]}
              c="#49534d"
            />

            {Array.from({ length: 10 }, (_, index) => (
              <P
                key={index}
                p={[-4 + index * 0.89, 0.5, 1.31]}
                s={[0.045, 1, 0.045]}
                c="#4a5652"
              />
            ))}

            <P
              p={[0, 2.05, 1.15]}
              s={[8, 0.023, 0.023]}
              c="#514637"
            />

            {Array.from({ length: 5 }, (_, index) => (
              <P
                key={index}
                p={[-3 + index * 1.47, 1.57, 1.15]}
                s={[0.81, 0.93, 0.045]}
                r={[
                  0,
                  0,
                  (cityRandom(seed + index) - 0.5) * 0.12
                ]}
                c={
                  colors[
                    Math.floor(
                      cityRandom(seed + index + floor * 10) *
                      colors.length
                    )
                  ]
                }
              />
            ))}
          </group>
        );
      })}
    </group>
  );
}

function StreetBarricade({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      {[-0.86, 0.86].map(side => (
        <P
          key={side}
          p={[side, 0.62, 0]}
          s={[0.13, 1.24, 0.16]}
          c="#d58c22"
        />
      ))}

      <P
        p={[0, 0.79, 0]}
        s={[2.14, 0.62, 0.12]}
        c="#d59c2c"
      />

      <Sign
        text="SLOW"
        sub="मुंबई"
        color="#af4229"
        p={[0, 0.79, 0.075]}
        width={1.96}
        height={0.53}
      />
    </group>
  );
}

export default React.memo(function MumbaiProps({
  x,
  z,
  seed,
  building,
  detailed = true
}) {
  const variant = Math.floor(cityRandom(seed + 40) * 6);

  return (
    <group>
      {variant === 0 && (
        <BusStop x={x + 37} z={z + 11.8} />
      )}

      {variant === 1 && (
        <RailwayEntrance x={x + 39} z={z + 12.8} />
      )}

      {variant >= 2 && (
        <FoodStall
          x={x + 38}
          z={z + 12.4}
          seed={seed}
        />
      )}

      <DirectionBoard x={x + 10.6} z={z + 49} />

      {detailed && (
        <>
          <ElectricalPoles x={x + 10.5} z={z + 16} />

          <BalconyDetails
            x={building.x}
            z={building.z + building.d / 2 + 0.12}
            height={building.h}
            seed={seed}
          />

          <StreetBarricade
            x={x + 59.8}
            z={z + 15}
          />
        </>
      )}
    </group>
  );
});
