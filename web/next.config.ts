import type { NextConfig } from 'next';
const dev = process.env.NODE_ENV !== 'production';
const outside = 'https://bsc-testnet-rpc.publicnode.com https://data-seed-prebsc-1-s1.bnbchain.org:8545 https://97.rpc.thirdweb.com https://api.github.com https://kms-ciphertext.s3.us-east-1.amazonaws.com';
const headers = [
  // The first two let the encryption use several processor threads. Browsers require both for that.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy', value: [
    "default-src 'self'", `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", `connect-src 'self' ${outside}${dev ? ' ws://localhost:4320' : ''}`, "worker-src 'self' blob:",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join('; ') },
];
const config: NextConfig = {
  distDir: process.env.COUNTMEIF_DIST || '.next',
  serverExternalPackages: ['@primuslabs/zktls-core-sdk'],
  poweredByHeader: false,
  devIndicators: false,
  headers: async () => [{ source: '/:path*', headers }],
};
export default config;
