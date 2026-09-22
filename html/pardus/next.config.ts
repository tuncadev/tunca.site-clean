import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
const withNextIntl = createNextIntlPlugin();
const config: NextConfig = {
  output: "export",
  basePath: "/pardus",
  trailingSlash: true,
  images: { unoptimized: true },
  typedRoutes: true,
  devIndicators: false,
};
export default withNextIntl(config);
