import * as THREE from "three";

export const CITY_GEOMETRY = {
  box: new THREE.BoxGeometry(1, 1, 1),

  sphere: new THREE.SphereGeometry(1, 12, 10),

  cylinder: new THREE.CylinderGeometry(
    1,
    1,
    1,
    12
  ),

  cone: new THREE.ConeGeometry(1, 1, 12),

  circle: new THREE.CircleGeometry(1, 20),

  plane: new THREE.PlaneGeometry(1, 1)
};

const materials = new Map();
const signs = new Map();

export function cityMaterial(color, metal = 0, roughness = 0.78) {
  const key = `${color}-${metal}-${roughness}`;

  if (!materials.has(key)) {
    materials.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        metalness: metal,
        roughness
      })
    );
  }

  return materials.get(key);
}

export function citySign(
  title,
  subtitle = "",
  background = "#175049"
) {
  const key = `${title}-${subtitle}-${background}`;

  if (signs.has(key)) {
    return signs.get(key);
  }

  const canvas = document.createElement("canvas");

  canvas.width = 512;
  canvas.height = 160;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffe6a2";
  ctx.strokeRect(6, 6, 500, 148);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#fff5d8";

  ctx.font =
    '900 45px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';

  ctx.fillText(
    title,
    256,
    subtitle ? 58 : 80,
    470
  );

  if (subtitle) {
    ctx.fillStyle = "#ffdb75";

    ctx.font =
      'bold 25px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';

    ctx.fillText(subtitle, 256, 113, 465);
  }

  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  signs.set(key, texture);

  return texture;
}

export function disposeCityMaterials() {
  materials.forEach(material => material.dispose());

  signs.forEach(texture => texture.dispose());

  Object.values(CITY_GEOMETRY).forEach(geometry => {
    geometry.dispose();
  });

  materials.clear();
  signs.clear();
}
