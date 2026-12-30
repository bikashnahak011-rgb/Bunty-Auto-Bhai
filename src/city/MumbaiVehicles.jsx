import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";

import { g } from "../game";

import {
  CITY_GEOMETRY,
  cityMaterial,
  citySign
} from "./CityMaterials";

function Part({
  p = [0, 0, 0],
  s = [1, 1, 1],
  c,
  r = [0, 0, 0],
  shape = "box",
  metal = 0
}) {
  return (
    <mesh
      dispose={null}
      position={p}
      scale={s}
      rotation={r}
      geometry={CITY_GEOMETRY[shape]}
      material={cityMaterial(c, metal, metal ? 0.36 : 0.72)}
    />
  );
}

function Wheels({ width, length, large = false }) {
  const radius = large ? 0.43 : 0.33;

  return (
    <>
      {[-1, 1].map(side =>
        [-1, 1].map(end => (
          <group
            key={`${side}/${end}`}
            position={[
              side * width * 0.47,
              radius,
              end * length * 0.32
            ]}
          >
            <Part
              shape="cylinder"
              s={[radius, 0.25, radius]}
              r={[0, 0, Math.PI / 2]}
              c="#1b2021"
            />

            <Part
              shape="cylinder"
              s={[radius * 0.57, 0.27, radius * 0.57]}
              r={[0, 0, Math.PI / 2]}
              c="#a2a9a8"
              metal={0.75}
            />
          </group>
        ))
      )}
    </>
  );
}

function RoofBeacon() {
  const red = useRef();
  const blue = useRef();

  useFrame(() => {
    const state = Math.floor(g.clock * 5) % 2;

    red.current.color.set(state ? "#fd3323" : "#63201b");

    blue.current.color.set(
      state ? "#223e70" : "#328bff"
    );
  });

  return (
    <group>
      <mesh position={[-0.22, 0, 0]}>
        <boxGeometry args={[0.39, 0.17, 0.25]} />
        <meshBasicMaterial ref={red} />
      </mesh>

      <mesh position={[0.22, 0, 0]}>
        <boxGeometry args={[0.39, 0.17, 0.25]} />
        <meshBasicMaterial ref={blue} />
      </mesh>
    </group>
  );
}

function Taxi({ type, police = false }) {
  return (
    <group>
      <Part
        p={[0, 0.76, 0]}
        s={[type.w, 0.79, type.l]}
        c={police ? "#e3e7e7" : "#202321"}
        metal={0.35}
      />

      <Part
        p={[0, 1.36, 0.12]}
        s={[type.w * 0.92, 0.59, 2.35]}
        c="#476775"
        metal={0.2}
      />

      <Part
        p={[0, 1.72, 0.12]}
        s={[type.w * 0.95, 0.18, 2.5]}
        c={police ? "#f3f1e7" : "#f3b71d"}
      />

      {[-1, 1].map(side => (
        <group key={side}>
          <Part
            p={[side * type.w * 0.47, 1.39, 0.1]}
            s={[0.055, 0.61, 0.12]}
            c="#242925"
          />

          <Part
            p={[side * 0.59, 0.83, -type.l / 2 - 0.02]}
            s={[0.32, 0.19, 0.045]}
            c="#fff1bb"
          />

          <Part
            p={[side * 0.59, 0.86, type.l / 2 + 0.02]}
            s={[0.29, 0.2, 0.045]}
            c="#c73025"
          />
        </group>
      ))}

      {police ? (
        <group position={[0, 1.91, 0]}>
          <RoofBeacon />
        </group>
      ) : (
        <group position={[0, 1.94, 0]}>
          <Part
            s={[0.71, 0.26, 0.24]}
            c="#ffd33f"
          />

          <mesh position={[0, 0, 0.13]}>
            <planeGeometry args={[0.67, 0.23]} />

            <meshBasicMaterial
              map={citySign("TAXI", "", "#9d6816")}
            />
          </mesh>
        </group>
      )}

      <Part
        p={[0, 0.48, -type.l / 2]}
        s={[type.w, 0.12, 0.13]}
        c="#b1b9b5"
        metal={0.8}
      />

      <Wheels width={type.w} length={type.l} />
    </group>
  );
}

function CityBus({ type, double = false }) {
  const height = double ? 4.05 : 2.75;

  return (
    <group>
      <Part
        p={[0, height / 2 + 0.39, 0]}
        s={[type.w, height, type.l]}
        c="#bd3026"
      />

      <Part
        p={[0, height + 0.45, 0]}
        s={[type.w + 0.03, 0.16, type.l + 0.08]}
        c="#eee1c1"
      />

      <Part
        p={[0, 1.25, 0]}
        s={[type.w + 0.04, 0.22, type.l + 0.04]}
        c="#dec477"
      />

      {[-1, 1].map(side => (
        <group key={side}>
          {Array.from({ length: 7 }, (_, i) => (
            <group key={i}>
              <Part
                p={[
                  side * (type.w / 2 + 0.015),
                  2.04,
                  -3.25 + i * 1.08
                ]}
                s={[0.035, 0.84, 0.9]}
                c="#31515e"
              />

              {double && (
                <Part
                  p={[
                    side * (type.w / 2 + 0.015),
                    3.65,
                    -3.25 + i * 1.08
                  ]}
                  s={[0.035, 0.79, 0.9]}
                  c="#405e68"
                />
              )}
            </group>
          ))}
        </group>
      ))}

      <Part
        p={[0, 2.07, -type.l / 2 - 0.028]}
        s={[2.21, 1.02, 0.055]}
        c="#416572"
      />

      <mesh
        position={[0, 2.84, -type.l / 2 - 0.045]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[2.2, 0.44]} />

        <meshBasicMaterial
          map={citySign("दादर", "DADAR • 42", "#263729")}
        />
      </mesh>

      <mesh position={[0, 1.91, type.l / 2 + 0.04]}>
        <planeGeometry args={[2.05, 0.65]} />

        <meshBasicMaterial
          map={citySign("मुंबई", "MUMBAI CITY BUS", "#ab2d24")}
        />
      </mesh>

      <Wheels
        large
        width={type.w}
        length={type.l}
      />
    </group>
  );
}

function CommercialVehicle({ type }) {
  const tanker = type.name === "tanker";
  const ambulance = type.name === "ambulance";
  const truck = type.name === "truck";

  const cabinColor = tanker
    ? "#2185ae"
    : ambulance
      ? "#f1eee1"
      : truck
        ? "#c85c27"
        : "#d8d8ce";

  return (
    <group>
      <Part
        p={[0, 0.68, 0]}
        s={[type.w, 0.6, type.l]}
        c="#404947"
      />

      <Part
        p={[0, 1.57, -type.l / 2 + 0.95]}
        s={[type.w, 1.95, 1.92]}
        c={cabinColor}
      />

      <Part
        p={[0, 1.98, -type.l / 2 - 0.02]}
        s={[type.w * 0.86, 0.73, 0.045]}
        c="#45626f"
      />

      {tanker ? (
        <Part
          shape="cylinder"
          p={[0, 1.79, 0.93]}
          s={[1.03, type.l - 2.1, 1.03]}
          r={[Math.PI / 2, 0, 0]}
          c="#659eb6"
          metal={0.6}
        />
      ) : (
        <Part
          p={[0, 1.75, 0.92]}
          s={[
            type.w * 0.98,
            truck ? 2 : 2.19,
            type.l - 2
          ]}
          c={truck ? "#a96937" : "#e8e8db"}
        />
      )}

      {ambulance && (
        <>
          <group position={[0, 2.72, -1.28]}>
            <RoofBeacon />
          </group>

          {[-1, 1].map(side => (
            <Part
              key={side}
              p={[side * (type.w / 2 + 0.01), 1.42, 0.2]}
              s={[0.04, 0.24, type.l * 0.75]}
              c="#ce352d"
            />
          ))}
        </>
      )}

      {truck && (
        <mesh position={[0, 1.69, type.l / 2 - 0.04]}>
          <planeGeometry args={[1.98, 0.72]} />

          <meshBasicMaterial
            map={citySign(
              "HORN OK",
              "PLEASE",
              "#24714a"
            )}
          />
        </mesh>
      )}

      <Wheels
        large={truck || tanker}
        width={type.w}
        length={type.l}
      />
    </group>
  );
}

function Motorbike() {
  return (
    <group>
      {[-0.72, 0.72].map(z => (
        <Part
          key={z}
          shape="cylinder"
          p={[0, 0.37, z]}
          s={[0.36, 0.16, 0.36]}
          r={[0, 0, Math.PI / 2]}
          c="#202326"
        />
      ))}

      <Part
        p={[0, 0.67, 0]}
        s={[0.44, 0.46, 1.43]}
        c="#a52d27"
        metal={0.4}
      />

      <Part
        p={[0, 0.91, 0.17]}
        s={[0.42, 0.18, 0.87]}
        c="#252522"
      />

      <Part
        p={[0, 1.34, 0]}
        s={[0.48, 0.69, 0.37]}
        c="#3d6687"
        r={[-0.22, 0, 0]}
      />

      <Part
        shape="sphere"
        p={[0, 1.85, -0.15]}
        s={[0.26, 0.28, 0.26]}
        c="#292b2d"
      />
    </group>
  );
}

function HandCart({ type }) {
  return (
    <group>
      <Part
        p={[0, 0.77, 0]}
        s={[type.w, 0.23, type.l]}
        c="#94603d"
      />

      {[-1, 1].map(side => (
        <Part
          key={side}
          p={[side * 0.66, 0.48, 0]}
          shape="cylinder"
          s={[0.47, 0.13, 0.47]}
          r={[0, 0, Math.PI / 2]}
          c="#313631"
        />
      ))}

      {Array.from({ length: 12 }, (_, i) => (
        <Part
          key={i}
          shape="sphere"
          p={[
            (i % 3 - 1) * 0.33,
            1.04,
            (Math.floor(i / 3) - 1.5) * 0.42
          ]}
          s={[0.18, 0.17, 0.18]}
          c={["#e88c28", "#609443", "#d34428"][i % 3]}
        />
      ))}
    </group>
  );
}

export default function MumbaiVehicle({ vehicle }) {
  const root = useRef();

  const { type } = vehicle;

  useFrame(() => {
    if (!root.current) return;

    root.current.position.set(
      vehicle.x,
      0,
      vehicle.z
    );

    root.current.rotation.y = vehicle.horizontal
      ? -vehicle.direction * Math.PI / 2
      : vehicle.direction > 0
        ? Math.PI
        : 0;

    root.current.visible =
      Math.hypot(
        vehicle.x - g.x,
        vehicle.z - g.z
      ) < 115;
  });

  return (
    <group ref={root}>
      {type.name === "taxi" && <Taxi type={type} />}

      {type.name === "policecar" && (
        <Taxi type={type} police />
      )}

      {type.name === "redbus" && (
        <CityBus type={type} />
      )}

      {type.name === "doublebus" && (
        <CityBus type={type} double />
      )}

      {[
        "van",
        "truck",
        "tanker",
        "ambulance"
      ].includes(type.name) && (
        <CommercialVehicle type={type} />
      )}

      {type.name === "motorbike" && <Motorbike />}

      {type.name === "handcart" && (
        <HandCart type={type} />
      )}
    </group>
  );
}
