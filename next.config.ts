import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  // Addresses end in a slash, so GitHub Pages serves /about/ from about/index.html.
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
