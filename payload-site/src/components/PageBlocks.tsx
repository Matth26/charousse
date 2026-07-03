import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { responsiveImage } from '@/lib/image'
import type { Media, Page } from '@/payload-types'

type Block = NonNullable<Page['blocks']>[number]

/** Certains formats (HEIC) ne s affichent pas dans le navigateur : on les ignore. */
function displayable(media: Media | null | undefined): media is Media {
  return Boolean(media?.url) && !/\.heic$/i.test(media?.filename || '')
}

function Figure({ media, sizes }: { media: Media; sizes: string }) {
  const img = responsiveImage(media)
  if (!img) return null
  return (
    <figure className="bloc-image rv">
      <img
        alt={media.alt || ''}
        height={img.height}
        loading="lazy"
        sizes={sizes}
        src={img.src}
        srcSet={img.srcSet}
        width={img.width}
      />
      {media.caption ? <figcaption>{media.caption}</figcaption> : null}
    </figure>
  )
}

export function PageBlocks({ blocks }: { blocks: Page['blocks'] }) {
  if (!blocks?.length) return null

  return (
    <div className="wrap article page-blocs">
      {blocks.map((block: Block, index) => {
        if (block.blockType === 'textSection') {
          if (!block.content) return null
          return (
            <div className="prose rv" key={block.id || index}>
              <RichText data={block.content} />
            </div>
          )
        }

        if (block.blockType === 'image') {
          const media = typeof block.image === 'object' ? block.image : null
          return displayable(media) ? (
            <Figure key={block.id || index} media={media} sizes="(max-width: 800px) 100vw, 760px" />
          ) : null
        }

        if (block.blockType === 'slideshow') {
          const images = (block.images || []).filter(
            (item): item is Media => typeof item === 'object' && displayable(item),
          )
          if (!images.length) return null
          return (
            <div className="diapo rv" key={block.id || index}>
              {images.map((media) => (
                <Figure key={media.id} media={media} sizes="(max-width: 700px) 100vw, 50vw" />
              ))}
            </div>
          )
        }

        return null
      })}
    </div>
  )
}
