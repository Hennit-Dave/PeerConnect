import { createRequire } from 'node:module';

import type { NextConfig } from 'next';

const require = createRequire(import.meta.url);
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  // B-10: cache the static app shell only — never authenticated API responses
  runtimeCaching: [],
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
// Dev server only: extra hosts allowed to load dev resources, so a phone on the same Wi-Fi can use
// the app. `npm run dev:phone` sets this to the Mac's current address. Empty in every other run.
const extraDevOrigins = (process.env.DEV_EXTRA_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin !== '');
const supabaseHost = (() => {
  try {
    return new URL(supabaseUrl).host;
  } catch {
    return '127.0.0.1:54321';
  }
})();

const contentSecurityPolicy = [
  "default-src 'self'",
  `connect-src 'self' https://${supabaseHost} http://${supabaseHost} wss://${supabaseHost} ws://${supabaseHost} https://*.supabase.co wss://*.supabase.co`,
  // Next.js requires inline scripts/styles; 'unsafe-eval' needed for Next runtime (CSP exception)
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  'frame-src https://*.daily.co',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Dev server only: Next blocks /_next dev resources from any host but localhost, so a page
  // opened at http://127.0.0.1:3000 never hydrates. No effect on `next build` or production.
  allowedDevOrigins: ['127.0.0.1', ...extraDevOrigins],
  // Keep PeerConnect AGENTS.md as the single rules entry (GIT-07). Do not let Next append.
  agentRules: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        {
          key: 'Permissions-Policy',
          value: 'camera=(self), microphone=(self), geolocation=()',
        },
      ],
    },
  ],
};

export default withPWA(nextConfig);
