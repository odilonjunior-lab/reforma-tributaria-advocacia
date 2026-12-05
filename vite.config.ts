import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Local dev uses "/". GitHub Pages sets VITE_BASE_PATH=/reforma-tributaria-advocacia/
const base = process.env.VITE_BASE_PATH || "/";

export default defineConfig({
  base,
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
