import * as THREE from "three";

import {
  ShaderPass
} from "three/addons/postprocessing/ShaderPass.js";

import { getLook } from "./GraphicsConfig";

const ColorGradingShader = {
  uniforms: {
    tDiffuse: {
      value: null
    },

    uContrast: {
      value: 1.06
    },

    uSaturation: {
      value: 1.08
    },

    uTint: {
      value: new THREE.Vector3(1, 1, 1)
    },

    uShadows: {
      value: new THREE.Vector3(0, 0, 0)
    },

    uVignette: {
      value: 0.15
    },

    uDamage: {
      value: 0
    },

    uBoost: {
      value: 0
    }
  },

  vertexShader: `
    varying vec2 vUv;

    void main() {
      vUv = uv;

      gl_Position = projectionMatrix *
        modelViewMatrix *
        vec4(position, 1.0);
    }
  `,

  fragmentShader: `
    uniform sampler2D tDiffuse;

    uniform float uContrast;
    uniform float uSaturation;

    uniform vec3 uTint;
    uniform vec3 uShadows;

    uniform float uVignette;
    uniform float uDamage;
    uniform float uBoost;

    varying vec2 vUv;

    float cinematicLuminance(vec3 color) {
      return dot(
        color,
        vec3(0.2126, 0.7152, 0.0722)
      );
    }

    vec3 saturation(
      vec3 color,
      float amount
    ) {
      float grey = cinematicLuminance(color);

      return mix(
        vec3(grey),
        color,
        amount
      );
    }

    vec3 contrast(
      vec3 color,
      float amount
    ) {
      color = max(color, vec3(0.00001));

      return 0.18 * pow(
        color / 0.18,
        vec3(amount)
      );
    }

    void main() {
      vec4 original = texture2D(
        tDiffuse,
        vUv
      );

      vec3 color = original.rgb;

      float brightness = cinematicLuminance(color);

      float shadowMask =
        1.0 - smoothstep(
          0.04,
          0.55,
          brightness
        );

      color += uShadows * shadowMask;

      float tintWeight =
        1.0 - smoothstep(
          1.5,
          6.0,
          brightness
        );

      color *= mix(
        vec3(1.0),
        uTint,
        tintWeight
      );

      color = saturation(
        color,
        uSaturation
      );

      color = contrast(
        max(color, vec3(0.0)),
        uContrast
      );

      vec2 centered =
        (vUv - 0.5) * 2.0;

      float radius =
        dot(centered, centered);

      float edge =
        smoothstep(
          0.25,
          1.65,
          radius
        );

      color *= 1.0 -
        edge * uVignette;

      color += vec3(
        0.0,
        0.026,
        0.047
      ) * uBoost * edge;

      color += vec3(
        0.19,
        0.013,
        0.006
      ) * uDamage * edge;

      gl_FragColor = vec4(
        max(color, vec3(0.0)),
        original.a
      );
    }
  `
};

export function createColorGrading(weather) {
  const pass = new ShaderPass(
    ColorGradingShader
  );

  const look = getLook(weather);

  pass.uniforms.uContrast.value =
    look.contrast;

  pass.uniforms.uSaturation.value =
    look.saturation;

  pass.uniforms.uTint.value.set(
    ...look.tint
  );

  pass.uniforms.uShadows.value.set(
    ...look.shadows
  );

  pass.uniforms.uVignette.value =
    look.vignette;

  return pass;
}

export function updateColorGrading({
  pass,
  weather,
  damage,
  boost,
  delta
}) {
  if (!pass) return;

  const look = getLook(weather);

  const uniforms = pass.uniforms;

  const smoothing =
    1 - Math.exp(-4 * delta);

  uniforms.uContrast.value += (
    look.contrast -
    uniforms.uContrast.value
  ) * smoothing;

  uniforms.uSaturation.value += (
    look.saturation -
    uniforms.uSaturation.value
  ) * smoothing;

  const tint = uniforms.uTint.value;

  tint.x += (
    look.tint[0] - tint.x
  ) * smoothing;

  tint.y += (
    look.tint[1] - tint.y
  ) * smoothing;

  tint.z += (
    look.tint[2] - tint.z
  ) * smoothing;

  const shadows = uniforms.uShadows.value;

  shadows.x += (
    look.shadows[0] - shadows.x
  ) * smoothing;

  shadows.y += (
    look.shadows[1] - shadows.y
  ) * smoothing;

  shadows.z += (
    look.shadows[2] - shadows.z
  ) * smoothing;

  uniforms.uVignette.value += (
    look.vignette -
    uniforms.uVignette.value
  ) * smoothing;

  uniforms.uDamage.value = Math.min(
    1,
    Math.max(0, damage * 1.8)
  );

  uniforms.uBoost.value += (
    (boost ? 1 : 0) -
    uniforms.uBoost.value
  ) * smoothing;
}
