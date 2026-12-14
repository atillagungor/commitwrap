import type { NextConfig } from "next";

/**
 * GitHub Pages serves project sites from `/<repo-name>`, so the deploy
 * workflow sets NEXT_PUBLIC_BASE_PATH. Locally it stays empty.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Fully static site: no server runtime, everything runs in the browser.
  output: "export",
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
