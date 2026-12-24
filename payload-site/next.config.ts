import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dirname = path.dirname(fileURLToPath(import.meta.url))
type WebpackConfig = Parameters<NonNullable<NextConfig['webpack']>>[0]

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // SAMEORIGIN et non DENY : l aperçu en direct de Payload s affiche dans une iframe.
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
        source: '/:path*',
      },
      {
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
        source: '/admin/:path*',
      },
      {
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
        source: '/admin-preview/:path*',
      },
    ]
  },
  // Anciennes URL (site DatoCMS, puis /tarifs-2 du port Payload).
  async redirects() {
    return [
      { destination: '/tarifs', permanent: true, source: '/tarifs-2' },
      { destination: '/#infolettre', permanent: true, source: '/inscription-newsletters' },
    ]
  },
  outputFileTracingRoot: dirname,
  // Each build worker starts a local wrangler proxy (payload.config.ts); parallel
  // starts race on .wrangler state (cloudflare/workerd#8417). Drop once fixed.
  experimental: {
    cpus: 1,
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  // Packages with Cloudflare Workers (workerd) specific code
  // Read more: https://opennext.js.org/cloudflare/howtos/workerd
  serverExternalPackages: ['jose', 'pg-cloudflare'],

  // Your Next.js config here
  webpack: (webpackConfig: WebpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
