import { cp } from "node:fs/promises";

import { build } from "tsup";

await build({
  clean: true,
  dts: true,
  entry: {
    index: "src/index.ts",
    core: "src/core.ts",
    react: "src/react.ts"
  },
  external: ["react", "react-dom"],
  format: ["esm"],
  outDir: "dist",
  sourcemap: true,
  splitting: false,
  treeshake: true
});

await cp("src/styles.css", "dist/styles.css");
