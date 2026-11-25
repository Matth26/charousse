import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import React from 'react'

import { AccessMap } from '@/components/AccessMap'
import { type Annuaire, parseAnnuaire } from '@/lib/annuaire'
import { responsiveImage } from '@/lib/image'
import { safeHref } from '@/lib/url'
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

/** Lien saisi dans l admin : filtre par safeHref, <Link> pour les pages du site. */
export function CmsLink({
  children,
  className,
  external = false,
  href,
}: {
  children: React.ReactNode
  className?: string
  external?: boolean
  href?: null | string
}) {
  const url = href ? safeHref(href) : null
  if (!url) return null
  if (url.startsWith('/')) {
    return (
      <Link className={className} href={url}>
        {children}
      </Link>
    )
  }
  return (
    <a
      className={className}
      href={url}
      {...(external ? { rel: 'noopener noreferrer', target: '_blank' } : {})}
    >
      {children}
    </a>
  )
}

function PlainText({ text }: { text?: null | string }) {
  if (!text) return null

  return text
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)
}

/** Une section de la page « Liens » : titre, puis une entree par ligne. */
function AnnuaireSection({ entries, title }: Annuaire) {
  // Une section sans entree n affiche pas son titre seul.
  if (entries.length === 0) return null

  return (
    <section className="annuaire rv">
      <h2 className="annuaire__titre">{title}</h2>
      <ul className="annuaire__liste">
        {entries.map((entry, index) => (
          <li className="annuaire__entree" key={`${index}-${entry.name}-${entry.href}`}>
            <span className="annuaire__nom">{entry.name}</span>
            {entry.detail ? <span className="annuaire__detail">{entry.detail}</span> : null}
            {entry.href ? (
              <a
                aria-label={`${entry.name} (${entry.label})`}
                className="annuaire__lien"
                href={entry.href}
                {...(entry.href.startsWith('http')
                  ? { rel: 'noopener noreferrer', target: '_blank' }
                  : {})}
              >
                {entry.label}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PageBlocks({
  annuaire = false,
  blocks,
}: {
  annuaire?: boolean
  blocks: Page['blocks']
}) {
  if (!blocks?.length) return null

  return (
    <div className="wrap article page-blocs">
      {blocks.map((block: Block, index) => {
        if (block.blockType === 'textSection') {
          if (!block.content) return null
          const section = annuaire ? parseAnnuaire(block.content) : null
          if (section) return <AnnuaireSection {...section} key={block.id || index} />
          return (
            <div className="prose rv" key={block.id || index}>
              <RichText data={block.content} />
            </div>
          )
        }

        if (block.blockType === 'intro') {
          return (
            <p className="page-intro rv" key={block.id || index}>
              {block.text}
            </p>
          )
        }

        if (block.blockType === 'textImage') {
          const media = typeof block.image === 'object' ? block.image : null
          const img = displayable(media) ? responsiveImage(media) : null
          const portrait = Boolean(media?.width && media?.height && media.height > media.width)
          const classes = [
            'texte-photo',
            block.imageSide === 'left' ? 'texte-photo--gauche' : '',
            portrait ? 'texte-photo--portrait' : '',
            'rv',
          ]
          return (
            <section className={classes.filter(Boolean).join(' ')} key={block.id || index}>
              <div className="texte-photo__texte prose">
                {block.heading ? <h2>{block.heading}</h2> : null}
                {block.content ? <RichText data={block.content} /> : null}
                {block.links?.length ? (
                  <p className="texte-photo__liens">
                    {block.links.map((link, linkIndex) => (
                      <CmsLink className="lien" href={link.url} key={link.id || linkIndex}>
                        {link.label}
                      </CmsLink>
                    ))}
                  </p>
                ) : null}
              </div>
              {img ? (
                <figure className="texte-photo__photo">
                  <img
                    alt={media?.alt || ''}
                    height={img.height}
                    loading="lazy"
                    sizes="(max-width: 800px) 100vw, 640px"
                    src={img.src}
                    srcSet={img.srcSet}
                    width={img.width}
                  />
                </figure>
              ) : null}
            </section>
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
              {images.map((media, mediaIndex) => (
                <Figure
                  key={`${mediaIndex}-${media.id}`}
                  media={media}
                  sizes="(max-width: 700px) 100vw, 50vw"
                />
              ))}
            </div>
          )
        }

        if (block.blockType === 'pricingGrid') {
          return (
            <section className="tarifs-grid rv" key={block.id || index}>
              {block.heading || block.intro ? (
                <header className="tarifs-grid__head">
                  {block.heading ? <h2>{block.heading}</h2> : null}
                  {block.intro ? <p>{block.intro}</p> : null}
                </header>
              ) : null}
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
                      {item.linkLabel ? (
                        <CmsLink className="lien" href={item.linkUrl}>
                          {item.linkLabel}
                        </CmsLink>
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
                <CmsLink className="bouton" href={block.primaryUrl}>
                  {block.primaryLabel}
                </CmsLink>
                {block.secondaryLabel ? (
                  <CmsLink className="lien" href={block.secondaryUrl}>
                    {block.secondaryLabel}
                  </CmsLink>
                ) : null}
              </div>
            </section>
          )
        }

        if (block.blockType === 'accessGuide') {
          return (
            // .rv sur chaque partie : le guide entier est plus haut que l ecran sur mobile.
            <section className="access-guide" key={block.id || index}>
              <div className="access-guide__intro rv">
                <h2>En voiture</h2>
                <PlainText text={block.intro} />
              </div>

              <div className="access-guide__map-panel rv">
                <AccessMap />
                <div className="access-guide__destination">
                  <span className="label">Destination</span>
                  <p>{block.destination}</p>
                  <p className="access-guide__actions">
                    Ouvrir dans{' '}
                    <CmsLink external href={block.wazeUrl}>
                      Waze
                    </CmsLink>{' '}
                    ou{' '}
                    <CmsLink external href={block.googleMapsUrl}>
                      Google Maps
                    </CmsLink>
                  </p>
                </div>
              </div>

              <div className="access-guide__routes">
                {(block.routes || []).map((route, routeIndex) => (
                  <section className="access-route rv" key={route.id || routeIndex}>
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

              {block.warningTitle || block.warningBody ? (
                <aside className="access-guide__warning rv">
                  <div>
                    <span className="label">À retenir</span>
                    {block.warningTitle ? <h2>{block.warningTitle}</h2> : null}
                  </div>
                  <div>
                    <PlainText text={block.warningBody} />
                  </div>
                </aside>
              ) : null}

              {block.notes?.length ? (
                <section className="access-guide__notes rv">
                  <header>
                    <span className="label">Venir autrement</span>
                    <h2>Train, bus et taxi</h2>
                  </header>
                  <div>
                    {block.notes.map((note, noteIndex) => (
                      <article key={note.id || noteIndex}>
                        <h3>{note.title}</h3>
                        <PlainText text={note.body} />
                        {note.linkLabel ? (
                          <CmsLink className="lien" external href={note.linkUrl}>
                            {note.linkLabel}
                          </CmsLink>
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
