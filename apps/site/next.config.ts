import type { NextConfig } from "next";

const config: NextConfig = {
  images: { unoptimized: true },
  transpilePackages: ["@krisis/sdk"],
};

export default config;
