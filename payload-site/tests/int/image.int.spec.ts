import { afterEach, describe, expect, it, vi } from 'vitest'

import { cloudflareImageURL, responsiveImage } from '../../src/lib/image'
import type { Media } from '../../src/payload-types'

const media = (overrides: Partial<Media> = {}): Media => ({
  alt: 'Le Vercors',
  createdAt: '2026-07-12T00:00:00.000Z',
  height: 1600,
  id: 1,
  updatedAt: '2026-07-12T00:00:00.000Z',
  url: '/api/media/file/vercors.jpg',
  width: 2400,
  ...overrides,
})

describe('responsive images', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('builds a Cloudflare URL with an original-image fallback', () => {
    expect(cloudflareImageURL('/api/media/file/photo.jpg', 640)).toBe(
      '/cdn-cgi/image/width=640,fit=scale-down,format=auto,quality=82,onerror=redirect/api/media/file/photo.jpg',
    )
  })

  it('uses Cloudflare transformations when no physical sizes exist', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const image = responsiveImage(media())

    expect(image?.src).toContain('width=1600')
    expect(image?.srcSet).toContain('width=640')
    expect(image?.srcSet).toContain('width=1024')
    expect(image?.srcSet).toContain('width=1600')
    expect(image).toMatchObject({ height: 1067, width: 1600 })
  })

  it('does not advertise a size larger than the original', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const image = responsiveImage(media({ height: 400, width: 600 }))

    expect(image?.srcSet?.match(/ 600w/g)).toHaveLength(1)
    expect(image).toMatchObject({ height: 400, width: 600 })
  })

  it('prefers existing sharp variants without spending a Cloudflare transformation', () => {
    const image = responsiveImage(
      media({
        sizes: {
          md: { height: 683, url: '/api/media/file/vercors-md.jpg', width: 1024 },
        },
      }),
    )

    expect(image?.src).toBe('/api/media/file/vercors-md.jpg')
    expect(image?.srcSet).not.toContain('/cdn-cgi/image/')
  })

  it('uses the original when running Next development without physical sizes', () => {
    vi.stubEnv('NODE_ENV', 'development')

    const image = responsiveImage(media())
    expect(image?.src).toBe('/api/media/file/vercors.jpg')
    expect(image?.srcSet).toBeUndefined()
  })
})
