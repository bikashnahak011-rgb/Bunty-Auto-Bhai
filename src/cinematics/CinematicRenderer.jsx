import React, {
  useLayoutEffect,
  useRef
} from "react";

import * as THREE from "three";

import {
  createMotionBlur,
  updateMotionBlur
} from "./MotionBlur";

import {
  useFrame,
  useThree
} from "@react-three/fiber";

import {
  EffectComposer
} from "three/addons/postprocessing/EffectComposer.js";

import {
  RenderPass
} from "three/addons/postprocessing/RenderPass.js";

import {
  OutputPass
} from "three/addons/postprocessing/OutputPass.js";

import { g } from "../game";

import {
  createAmbientOcclusion,
  updateAmbientOcclusion,
  disposeAmbientOcclusion
} from "./AmbientOcclusion";

import {
  createEmissiveBloom,
  updateEmissiveBloom
} from "./EmissiveBloom";

import {
  createColorGrading,
  updateColorGrading
} from "./ColorGrading";

export default function CinematicRenderer({
  preset,
  weather
}) {
  const {
    gl,
    scene,
    camera,
    size,
    viewport
  } = useThree();

  const pipeline = useRef(null);

  const currentWeather = useRef(weather);

  currentWeather.current = weather;

  useLayoutEffect(() => {
    const supported = gl.capabilities.isWebGL2;

    if (!supported) {
      pipeline.current = null;
      return;
    }

    const width = Math.max(
      1,
      Math.floor(size.width)
    );

    const height = Math.max(
      1,
      Math.floor(size.height)
    );

    const composer = new EffectComposer(gl);

    const ratio =
      gl.getPixelRatio() *
      preset.postScale;

    composer.setPixelRatio(ratio);

    composer.setSize(width, height);

    // 01. Original scene

    const renderPass = new RenderPass(
      scene,
      camera
    );

    composer.addPass(renderPass);

    // 02. Ambient occlusion

    const ambientOcclusion =
      createAmbientOcclusion({
        scene,
        camera,
        width,
        height,
        preset
      });

    if (ambientOcclusion) {
      composer.addPass(ambientOcclusion);
    }

    // 03. Emissive bloom

    const bloom = createEmissiveBloom({
      width,
      height,
      preset,
      weather: currentWeather.current
    });

    if (bloom) {
      composer.addPass(bloom);
    }

    const motionBlur =
  createMotionBlur(preset);

if (motionBlur) {
  composer.addPass(motionBlur);
}


    // 04. Cinematic grading

    const grading = preset.colorGrading
      ? createColorGrading(
          currentWeather.current
        )
      : null;

    if (grading) {
      composer.addPass(grading);
    }

    // 05. Final tone mapping

    const output = new OutputPass();

    composer.addPass(output);

    pipeline.current = {
      composer,
      renderPass,
      ambientOcclusion,
      bloom,
      motionBlur,
      grading,
      output,

      width,
      height,
      ratio
    };

    return () => {
      pipeline.current = null;

      disposeAmbientOcclusion(
        ambientOcclusion
      );

      bloom?.dispose();

      grading?.dispose();

      output.dispose();

      renderPass.dispose();

      composer.dispose();
    };
  }, [gl, scene, camera, preset]);

  useLayoutEffect(() => {
    const current = pipeline.current;

    if (!current) return;

    const ratio =
      gl.getPixelRatio() *
      preset.postScale;

    const width = Math.max(
      1,
      Math.floor(size.width)
    );

    const height = Math.max(
      1,
      Math.floor(size.height)
    );

    if (
      current.width !== width ||
      current.height !== height ||
      current.ratio !== ratio
    ) {
      current.composer.setPixelRatio(
        ratio
      );

      current.composer.setSize(
        width,
        height
      );

      current.width = width;
      current.height = height;
      current.ratio = ratio;
    }
  }, [
    gl,
    size.width,
    size.height,
    viewport.dpr,
    preset
  ]);

  useFrame((state, delta) => {
    const current = pipeline.current;

    const dt = Math.min(delta, 0.05);

    if (!current) {
      state.gl.setRenderTarget(null);

      state.gl.render(
        state.scene,
        state.camera
      );

      return;
    }

    updateAmbientOcclusion(
      current.ambientOcclusion,
      camera
    );

    updateEmissiveBloom(
      current.bloom,
      preset,
      currentWeather.current,
      g.boost,
      dt
    );

    updateColorGrading({
      pass: current.grading,
      weather: currentWeather.current,

      damage:
        g.screen === "play"
          ? g.hit
          : 0,

      boost:
        g.screen === "play" &&
        g.boost,

      delta: dt
    });

    current.composer.render(dt);

  }, 1);

  return null;
}
