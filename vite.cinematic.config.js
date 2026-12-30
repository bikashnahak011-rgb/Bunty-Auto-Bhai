import {
  defineConfig
} from "vite";

export default defineConfig({
  base: "./",

  plugins: [
    {
      name: "auto-bhai-cinematic-expansion",

      enforce: "pre",

      transform(source, id) {
        const filename = id
          .split("?")[0]
          .replaceAll("\\", "/");

        if (!filename.endsWith("/src/Game.jsx")) {
          return null;
        }

        if (source.includes("CinematicGraphics")) {
          return null;
        }

        const marker =
          /<CameraRig\s*\/>/;

        if (!marker.test(source)) {
          this.error(
            "Cinematic expansion could not find " +
            "<CameraRig /> in src/Game.jsx."
          );
        }

        const graphicsImport = `
  import CinematicGraphics
  from "./cinematics/CinematicGraphics";
`;


        const graphicsComponent = `
          <CinematicGraphics
            quality={quality}
            weather={g.weather}
          />

          <CameraRig />
        `;

        const transformed =
          graphicsImport +
          "\n" +
          source.replace(
            marker,
            graphicsComponent
          );

        return {
          code: transformed,
          map: null
        };
      }
    }
  ],

  server: {
    port: 5174,
    open: true
  },

  build: {
    target: "es2020",

    outDir: "dist-cinematic",

    emptyOutDir: true,

    sourcemap: false,

    minify: "esbuild",

    chunkSizeWarningLimit: 1400
  }
});
