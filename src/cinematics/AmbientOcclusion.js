import {
  SSAOPass
} from "three/addons/postprocessing/SSAOPass.js";

export function createAmbientOcclusion({
  scene,
  camera,
  width,
  height,
  preset
}) {
  if (!preset.ambientOcclusion) {
    return null;
  }

  const pass = new SSAOPass(
    scene,
    camera,
    width,
    height,
    preset.aoSamples
  );

  pass.kernelRadius = preset.aoRadius;

  pass.minDistance = 0.0018;

  pass.maxDistance = 0.055;

  pass.output = SSAOPass.OUTPUT.Default;

  return pass;
}

export function updateAmbientOcclusion(
  pass,
  camera
) {
  if (!pass) return;

  const uniforms =
    pass.ssaoMaterial.uniforms;

  uniforms.cameraNear.value = camera.near;

  uniforms.cameraFar.value = camera.far;

  uniforms.cameraProjectionMatrix.value.copy(
    camera.projectionMatrix
  );

  uniforms.cameraInverseProjectionMatrix.value.copy(
    camera.projectionMatrixInverse
  );
}

export function disposeAmbientOcclusion(pass) {
  if (!pass) return;

  pass.ssaoMaterial?.dispose();
  pass.noiseTexture?.dispose();

  pass.dispose();
}
