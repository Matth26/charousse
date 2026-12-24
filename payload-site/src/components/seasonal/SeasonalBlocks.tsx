import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { CmsLink } from '@/components/PageBlocks'
import { responsiveImage } from '@/lib/image'
import { safeHref } from '@/lib/url'
import type { Media, SeasonalIssue } from '@/payload-types'

type Block = NonNullable<SeasonalIssue['blocks']>[number]

function isMedia(value: number | Media | null | undefined): value is Media {
  return typeof value === 'object' && value !== null && Boolean(value.url)
}

export function SeasonalBlocks({ blocks }: { blocks: SeasonalIssue['blocks'] }) {
  if (!blocks?.length) return null

  return (
    <div className="seasonal-blocks prose">
      {blocks.map((block: Block, index) => {
        const key = block.id || index

        if (block.blockType === 'textSection') {
          return (
            <section className="seasonal-block seasonal-block--text" key={key}>
              <RichText data={block.content} />
            </section>
          )
        }

        if (block.blockType === 'image' && isMedia(block.image)) {
          const image = responsiveImage(block.image)
          if (!image) return null
          const figure = (
            <figure className="seasonal-block seasonal-block--image">
              <img
                alt={block.image.alt || ''}
                height={image.height}
                loading="lazy"
                sizes="(max-width: 800px) 100vw, 760px"
                src={image.src}
                srcSet={image.srcSet}
                width={image.width}
              />
              {block.caption || block.image.caption ? (
                <figcaption>{block.caption || block.image.caption}</figcaption>
              ) : null}
            </figure>
          )

          return block.link && safeHref(block.link) ? (
            <CmsLink className="seasonal-block__image-link" href={block.link} key={key}>
              {figure}
            </CmsLink>
          ) : (
            React.cloneElement(figure, { key })
          )
        }

        if (block.blockType === 'quote') {
          return (
            <blockquote className="seasonal-block seasonal-block--quote" key={key}>
              <p>{block.quote}</p>
              {block.source ? <footer>— {block.source}</footer> : null}
            </blockquote>
          )
        }

        if (block.blockType === 'callToAction') {
          return (
            <p className="seasonal-block seasonal-block--cta" key={key}>
              <CmsLink
                className={block.variant === 'secondary' ? 'bouton bouton--secondaire' : 'bouton'}
                href={block.url}
              >
                {block.label}
              </CmsLink>
            </p>
          )
        }

        if (block.blockType === 'divider') {
          return <hr className="seasonal-block seasonal-block--divider" key={key} />
        }

        return null
      })}
    </div>
  )
}
