import type { NextConfig } from "next";

const config: NextConfig = {
  ...(process.env.DEWEB && { output: "export", trailingSlash: true }),
  images: { unoptimized: true },
  transpilePackages: ["@krisis/sdk"],
};

export default config;
