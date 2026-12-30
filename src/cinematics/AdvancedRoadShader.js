export const advancedRoadVertex = `
varying vec3 vWorld;

void main() {
  vec4 worldPosition =
    modelMatrix * vec4(position, 1.0);

  vWorld = worldPosition.xyz;

  gl_Position =
    projectionMatrix *
    viewMatrix *
    worldPosition;
}
`;

export const advancedRoadFragment = `
varying vec3 vWorld;

uniform float uRain;
uniform float uNight;
uniform float uEvening;
uniform float uTime;
uniform float uQuality;

uniform vec3 uFog;
uniform vec3 uSunDirection;
uniform vec3 uSunColor;

uniform sampler2D uSurfaceAlbedo;
uniform sampler2D uSurfaceNormal;
uniform sampler2D uSurfaceOrm;

float hash(vec2 p) {
  return fract(
    sin(dot(p, vec2(127.1, 311.7))) *
    43758.5453
  );
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);

  f = f * f * (3.0 - 2.0 * f);

  return mix(
    mix(
      hash(i),
      hash(i + vec2(1.0, 0.0)),
      f.x
    ),
    mix(
      hash(i + vec2(0.0, 1.0)),
      hash(i + vec2(1.0, 1.0)),
      f.x
    ),
    f.y
  );
}

float fbm(vec2 p) {
  float result = 0.0;
  float amplitude = 0.5;

  for (int i = 0; i < 4; i++) {
    result += noise(p) * amplitude;
    p = p * 2.03 + vec2(17.1, 9.2);
    amplitude *= 0.5;
  }

  return result;
}

float roadCracks(vec2 p) {
  vec2 distorted =
    p * 0.48 +
    vec2(
      noise(p * 0.9),
      noise(p * 0.9 + 17.0)
    ) * 0.65;

  float line = abs(
    noise(distorted) - 0.5
  );

  float crack =
    1.0 - smoothstep(
      0.003,
      0.017,
      line
    );

  float mask = smoothstep(
    0.48,
    0.72,
    noise(p * 0.12)
  );

  return crack * mask;
}

void main() {
  vec2 p = vWorld.xz;

  float cameraDistance =
    distance(cameraPosition, vWorld);

  float detailFade =
    1.0 - smoothstep(
      18.0,
      65.0,
      cameraDistance
    );

  // World-space texture coordinates.
  vec2 uv = p * 0.135;

  vec3 albedoMap =
    texture2D(uSurfaceAlbedo, uv).rgb;

  vec3 normalMap =
    texture2D(uSurfaceNormal, uv).xyz
    * 2.0 - 1.0;

  vec3 ormMap =
    texture2D(uSurfaceOrm, uv).rgb;

  // Road grid matches game physics.
  vec2 grid = abs(
    mod(p + 36.0, 72.0) - 36.0
  );

  float roadDistance =
    min(grid.x, grid.y);

  float along =
    grid.x < grid.y ? p.y : p.x;

  float junction = max(
    grid.x,
    grid.y
  );

  float broadNoise = noise(p * 0.25);
  float gravelNoise = noise(p * 4.5);

  float fineNoise = hash(
    floor(p * 45.0)
  );

  float asphaltMask =
    1.0 - smoothstep(
      9.55,
      10.25,
      roadDistance + broadNoise * 0.2
    );

  // --------------------------------
  // ASPHALT MATERIAL
  // --------------------------------

  vec3 asphalt =
    vec3(0.092, 0.104, 0.117);

  asphalt +=
    (fineNoise - 0.5)
    * 0.045
    * detailFade;

  asphalt +=
    (gravelNoise - 0.5)
    * 0.035;

  asphalt += broadNoise * 0.018;

  vec3 texturedAsphalt =
    albedoMap *
    vec3(0.34, 0.36, 0.39);

  asphalt = mix(
    asphalt,
    texturedAsphalt,
    0.38
  );

  // Old asphalt repair patches.
  float patchNoise = noise(
    p * 0.18 +
    vec2(15.5, 31.2)
  );

  float patches = smoothstep(
    0.66,
    0.69,
    patchNoise
  );

  asphalt *= 1.0 - patches * 0.18;

  // Cracked road surface.
  if (uQuality > 0.5) {
    float cracks = roadCracks(p);

    asphalt *=
      1.0 - cracks * 0.62 * detailFade;
  }

  // --------------------------------
  // TYRE WEAR
  // --------------------------------

  float tyreTrackA =
    1.0 - smoothstep(
      0.23,
      0.68,
      abs(roadDistance - 2.55)
    );

  float tyreTrackB =
    1.0 - smoothstep(
      0.23,
      0.68,
      abs(roadDistance - 4.05)
    );

  float tracks = max(
    tyreTrackA,
    tyreTrackB
  );

  tracks *= smoothstep(
    9.5,
    14.0,
    junction
  );

  asphalt *= 1.0 - tracks * 0.105;

  // --------------------------------
  // OFFROAD MATERIALS
  // --------------------------------

  vec3 soil =
    vec3(0.32, 0.185, 0.092)
    + gravelNoise * 0.055;

  vec3 grass =
    vec3(0.073, 0.165, 0.048)
    + broadNoise * 0.095;

  vec3 stone =
    vec3(0.28, 0.265, 0.235)
    + fineNoise * 0.055;

  vec3 mud =
    vec3(0.115, 0.067, 0.035)
    + broadNoise * 0.025;

  vec3 offroad = mix(
    soil,
    grass,
    smoothstep(
      0.35,
      0.78,
      broadNoise
    )
  );

  offroad = mix(
    offroad,
    stone,
    smoothstep(
      0.78,
      0.96,
      gravelNoise
    )
  );

  offroad = mix(
    offroad,
    mud,
    uRain * 0.7
  );

  vec3 col = mix(
    offroad,
    asphalt,
    asphaltMask
  );

  // --------------------------------
  // NORMAL MAPPING
  // --------------------------------

  float normalStrength = mix(
    0.65,
    1.45,
    asphaltMask
  );

  normalStrength *= mix(
    1.0,
    0.62,
    uRain
  );

  normalStrength *= mix(
    0.35,
    1.0,
    detailFade
  );

  vec3 N = normalize(vec3(
    normalMap.x * normalStrength,
    max(normalMap.z, 0.18),
    normalMap.y * normalStrength
  ));

  if (uQuality > 1.5) {
    vec3 microNormal =
      texture2D(
        uSurfaceNormal,
        uv * 3.75
      ).xyz * 2.0 - 1.0;

    N = normalize(
      N + vec3(
        microNormal.x,
        0.0,
        microNormal.y
      ) * 0.32 * detailFade
    );
  }

  // --------------------------------
  // ROUGHNESS MAPPING
  // --------------------------------

  float roughness = clamp(
    ormMap.g,
    0.12,
    1.0
  );

  roughness = mix(
    0.91,
    mix(0.48, 0.98, roughness),
    asphaltMask
  );

  roughness -= tracks * 0.085;

  // Uneven wetness across the road.
  float wetNoise = noise(
    p * 0.21
  );

  if (uQuality > 0.5) {
    wetNoise = fbm(p * 0.22);
  }

  float wetness =
    uRain *
    asphaltMask *
    mix(
      0.45,
      1.0,
      smoothstep(
        0.27,
        0.68,
        wetNoise
      )
    );

  roughness = mix(
    roughness,
    0.095,
    wetness
  );

  roughness = clamp(
    roughness,
    0.075,
    1.0
  );

  // --------------------------------
  // WEATHERED ROAD PAINT
  // --------------------------------

  float paintNoise =
    noise(p * 9.0);

  float paintWear = mix(
    0.55,
    1.0,
    smoothstep(
      0.18,
      0.65,
      paintNoise
    )
  );

  float center =
    1.0 - smoothstep(
      0.065,
      0.145,
      roadDistance
    );

  float dash = step(
    3.0,
    mod(along, 7.0)
  );

  float away = smoothstep(
    10.0,
    13.0,
    junction
  );

  float centerPaint =
    center * dash * away * paintWear;

  col = mix(
    col,
    vec3(0.85, 0.66, 0.26),
    centerPaint
  );

  float edge =
    1.0 - smoothstep(
      0.045,
      0.12,
      abs(roadDistance - 8.7)
    );

  col = mix(
    col,
    vec3(0.74, 0.73, 0.66),
    edge * away * paintWear
  );

  float crossing =
    (1.0 - smoothstep(
      1.25,
      1.5,
      abs(junction - 10.0)
    )) *
    (1.0 - smoothstep(
      7.0,
      8.0,
      roadDistance
    )) *
    step(
      0.55,
      mod(roadDistance, 1.1)
    );

  col = mix(
    col,
    vec3(0.74, 0.73, 0.68),
    crossing * paintWear * 0.85
  );

  // --------------------------------
  // SURFACE LIGHTING
  // --------------------------------

  vec3 V = normalize(
    cameraPosition - vWorld
  );

  vec3 L = normalize(
    uSunDirection
  );

  vec3 H = normalize(
    V + L
  );

  float NdotL = max(
    dot(N, L),
    0.0
  );

  float NdotH = max(
    dot(N, H),
    0.0
  );

  float NdotV = max(
    dot(N, V),
    0.0
  );

  float specularPower = mix(
    160.0,
    4.0,
    roughness
  );

  float specular = pow(
    NdotH,
    specularPower
  );

  specular *=
    (1.0 - roughness) *
    NdotL;

  float fresnel = pow(
    1.0 - NdotV,
    5.0
  );

  vec3 ambient = mix(
    vec3(0.61, 0.66, 0.72),
    vec3(0.19, 0.25, 0.34),
    uNight
  );

  vec3 directLight =
    uSunColor *
    NdotL *
    mix(0.76, 0.22, uNight);

  col *= ambient + directLight;

  col +=
    uSunColor *
    specular *
    mix(0.16, 0.85, wetness);

  // --------------------------------
  // WET ROAD REFLECTIONS
  // --------------------------------

  vec3 reflectionDir =
    reflect(-V, N);

  vec3 skyReflection = mix(
    vec3(0.075, 0.115, 0.165),
    vec3(0.28, 0.39, 0.51),
    clamp(
      reflectionDir.y * 0.5 + 0.5,
      0.0,
      1.0
    )
  );

  col *= 1.0 - wetness * 0.30;

  col = mix(
    col,
    skyReflection,
    wetness *
    (0.09 + fresnel * 0.48)
  );

  // Subtle rain ripple highlights.
  if (uRain > 0.5 && uQuality > 1.5) {
    float ripple =
      sin(p.x * 15.0 + uTime * 3.0) *
      cos(p.y * 18.0 - uTime * 4.0);

    col +=
      vec3(0.008, 0.012, 0.017) *
      ripple *
      wetness *
      detailFade;
  }

  // --------------------------------
  // CINEMATIC COLOR
  // --------------------------------

  col = mix(
    col,
    col * vec3(1.10, 0.87, 0.78),
    uEvening
  );

  float fogStart = mix(
    50.0,
    22.0,
    uRain
  );

  float fogEnd = mix(
    148.0,
    108.0,
    uRain
  );

  float fogFactor = smoothstep(
    fogStart,
    fogEnd,
    cameraDistance
  );

  gl_FragColor = vec4(
    mix(
      max(col, vec3(0.0)),
      uFog,
      fogFactor
    ),
    1.0
  );

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
