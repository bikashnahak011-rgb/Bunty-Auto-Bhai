import * as THREE from "three";

import {
  ShaderPass
} from "three/addons/postprocessing/ShaderPass.js";

import { g } from "../game";

export default function MotionBlur() {
  return null;
}

export function createMotionBlur(preset) {
  if (!preset.motionBlur) {
    return null;
  }

  const pass = new ShaderPass({
    defines: {
      BLUR_SAMPLES:
        preset.motionBlurSamples
    },

    uniforms: {
      tDiffuse: {
        value: null
      },

      uStrength: {
        value: 0
      },

      uSteer: {
        value: 0
      },

      uAspect: {
        value: 1
      }
    },

    vertexShader: `
      varying vec2 vUv;

      void main() {
        vUv = uv;

        gl_Position =
          projectionMatrix *
          modelViewMatrix *
          vec4(position, 1.0);
      }
    `,

    fragmentShader: `
      uniform sampler2D tDiffuse;

      uniform float uStrength;
      uniform float uSteer;
      uniform float uAspect;

      varying vec2 vUv;

      void main() {
        vec2 center = vec2(
          0.5 + uSteer * 0.045,
          0.54
        );

        vec2 direction = vUv - center;

        vec2 corrected = direction;

        corrected.x *= uAspect;

        float edge = smoothstep(
          0.13,
          0.72,
          length(corrected)
        );

        vec4 original = texture2D(
          tDiffuse,
          vUv
        );

        float strength =
          uStrength * edge;

        if (strength < 0.0001) {
          gl_FragColor = original;
          return;
        }

        vec3 sum = vec3(0.0);

        float total = 0.0;

        for (
          int i = 0;
          i < BLUR_SAMPLES;
          i++
        ) {
          float t =
            float(i) /
            float(BLUR_SAMPLES - 1);

          float weight =
            1.0 - t * 0.65;

          vec2 sampleUv =
            vUv -
            direction *
            strength *
            t;

          sampleUv.x -=
            uSteer *
            strength *
            0.08 *
            t;

          sum += texture2D(
            tDiffuse,

            clamp(
              sampleUv,
              vec2(0.001),
              vec2(0.999)
            )
          ).rgb * weight;

          total += weight;
        }

        vec3 blurred =
          sum / max(total, 0.001);

        gl_FragColor = vec4(
          mix(
            original.rgb,
            blurred,
            edge * 0.94
          ),

          original.a
        );
      }
    `
  });

  pass.enabled = false;

  return pass;
}

export function updateMotionBlur(
  pass,
  camera,
  delta
) {
  if (!pass) return;

  const enabled =
    g.screen === "play" &&
    g.save.motionBlur !== false;

  const speed = Math.abs(g.speed);

  const speedFactor =
    THREE.MathUtils.smoothstep(
      speed,
      7,
      29
    );

  const intensity =
    THREE.MathUtils.clamp(
      g.save.blurStrength ?? 0.65,
      0,
      1
    );

  const target = enabled
    ? (
        speedFactor * 0.075 +
        (g.boost ? 0.035 : 0)
      ) * intensity
    : 0;

  const uniforms = pass.uniforms;

  uniforms.uStrength.value =
    THREE.MathUtils.damp(
      uniforms.uStrength.value,
      target,
      8,
      delta
    );

  uniforms.uSteer.value = g.steer;

  uniforms.uAspect.value =
    camera.aspect || 1;

  pass.enabled =
    enabled &&
    uniforms.uStrength.value > 0.0001;

  if (!enabled) {
    uniforms.uStrength.value = 0;
  }
}
