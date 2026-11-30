import nextEnv from '@next/env';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The workspace keeps the local .env at the repository root.
const appDirectory = dirname(fileURLToPath(import.meta.url));
nextEnv.loadEnvConfig(resolve(appDirectory, '../..'));

export default {
  transpilePackages: [],
  outputFileTracingIncludes: {
    '/*': ['./../../content/dictionaries/**/*'],
  },
  async rewrites() {
    return [
      { source: '/game', destination: '/' },
      { source: '/game/', destination: '/' },
    ];
  },
};
