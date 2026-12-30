export const GRAPHICS_PRESETS = {
  low: {
    geometryRadius: 1,
    textureSize: 128,
    skyWidth: 256,

    ambientOcclusion: false,
    aoSamples: 8,
    aoRadius: 2,

    bloom: false,
    bloomStrength: 0.15,
    bloomRadius: 0.3,
    bloomThreshold: 1.05,

    colorGrading: true,
    postScale: 0.8,

    vehicleDetails: true,
    streetDetails: true,
    drainage: false,
    roadStuds: false
  },

  medium: {
    geometryRadius: 1,
    textureSize: 256,
    skyWidth: 512,

    ambientOcclusion: true,
    aoSamples: 12,
    aoRadius: 3,

    bloom: true,
    bloomStrength: 0.28,
    bloomRadius: 0.38,
    bloomThreshold: 1.0,

    colorGrading: true,
    postScale: 0.9,

    vehicleDetails: true,
    streetDetails: true,
    drainage: true,
    roadStuds: true
  },

  high: {
  geometryRadius: 2,
  textureSize: 512,
  skyWidth: 1024,

  dynamicLights: 6,

  rayReflections: true,

  rainParticles: 5000,
  sprayParticles: 260,
  dustParticles: 180,

  motionBlur: true,
  motionBlurSamples: 12,

  roadTextureSize: 1024,
  extraGeometry: true,
  emissiveIntensity: 4.2,

  ambientOcclusion: true,
  aoSamples: 24,
  aoRadius: 4,

  bloom: true,
  bloomStrength: 0.42,
  bloomRadius: 0.48,
  bloomThreshold: 0.95,

  colorGrading: true,
  postScale: 1,

  vehicleDetails: true,
  streetDetails: true,
  drainage: true,
  roadStuds: true
}

};

export const LOOKS = {
  sun: {
    exposure: 1.04,

    environmentIntensity: 0.58,

    contrast: 1.08,

    saturation: 1.1,

    tint: [
      1.035,
      1.015,
      0.985
    ],

    shadows: [
      0.003,
      0.006,
      0.012
    ],

    vignette: 0.13,

    bloomMultiplier: 0.8
  },

  sunset: {
    exposure: 1.08,

    environmentIntensity: 0.48,

    contrast: 1.12,

    saturation: 1.15,

    tint: [
      1.12,
      1.015,
      0.89
    ],

    shadows: [
      0.012,
      0.005,
      0.018
    ],

    vignette: 0.19,

    bloomMultiplier: 1.12
  },

  rain: {
    exposure: 1.13,

    environmentIntensity: 0.38,

    contrast: 1.13,

    saturation: 0.9,

    tint: [
      0.87,
      0.98,
      1.12
    ],

    shadows: [
      0.004,
      0.012,
      0.026
    ],

    vignette: 0.23,

    bloomMultiplier: 1.35
  }
};


export function getGraphicsPreset(quality) {
  return GRAPHICS_PRESETS[quality] ||
    GRAPHICS_PRESETS.medium;
}

export function getLook(weather) {
  return LOOKS[weather] || LOOKS.sun;
}