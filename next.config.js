/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow running on any port without strict origin checks during dev
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3000', 'localhost:6006'],
    },
  },
};

module.exports = nextConfig;
