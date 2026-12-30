import * as THREE from "three";

export function applyCinematicSurfaceDetails(
  scene,
  materials
) {
  scene.traverse(object => {
    if (
      !object.isMesh ||
      !object.material ||
      !object.geometry?.attributes?.uv
    ) {
      return;
    }

    const list = Array.isArray(object.material)
      ? object.material
      : [object.material];

    for (const material of list) {
      if (!material?.isMeshStandardMaterial) {
        continue;
      }

      if (
        material.userData.cinematicPBR ||
        material.transparent ||
        material.emissiveIntensity > 1.2
      ) {
        continue;
      }

      const previous =
        material.userData.cinematicSurfaceVersion;

      // Preserve an existing artist-authored map.
      if (
        !previous &&
        (
          material.normalMap ||
          material.roughnessMap ||
          material.metalnessMap ||
          material.aoMap
        )
      ) {
        continue;
      }

      let source;
      let strength;

      if (material.metalness > 0.55) {
        source = materials.metal;
        strength = 0.18;
      } else if (material.roughness > 0.85) {
        source = materials.concrete;
        strength = 0.38;
      } else {
        source = materials.concrete;
        strength = 0.16;
      }

      const version = source.normalMap.uuid;

      if (previous === version) continue;

      material.normalMap = source.normalMap;

      material.roughnessMap =
        source.roughnessMap;

      material.aoMap = source.aoMap;

      material.normalScale.set(
        strength,
        strength
      );

      material.aoMapIntensity = 0.42;

      material.userData.cinematicSurfaceVersion =
        version;

      material.needsUpdate = true;
    }
  });
}


function random(x, y, seed) {
  const value = Math.sin(
    x * 127.1 +
    y * 311.7 +
    seed * 91.13
  ) * 43758.5453;

  return value - Math.floor(value);
}

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

function byte(value) {
  return Math.round(clamp(value) * 255);
}

function makeTexture(data, size, color = false) {
  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  texture.magFilter = THREE.LinearFilter;

  texture.minFilter =
    THREE.LinearMipmapLinearFilter;

  texture.generateMipmaps = true;

  texture.anisotropy = 4;

  if (color) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }

  texture.needsUpdate = true;

  return texture;
}

function buildSurface({
  size,
  seed,
  color,
  roughness,
  metalness,
  grain,
  strength
}) {
  const base = new THREE.Color(color);

  base.convertLinearToSRGB();

  const albedo = new Uint8Array(size * size * 4);

  const normal = new Uint8Array(size * size * 4);

  const orm = new Uint8Array(size * size * 4);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;

      const fine = random(x, y, seed);

      const medium = random(
        Math.floor(x / 4),
        Math.floor(y / 4),
        seed + 8
      );

      const large = random(
        Math.floor(x / 16),
        Math.floor(y / 16),
        seed + 33
      );

      heights[i] =
        fine * 0.59 +
        medium * 0.28 +
        large * 0.13;
    }
  }

  function height(x, y) {
    const px = (x + size) % size;
    const py = (y + size) % size;

    return heights[py * size + px];
  }

  const direction = new THREE.Vector3();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;

      const h = height(x, y);
      const variation = (h - 0.5) * grain;

      const pore = h < 0.19 ? 0.09 : 0;

      albedo[i] = byte(base.r + variation - pore);

      albedo[i + 1] = byte(
        base.g + variation - pore
      );

      albedo[i + 2] = byte(
        base.b + variation - pore
      );

      albedo[i + 3] = 255;

      const dx = (
        height(x - 1, y) -
        height(x + 1, y)
      ) * strength;

      const dy = (
        height(x, y - 1) -
        height(x, y + 1)
      ) * strength;

      direction.set(dx, dy, 1).normalize();

      normal[i] = byte(direction.x * 0.5 + 0.5);

      normal[i + 1] = byte(
        direction.y * 0.5 + 0.5
      );

      normal[i + 2] = byte(
        direction.z * 0.5 + 0.5
      );

      normal[i + 3] = 255;

      // ORM texture:
      // Red   = ambient occlusion
      // Green = roughness
      // Blue  = metalness

      orm[i] = byte(
        0.79 + h * 0.21 - pore
      );

      orm[i + 1] = byte(
        roughness + (h - 0.5) * 0.22
      );

      orm[i + 2] = byte(metalness);

      orm[i + 3] = 255;
    }
  }

  const map = makeTexture(albedo, size, true);
  const normalMap = makeTexture(normal, size);
  const packed = makeTexture(orm, size);

  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",

    map,

    normalMap,

    roughnessMap: packed,
    metalnessMap: packed,
    aoMap: packed,

    roughness: 1,
    metalness: 1,

    aoMapIntensity: 0.75
  });

  material.userData.cinematicPBR = true;

material.normalScale.set(
  0.75,
  0.75
);

normalMap.colorSpace =
  THREE.NoColorSpace;

packed.colorSpace =
  THREE.NoColorSpace;


  return {
    material,
    textures: [map, normalMap, packed]
  };
}

export function createPBRMaterials(
  size = 256,
  wet = false
) {
  const resources = [];

  function surface(options) {
    const result = buildSurface({
      size,
      ...options
    });

    resources.push(
      result.material,
      ...result.textures
    );

    return result.material;
  }

  function plain(options) {
    const material = new THREE.MeshStandardMaterial(
      options
    );

    resources.push(material);

    return material;
  }

  const concrete = surface({
    seed: 17,
    color: wet ? "#777872" : "#a29e91",
    roughness: wet ? 0.48 : 0.91,
    metalness: 0,
    grain: 0.24,
    strength: 0.46
  });

  const yellow = surface({
    seed: 22,
    color: "#dba629",
    roughness: wet ? 0.39 : 0.74,
    metalness: 0.015,
    grain: 0.12,
    strength: 0.28
  });

  const black = surface({
    seed: 35,
    color: "#353733",
    roughness: wet ? 0.44 : 0.83,
    metalness: 0.01,
    grain: 0.1,
    strength: 0.31
  });

  const metal = surface({
    seed: 42,
    color: "#767d78",
    roughness: wet ? 0.28 : 0.51,
    metalness: 0.78,
    grain: 0.15,
    strength: 0.17
  });

  const darkMetal = surface({
    seed: 83,
    color: "#252b29",
    roughness: 0.48,
    metalness: 0.67,
    grain: 0.075,
    strength: 0.13
  });

  const rubber = surface({
    seed: 92,
    color: "#222421",
    roughness: 0.93,
    metalness: 0,
    grain: 0.055,
    strength: 0.24
  });

  const chrome = plain({
    color: "#d9ddd9",
    metalness: 0.96,
    roughness: 0.19
  });

  const roadStud = plain({
    color: "#eee4b9",

    emissive: "#ffcb6e",

    emissiveIntensity: wet ? 1.1 : 0.22,

    roughness: 0.26,

    metalness: 0.18
  });

  return {
    concrete,
    yellow,
    black,
    metal,
    darkMetal,
    rubber,
    chrome,
    roadStud,

    dispose() {
      resources.forEach(resource => {
        resource.dispose();
      });
    }
  };
}

export function createAsphaltPBR(
  size = 512
) {
  const result = buildSurface({
    size,

    seed: 145,

    color: "#555960",

    roughness: 0.84,

    metalness: 0,

    grain: 0.29,

    strength: 0.86
  });

  const material = result.material;

  material.name = "PBR_Asphalt";

  material.normalScale.set(
    0.72,
    0.72
  );

  const textures = result.textures;

  for (const texture of textures) {
    texture.repeat.set(96, 96);

    texture.anisotropy =
      size >= 1024 ? 8 : 4;

    texture.needsUpdate = true;
  }

  return {
    material,

    dispose() {
      material.dispose();

      textures.forEach(texture => {
        texture.dispose();
      });
    }
  };
}

export function createArchitecturePBR(
  size = 256,
  wet = false
) {
  const brick = buildSurface({
    size,
    seed: 251,
    color: "#a86e51",
    roughness: wet ? 0.57 : 0.89,
    metalness: 0,
    grain: 0.19,
    strength: 0.75
  });

  const pavement = buildSurface({
    size,
    seed: 281,
    color: "#999994",
    roughness: wet ? 0.42 : 0.88,
    metalness: 0,
    grain: 0.21,
    strength: 0.63
  });

  const steel = buildSurface({
    size,
    seed: 321,
    color: "#484f54",
    roughness: wet ? 0.22 : 0.51,
    metalness: 0.76,
    grain: 0.12,
    strength: 0.32
  });

  const resources = [
    brick,
    pavement,
    steel
  ];

  return {
    brick: brick.material,
    pavement: pavement.material,
    steel: steel.material,

    dispose() {
      resources.forEach(item => {
        item.material.dispose();

        item.textures.forEach(texture => {
          texture.dispose();
        });
      });
    }
  };
}
