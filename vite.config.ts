import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import netlify from "@netlify/vite-plugin-tanstack-start";
import tsconfigPaths from "vite-tsconfig-paths";
import type { LoggingFunction, RollupLog } from "rollup";

function suppressKnownFrameworkWarnings(warning: RollupLog, defaultHandler: LoggingFunction) {
  const message = warning.message ?? "";

  if (warning.code === "MODULE_LEVEL_DIRECTIVE" && message.includes('"use client"')) {
    return;
  }

  if (warning.code === "SOURCEMAP_ERROR" && message.includes("Can't resolve original location")) {
    return;
  }

  if (message.includes("imported from external module") && message.includes("@tanstack/")) {
    return;
  }

  defaultHandler(warning);
}

export default defineConfig({
  plugins: [
    tanstackStart({
      server: { entry: "server" },
    }),
    react(),
    netlify(),
    tailwindcss(),
    tsconfigPaths(),
  ],
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      onwarn: suppressKnownFrameworkWarnings,
    },
  },
});
