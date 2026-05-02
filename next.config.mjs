/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: ['113.54.186.114', 'localhost'],
  async rewrites() {
    return [
      {
        source: '/api/coze/:path*',
        destination: 'https://api.coze.cn/:path*',
      },
    ]
  },
}

export default nextConfig