import React, {
  useEffect,
  useRef,
  useState
} from "react";

import * as THREE from "three";

import {
  Canvas,
  useFrame,
  useThree
} from "@react-three/fiber";

import {
  g,
  STEP,
  BLOCK,
  buildings,
  initPhysics,
  simulate,
  honk,
  recover
} from "./game";

import MotionBlur from "./cinematics/MotionBlur";

import { World } from "./world.jsx";
import { Player, Traffic } from "./Vehicles";
import CityLife from "./city/CityLife";
import CinematicGraphics from "./cinematics/CinematicGraphics";
import ChaosAnimals from "./comedy/ChaosAnimals";
import { audio } from "./audio";
import UI from "./UI";

const target = new THREE.Vector3();
const desired = new THREE.Vector3();
const direction = new THREE.Vector3();
const intersection = new THREE.Vector3();
const ray = new THREE.Ray();
const box = new THREE.Box3();

function cameraCollision(origin, destination) {
  direction.subVectors(destination, origin);

  let maximum = direction.length();
  direction.normalize();

  ray.set(origin, direction);

  const cx = Math.floor(g.x / BLOCK);
  const cz = Math.floor(g.z / BLOCK);

  for (let i = cx - 1; i <= cx + 1; i++) {
    for (let j = cz - 1; j <= cz + 1; j++) {
      for (const b of buildings(i, j)) {
        box.min.set(
          b.x - b.w / 2 - 0.5,
          0,
          b.z - b.d / 2 - 0.5
        );

        box.max.set(
          b.x + b.w / 2 + 0.5,
          b.h + 0.5,
          b.z + b.d / 2 + 0.5
        );

        if (ray.intersectBox(box, intersection)) {
          maximum = Math.min(
            maximum,
            Math.max(0.6, origin.distanceTo(intersection) - 0.4)
          );
        }
      }
    }
  }

  destination.copy(origin).addScaledVector(direction, maximum);
  destination.y = Math.max(1.3, destination.y);
}

function CameraRig() {
  const { camera, gl } = useThree();
  const previous = useRef("");
  const heading = useRef(0);
  const orbit = useRef(0);
  const elevation = useRef(0);

  useEffect(() => {
    function mouseMove(e) {
      if (
        document.pointerLockElement !== gl.domElement ||
        g.screen !== "play"
      ) {
        return;
      }

      orbit.current -= e.movementX * 0.0024;
      elevation.current = Math.max(
        -0.42,
        Math.min(
          0.48,
          elevation.current - e.movementY * 0.0016
        )
      );
    }

    function pointerLockChange() {
      if (
        document.pointerLockElement === gl.domElement &&
        g.screen === "play"
      ) {
        document.body.classList.add("mouse-look-active");
      } else {
        document.body.classList.remove("mouse-look-active");
      }
    }

    document.addEventListener("mousemove", mouseMove);
    document.addEventListener(
      "pointerlockchange",
      pointerLockChange
    );

    return () => {
      document.removeEventListener("mousemove", mouseMove);
      document.removeEventListener(
        "pointerlockchange",
        pointerLockChange
      );

      document.body.classList.remove("mouse-look-active");
    };
  }, [gl]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);

    const menu = ["menu", "missions", "garage", "settings"].includes(
      g.screen
    );

    if (menu) {
      const a = clock.elapsedTime * 0.16;

      desired.set(
        g.x + Math.sin(a) * 6,
        2.8 + Math.sin(a * 1.1) * 0.42,
        g.z + Math.cos(a) * 6
      );

      target.set(g.x, 1.15, g.z);
    } else {
      const difference = Math.atan2(
        Math.sin(g.a - heading.current),
        Math.cos(g.a - heading.current)
      );

      heading.current += difference * (1 - Math.exp(-8 * dt));

      const a = heading.current + orbit.current;
      const speed = Math.abs(g.speed);

      const length = g.save.camera + speed * 0.075;

      target.set(
        g.x + Math.sin(g.a) * 2.6,
        1.35 + elevation.current * 2.2,
        g.z - Math.cos(g.a) * 2.6
      );

      desired.set(
        g.x - Math.sin(a) * length,
        3.85 +
          speed * 0.038 +
          elevation.current * length * 0.42,
        g.z + Math.cos(a) * length
      );

      cameraCollision(target, desired);

      if (g.hit > 0.3) {
        desired.x += (Math.random() - 0.5) * 0.16;
        desired.y += (Math.random() - 0.5) * 0.11;
      }
    }

    if (
      !previous.current ||
      (previous.current !== g.screen && g.screen === "play") ||
      camera.position.distanceTo(desired) > 22
    ) {
      camera.position.copy(desired);
    } else {
      camera.position.lerp(desired, 1 - Math.exp(-9 * dt));
    }

    if (!menu) cameraCollision(target, camera.position);

    camera.lookAt(target);

    const targetFov = menu ? 44 : 59 +
      Math.abs(g.speed) * 0.4 +
      (g.boost ? 6 : 0);

    camera.fov += (targetFov - camera.fov) * 0.09;
    camera.updateProjectionMatrix();

    previous.current = g.screen;
  });

  return null;
}

function Atmosphere({ weather, quality }) {
  const sunlight = useRef();
  const focus = useRef();

  const rain = weather === "rain";
  const sunset = weather === "sunset";

  const sky = rain
    ? "#243448"
    : sunset
      ? "#edaa7b"
      : "#755c82";

  const fog = rain
    ? "#33485c"
    : sunset
      ? "#e6b184"
      : "#d9a66f";

  useFrame(() => {
    const sun = sunlight.current;

    sun.position.set(g.x - 30, 45, g.z + 22);
    focus.current.position.set(g.x, 0, g.z);
    sun.target = focus.current;

    sun.intensity = rain
      ? 0.5
      : 2.25 + Math.sin(g.clock * 0.015) * 0.12;
  });

  const size = quality === "high" ? 2048 : 1024;

  return (
    <>
      <color attach="background" args={[sky]} />

      <fog
        attach="fog"
        args={[fog, rain ? 22 : 50, rain ? 108 : 148]}
      />

      <hemisphereLight
        color={rain ? "#a1bde7" : "#fff0d5"}
        groundColor={rain ? "#394350" : "#76506f"}
        intensity={rain ? 0.95 : 1.25}
      />

      <object3D ref={focus} />

      <directionalLight
        ref={sunlight}
        color={
          rain ? "#b0c7e7" :
          sunset ? "#ffb46f" : "#ffc77a"
        }
        castShadow={quality !== "low"}
        shadow-mapSize-width={size}
        shadow-mapSize-height={size}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-near={1}
        shadow-camera-far={110}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
    </>
  );
}

function Runtime() {
  const accumulator = useRef(0);
  const soundTick = useRef(0);

  useFrame((_, delta) => {
    if (g.screen === "play") {
      accumulator.current += Math.min(delta, 0.1);

      while (accumulator.current >= STEP) {
        simulate(g, STEP);
        accumulator.current -= STEP;
      }
    } else {
      accumulator.current = 0;
    }

    soundTick.current += delta;

    if (soundTick.current > 0.05) {
      audio.update(g);
      soundTick.current = 0;
    }
  }, -2);

  return null;
}

export default function Game() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [, refresh] = useState(0);

  useEffect(() => {
    let active = true;

    initPhysics()
      .then(() => {
        if (active) setReady(true);
      })
      .catch(e => {
        console.error(e);
        if (active) setError(e.message);
      });

    const interval = setInterval(() => {
      refresh(v => v + 1);
    }, 250);

    function down(e) {
      if (
        ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]
          .includes(e.code)
      ) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (e.code === "Escape") {
        if (g.screen === "play") {
          g.screen = "pause";
          g.keys = {};
        } else if (g.screen === "pause") {
          g.screen = "play";
        }

        return;
      }

      if (e.code === "KeyH") honk();
      if (e.code === "KeyR") recover();

      if (g.screen === "play") {
        g.keys[e.code] = true;
      }
    }

    function up(e) {
      g.keys[e.code] = false;
    }

    function blur() {
      g.keys = {};
      if (g.screen === "play") g.screen = "pause";
    }

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  const quality = g.save.quality;
  const dpr = quality === "high" ? 1.35 :
    quality === "low" ? 0.85 : 1.1;

  if (error) {
    return (
      <div className="loading">
        Physics initialization failed: {error}
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="loading">
        <h1>AUTO BHAI</h1>
        <p>Starting the meter…</p>
        <div className="loader" />
      </div>
    );
  }

  return (
    <>
      <Canvas
        shadows={quality !== "low"}
        dpr={dpr}
        onPointerDown={({ nativeEvent }) => {
          if (
            g.screen === "play" &&
            nativeEvent.button === 0 &&
            document.pointerLockElement !== nativeEvent.target
          ) {
            nativeEvent.target.requestPointerLock?.();
          }
        }}
        camera={{
          position: [4, 3, 34],
          near: 0.1,
          far: 330,
          fov: 58
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance"
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
       <Runtime />

<Atmosphere
  weather={g.weather}
  quality={quality}
/>

<World
  weather={g.weather}
  quality={quality}
/>

<CityLife quality={quality} />

<CinematicGraphics
  quality={quality}
  weather={g.weather}
/>

<Player />

<Traffic vehicles={g.traffic} />
<ChaosAnimals />

<CameraRig />

{quality !== "low" && (
  <MotionBlur
    quality={quality}
    enabled={g.save.motionBlur !== false}
  />
)}

      </Canvas>

      <UI />
    </>
  );
}
