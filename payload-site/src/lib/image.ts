import type { Media } from '@/payload-types'

type SizeKey = 'sm' | 'md' | 'lg'
const ORDER: SizeKey[] = ['sm', 'md', 'lg']

export type ResponsiveImage = {
  alt: string
  height?: number
  src: string
  srcSet?: string
  width?: number
}

/**
 * Construit src + srcSet a partir des variantes generees a l import (imageSizes).
 * Retombe sur fallbackSrc si le media est absent.
 */
export function responsiveImage(
  media?: Media | null,
  fallbackSrc?: string,
): ResponsiveImage | null {
  if (!media?.url) return fallbackSrc ? { alt: '', src: fallbackSrc } : null

  const sizes = media.sizes || {}
  const entries: string[] = []
  for (const key of ORDER) {
    const variant = sizes[key]
    if (variant?.url && variant?.width) entries.push(`${variant.url} ${variant.width}w`)
  }
  if (media.url && media.width) entries.push(`${media.url} ${media.width}w`)

  return {
    alt: media.alt || '',
    height: sizes.lg?.height || media.height || undefined,
    src: sizes.lg?.url || sizes.md?.url || media.url,
    srcSet: entries.length ? entries.join(', ') : undefined,
    width: sizes.lg?.width || media.width || undefined,
  }
}
