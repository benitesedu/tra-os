export default {
  assetPrefix: '/admin',
  transpilePackages: [],
  async rewrites() {
    return [
      { source: '/admin/_next/:path*', destination: '/_next/:path*' },
      { source: '/admin/logo.svg', destination: '/logo.svg' },
    ];
  },
};
