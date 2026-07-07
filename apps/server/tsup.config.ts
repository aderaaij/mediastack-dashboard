import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  platform: "node",
  target: "node24",
  // Bundle everything (hono included) so the runtime image needs no node_modules.
  noExternal: [/.*/],
  clean: true,
});
