import * as THREE from "three";

import {
  UnrealBloomPass
} from "three/addons/postprocessing/UnrealBloomPass.js";

import { getLook } from "./GraphicsConfig";

export function createEmissiveBloom({
  width,
  height,
  preset,
  weather
}) {
  if (!preset.bloom) {
    return null;
  }

  const look = getLook(weather);

  const pass = new UnrealBloomPass(
    new THREE.Vector2(width, height),

    preset.bloomStrength *
      look.bloomMultiplier,

    preset.bloomRadius,

    preset.bloomThreshold
  );

  return pass;
}

export function updateEmissiveBloom(
  pass,
  preset,
  weather,
  boost,
  delta
) {
  if (!pass) return;

  const look = getLook(weather);

  const targetStrength =
    preset.bloomStrength *
    look.bloomMultiplier *
    (boost ? 1.18 : 1);

  const smoothing =
    1 - Math.exp(-5 * delta);

  pass.strength +=
    (targetStrength - pass.strength) *
    smoothing;

  const targetThreshold =
    weather === "rain"
      ? preset.bloomThreshold * 0.88
      : preset.bloomThreshold;

  pass.threshold +=
    (targetThreshold - pass.threshold) *
    smoothing;
}
