/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      // Allow product photos, logos and payment slips to be uploaded via Server Actions
      bodySizeLimit: "12mb",
    },
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      // node:sqlite is a Node.js built-in (Node >= 22.13) – never bundle it
      config.externals = config.externals || [];
      config.externals.push({ "node:sqlite": "commonjs node:sqlite" });
    }
    return config;
  },
};

export default nextConfig;
