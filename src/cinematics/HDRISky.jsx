import React, {
  useEffect,
  useMemo
} from "react";

import * as THREE from "three";

import { useThree } from "@react-three/fiber";

import { getLook } from "./GraphicsConfig";

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a));

  return t * t * (3 - 2 * t);
}

function skyColors(weather) {
  if (weather === "rain") {
    return {
      top: new THREE.Color("#293d57"),
      horizon: new THREE.Color("#71849a"),
      ground: new THREE.Color("#273138"),
      sun: new THREE.Color("#bacde3"),
      cloud: new THREE.Color("#8094a6"),

      elevation: 0.31,
      intensity: 1.8,
      haze: 0.56
    };
  }

  if (weather === "sunset") {
    return {
      top: new THREE.Color("#657f9e"),
      horizon: new THREE.Color("#f3b076"),
      ground: new THREE.Color("#704e3c"),
      sun: new THREE.Color("#ffbb6e"),
      cloud: new THREE.Color("#efb68b"),

      elevation: 0.16,
      intensity: 11,
      haze: 0.36
    };
  }

  return {
    top: new THREE.Color("#5f4a78"),
    horizon: new THREE.Color("#f3b46c"),
    ground: new THREE.Color("#513c56"),
    sun: new THREE.Color("#ffe49a"),
    cloud: new THREE.Color("#e6c8dc"),

    elevation: 0.22,
    intensity: 14,
    haze: 0.34
  };
}

function cloudPattern(x, y, z) {
  const a =
    Math.sin(x * 7.1 + z * 4.9) *
    Math.cos(z * 8.3 - y * 5.7);

  const b =
    Math.sin(x * 15.2 - y * 8.4 + z * 6.3);

  const c =
    Math.cos(z * 28.2 + x * 17.4) *
    Math.sin(y * 19.8 - x * 13.5);

  return 0.5 + a * 0.25 + b * 0.13 + c * 0.08;
}

function generateHDRSky(width, weather) {
  const height = Math.floor(width / 2);

  const pixels = new Uint16Array(
    width * height * 4
  );

  const palette = skyColors(weather);

  const sunDirection = new THREE.Vector3(
    -0.68,
    palette.elevation,
    0.5
  ).normalize();

  const direction = new THREE.Vector3();
  const color = new THREE.Color();

  const half = THREE.DataUtils.toHalfFloat;

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;

    const latitude = (v - 0.5) * Math.PI;

    const vertical = Math.sin(latitude);

    const radius = Math.cos(latitude);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;

      const longitude =
        (u - 0.5) * Math.PI * 2;

      direction.set(
        Math.cos(longitude) * radius,
        vertical,
        Math.sin(longitude) * radius
      );

      const index = (y * width + x) * 4;

      if (vertical < 0) {
        color.copy(palette.ground);

        color.lerp(
          palette.horizon,
          Math.exp(vertical * 10) * 0.56
        );
      } else {
        const elevationMix = Math.pow(
          vertical,
          0.56
        );

        color.copy(palette.horizon);

        color.lerp(
          palette.top,
          elevationMix
        );

        const haze =
          Math.exp(-vertical * 6) *
          palette.haze;

        color.lerp(
          palette.horizon,
          haze
        );

        const clouds = cloudPattern(
          direction.x,
          direction.y,
          direction.z
        );

        const cloudAmount =
          smoothstep(
            weather === "rain" ? 0.31 : 0.58,
            0.84,
            clouds
          ) *
          smoothstep(0.02, 0.24, vertical);

        color.lerp(
          palette.cloud,
          cloudAmount * 0.78
        );

        const alignment = Math.max(
          0,
          direction.dot(sunDirection)
        );

        const disk = Math.pow(
          alignment,
          6500
        );

        const glow = Math.pow(
          alignment,
          85
        );

        const broadGlow = Math.pow(
          alignment,
          8
        );

        const sunEnergy =
          disk * palette.intensity +
          glow * 0.76 +
          broadGlow * 0.12;

        color.r += palette.sun.r * sunEnergy;
        color.g += palette.sun.g * sunEnergy;
        color.b += palette.sun.b * sunEnergy;
      }

      pixels[index] = half(color.r);
      pixels[index + 1] = half(color.g);
      pixels[index + 2] = half(color.b);
      pixels[index + 3] = half(1);
    }
  }

  const texture = new THREE.DataTexture(
    pixels,
    width,
    height,
    THREE.RGBAFormat,
    THREE.HalfFloatType
  );

  texture.mapping =
    THREE.EquirectangularReflectionMapping;

  texture.colorSpace =
    THREE.LinearSRGBColorSpace;

  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;

  texture.wrapS = THREE.RepeatWrapping;

  texture.needsUpdate = true;

  return texture;
}

export default function HDRISky({
  preset,
  weather
}) {
  const { scene, gl } = useThree();

  const sky = useMemo(
    () => generateHDRSky(
      preset.skyWidth,
      weather
    ),
    [preset.skyWidth, weather]
  );

  useEffect(() => {
    const look = getLook(weather);

    const oldBackground = scene.background;
    const oldEnvironment = scene.environment;

    const oldIntensity = scene.environmentIntensity;
    const oldExposure = gl.toneMappingExposure;

    const generator = new THREE.PMREMGenerator(gl);

    generator.compileEquirectangularShader();

    const environment =
      generator.fromEquirectangular(sky);

    scene.background = sky;

    scene.environment = environment.texture;

    scene.environmentIntensity =
      look.environmentIntensity;

    gl.toneMappingExposure = look.exposure;

    generator.dispose();

    return () => {
      scene.background = oldBackground;

      scene.environment = oldEnvironment;
      
      scene.environmentIntensity = oldIntensity;

      gl.toneMappingExposure = oldExposure;

      environment.dispose();

    };
  }, [scene, gl, sky, weather]);

  return null;
}
