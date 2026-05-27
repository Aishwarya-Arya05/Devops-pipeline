/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Configure rewrites to act as our local API gateway proxy
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:5005/api/:path*',
      },
      {
        source: '/health',
        destination: 'http://localhost:5005/health',
      },
      {
        source: '/socket.io/:path*',
        destination: 'http://localhost:5005/socket.io/:path*',
      },
    ];
  },
};

export default nextConfig;
