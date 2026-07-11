import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { AccessMap } from '@/components/AccessMap'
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

function PlainText({ text }: { text?: null | string }) {
  if (!text) return null

  return text
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((paragraph) => <p key={paragraph}>{paragraph}</p>)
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

        if (block.blockType === 'pricingGrid') {
          return (
            <section className="tarifs-grid rv" key={block.id || index}>
              <header className="tarifs-grid__head">
                <h2>{block.heading}</h2>
                {block.intro ? <p>{block.intro}</p> : null}
              </header>
              <div className="tarifs-grid__cards">
                {(block.cards || []).map((card, cardIndex) => (
                  <article
                    className={`tarif-card${card.featured ? ' tarif-card--featured' : ''}`}
                    key={card.id || cardIndex}
                  >
                    {card.eyebrow ? <span className="label">{card.eyebrow}</span> : null}
                    <h3>{card.title}</h3>
                    {card.price ? (
                      <p className="tarif-card__price">
                        {card.price}
                        {card.unit ? <span>{card.unit}</span> : null}
                      </p>
                    ) : null}
                    {card.secondaryPrice ? (
                      <p className="tarif-card__secondary-price">
                        <strong>{card.secondaryPrice}</strong>
                        {card.secondaryLabel ? <span>{card.secondaryLabel}</span> : null}
                      </p>
                    ) : null}
                    {card.description ? (
                      <p className="tarif-card__description">{card.description}</p>
                    ) : null}
                    {card.items?.length ? (
                      <dl className="tarif-card__items">
                        {card.items.map((item, itemIndex) => (
                          <div key={item.id || itemIndex}>
                            <dt>{item.label}</dt>
                            {item.price ? (
                              <dd className="tarif-card__item-price">{item.price}</dd>
                            ) : null}
                            {item.detail ? (
                              <dd className="tarif-card__item-detail">{item.detail}</dd>
                            ) : null}
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          )
        }

        if (block.blockType === 'notice') {
          return (
            <aside
              className={`page-notice page-notice--${block.tone || 'soft'} rv`}
              key={block.id || index}
            >
              <div>
                {block.eyebrow ? <span className="label">{block.eyebrow}</span> : null}
                <h2>{block.title}</h2>
              </div>
              <div className="page-notice__body">
                <PlainText text={block.body} />
              </div>
            </aside>
          )
        }

        if (block.blockType === 'accordion') {
          return (
            <section className="page-accordion rv" key={block.id || index}>
              <h2>{block.heading}</h2>
              <div className="page-accordion__items">
                {(block.items || []).map((item, itemIndex) => (
                  <details key={item.id || itemIndex}>
                    <summary>{item.title}</summary>
                    <div className="page-accordion__body">
                      <PlainText text={item.body} />
                      {item.linkLabel && item.linkUrl ? (
                        <a href={item.linkUrl}>{item.linkLabel} →</a>
                      ) : null}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          )
        }

        if (block.blockType === 'pageCta') {
          return (
            <section className="page-cta rv" key={block.id || index}>
              <div>
                <h2>{block.title}</h2>
                {block.body ? <p>{block.body}</p> : null}
              </div>
              <div className="page-cta__actions">
                <a className="bouton" href={block.primaryUrl}>
                  {block.primaryLabel}
                </a>
                {block.secondaryLabel && block.secondaryUrl ? (
                  <a className="page-cta__secondary" href={block.secondaryUrl}>
                    {block.secondaryLabel} →
                  </a>
                ) : null}
              </div>
            </section>
          )
        }

        if (block.blockType === 'accessGuide') {
          return (
            <section className="access-guide rv" key={block.id || index}>
              <div className="access-guide__intro">
                <span className="label">Venir en voiture</span>
                <h2>Rejoindre Charousse</h2>
                <PlainText text={block.intro} />
              </div>

              <div className="access-guide__map-panel">
                <AccessMap />
                <div className="access-guide__destination">
                  <span className="label">Destination</span>
                  <p>{block.destination}</p>
                  <div className="access-guide__actions">
                    <a className="bouton" href={block.wazeUrl} rel="noreferrer" target="_blank">
                      Ouvrir dans Waze
                    </a>
                    <a
                      className="access-guide__maps-link"
                      href={block.googleMapsUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Ouvrir dans Google Maps →
                    </a>
                  </div>
                </div>
              </div>

              <div className="access-guide__routes">
                {(block.routes || []).map((route, routeIndex) => (
                  <section className="access-route" key={route.id || routeIndex}>
                    <div className="access-route__head">
                      <span className="label">Itinéraire {routeIndex + 1}</span>
                      <h3>{route.title}</h3>
                    </div>
                    <ol>
                      {(route.steps || []).map((step, stepIndex) => (
                        <li key={step.id || stepIndex}>{step.text}</li>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>

              <aside className="access-guide__warning">
                <span className="label">À retenir</span>
                <h2>{block.warningTitle}</h2>
                <PlainText text={block.warningBody} />
              </aside>

              {block.notes?.length ? (
                <section className="access-guide__notes">
                  <header>
                    <span className="label">Venir autrement</span>
                    <h2>Train, bus et taxi</h2>
                  </header>
                  <div>
                    {block.notes.map((note, noteIndex) => (
                      <article key={note.id || noteIndex}>
                        <h3>{note.title}</h3>
                        <PlainText text={note.body} />
                        {note.linkLabel && note.linkUrl ? (
                          <a href={note.linkUrl} rel="noreferrer" target="_blank">
                            {note.linkLabel} →
                          </a>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </section>
              ) : null}
            </section>
          )
        }

        return null
      })}
    </div>
  )
}
