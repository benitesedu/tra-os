import nextEnv from '@next/env';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The workspace keeps the local .env at the repository root.
const appDirectory = dirname(fileURLToPath(import.meta.url));
nextEnv.loadEnvConfig(resolve(appDirectory, '../..'));

export default {
  transpilePackages: [],
  async rewrites() {
    const adminOrigin = process.env.ADMIN_APP_URL || 'http://localhost:3001';
    return [
      { source: '/game', destination: '/' },
      { source: '/game/', destination: '/' },
      { source: '/admin', destination: `${adminOrigin}/admin` },
      { source: '/admin/_next/:path*', destination: `${adminOrigin}/_next/:path*` },
      { source: '/admin/logo.svg', destination: `${adminOrigin}/logo.svg` },
      { source: '/admin/:path*', destination: `${adminOrigin}/admin/:path*` },
    ];
  },
};
