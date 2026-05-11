import type { NextConfig } from 'next';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    reactCompiler: false,
  },
  outputFileTracingRoot: path.join(__dirname, '../..'),
  serverExternalPackages: ['pg'],
};

export default nextConfig;
