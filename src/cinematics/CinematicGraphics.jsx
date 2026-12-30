import React, {
  useMemo
} from "react";

import {
  useThree
} from "@react-three/fiber";

import {
  getGraphicsPreset
} from "./GraphicsConfig";

import DetailedGeometry from "./DetailedGeometry";

import HDRISky from "./HDRISky";

import CinematicRenderer from "./CinematicRenderer";

import DynamicLights from "./DynamicLights";

import WeatherParticles from "./WeatherParticles";

export default function CinematicGraphics({
  quality = "medium",
  weather = "sun"
}) {
  const { gl } = useThree();

  const preset = useMemo(
    () => getGraphicsPreset(quality),
    [quality]
  );

  const supportsHDR =
    gl.capabilities.isWebGL2;

  return (
    <>
      {/* 01. Detailed geometry and PBR */}

      <DetailedGeometry
        preset={preset}
        weather={weather}
      />

      {/* 02. Procedural HDR environment */}

      {supportsHDR && (
        <HDRISky
          preset={preset}
          weather={weather}
        />
      )}

      {/* 03. Dynamic emissive lighting */}

      <DynamicLights
        preset={preset}
        weather={weather}
      />

      {/* 04. Rain, water spray and dust */}

      <WeatherParticles
        preset={preset}
        weather={weather}
      />

      {/* 05. Final cinematic pipeline */}

      <CinematicRenderer
        preset={preset}
        weather={weather}
      />
    </>
  );
}
