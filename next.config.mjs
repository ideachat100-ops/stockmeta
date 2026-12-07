/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      // Allow product photos, logos and payment slips to be uploaded via Server Actions
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
