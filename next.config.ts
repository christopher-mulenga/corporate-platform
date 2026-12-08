// Foundation-stage configuration. NOT yet executed: Next.js and Payload are not installed.
// Verify in Gate 2 (see docs/ARCHITECTURE.md section 7, conflicts C1-C3).
import type { NextConfig } from 'next'
import { withPayload } from '@payloadcms/next/withPayload'

const isProduction = process.env.APP_ENV === 'production'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // HSTS is only meaningful over HTTPS; enable via env-controlled production only.
  ...(isProduction
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
  // Content-Security-Policy is deliberately NOT set here. It requires per-request nonces and
  // separate policies for the public site and the Payload admin; it is implemented and tested in
  // Gate 9 (docs/SECURITY.md section 6).
]

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  // cacheComponents is intentionally NOT enabled: Payload documents it as not fully compatible.
  images: {
    formats: ['image/avif', 'image/webp'],
    // Allow only the media origin(s). Populated from env in Gate 5 once the storage host is known.
    remotePatterns: [],
    // Keep SVG optimisation disabled (Next.js Nov 2026 advisory GHSA-7qx7-33qx-rqx2 concerns SVG handling).
    dangerouslyAllowSVG: false,
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default withPayload(nextConfig)
