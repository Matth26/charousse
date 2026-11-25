import type { Media } from '@/payload-types'

type SizeKey = 'sm' | 'md' | 'lg'
const ORDER: SizeKey[] = ['sm', 'md', 'lg']
const CLOUDFLARE_WIDTHS = [640, 1024, 1600] as const

export type ResponsiveImage = {
  alt: string
  height?: number
  src: string
  srcSet?: string
  width?: number
}

export function cloudflareImageURL(url: string, width: number): string {
  const source = url.startsWith('/') ? url : `/${url}`
  return `/cdn-cgi/image/width=${width},fit=scale-down,format=auto,quality=82,onerror=redirect${source}`
}

/**
 * URL Cloudflare Images pour les emails : redimensionne en 2x et force JPEG
 * (sauf PNG) afin d'eviter le WebP non supporte par Outlook classique.
 */
export function cloudflareEmailImageURL(
  url: string,
  width: number,
  mimeType?: string | null,
): string {
  const source = url.startsWith('/') ? url : `/${url}`
  const isPng = mimeType === 'image/png' || (!mimeType && /\.png(?:$|\?)/i.test(source))
  const format = isPng ? '' : 'format=jpeg,'
  return `/cdn-cgi/image/width=${width},fit=scale-down,${format}quality=82,onerror=redirect${source}`
}

function cloudflareResponsiveImage(media: Media): ResponsiveImage {
  const originalWidth = media.width || undefined
  const widths = [
    ...new Set(
      CLOUDFLARE_WIDTHS.map((width) => (originalWidth ? Math.min(width, originalWidth) : width)),
    ),
  ]
  const largestWidth = widths.at(-1) || originalWidth
  const height =
    largestWidth && originalWidth && media.height
      ? Math.round((media.height * largestWidth) / originalWidth)
      : media.height || undefined

  return {
    alt: media.alt || '',
    height,
    src: largestWidth ? cloudflareImageURL(media.url!, largestWidth) : media.url!,
    srcSet: widths.map((width) => `${cloudflareImageURL(media.url!, width)} ${width}w`).join(', '),
    width: largestWidth,
  }
}

/**
 * Utilise les variantes physiques generees par sharp lorsqu elles existent.
 * Pour les uploads du Worker, genere des URLs Cloudflare Images responsives.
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
  if (!entries.length) {
    return process.env.NODE_ENV === 'production'
      ? cloudflareResponsiveImage(media)
      : {
          alt: media.alt || '',
          height: media.height || undefined,
          src: media.url,
          width: media.width || undefined,
        }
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
