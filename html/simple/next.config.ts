import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export",
  basePath: "/simple",
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
};
export default config;
