import "@devblitz-v1/env/web";
import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  reactCompiler: true,
  turbopack: {
    // Prevent Turbopack from inferring root via unrelated lockfiles.
    root: path.resolve(process.cwd(), "../.."),
  },
};

export default nextConfig;
