import { Button, Hr, Img, Link, Section, Text } from 'react-email'
import React from 'react'

import { EmailValidationError, toAbsoluteEmailURL } from '@/lib/email-url'
import { cloudflareEmailImageURL } from '@/lib/image'
import type { Media, SeasonalIssue } from '@/payload-types'

import { renderLexicalEmail } from './renderLexicalEmail'

type Block = NonNullable<SeasonalIssue['blocks']>[number]

function isMedia(value: number | Media | null | undefined): value is Media {
  return typeof value === 'object' && value !== null && Boolean(value.url)
}

/** Inner width of the 600px email container; Outlook desktop uses the literal width/height attributes. */
export const EMAIL_CONTENT_WIDTH = 544
const EMAIL_IMAGE_MAX_WIDTH = EMAIL_CONTENT_WIDTH * 2

function emailImage(media: Media, siteURL: URL) {
  const image = [media.sizes?.md, media.sizes?.lg, media.sizes?.sm].find((size) => size?.url) || media
  if (!image.url) throw new EmailValidationError('Une image de la rubrique ne possède pas d’URL publique.')

  const width = image.width ? Math.min(image.width, EMAIL_CONTENT_WIDTH) : undefined
  const height = width && image.height && image.width ? Math.round((image.height / image.width) * width) : undefined

  const mimeType = image.mimeType || media.mimeType
  const isWebp = mimeType === 'image/webp' || /\.webp(?:$|\?)/i.test(image.url)
  const needsTransform =
    process.env.NODE_ENV === 'production' &&
    image.url.startsWith('/') &&
    !image.url.startsWith('/cdn-cgi/image/') &&
    (isWebp || !image.width || image.width > EMAIL_IMAGE_MAX_WIDTH)

  const resolvedPath = needsTransform
    ? cloudflareEmailImageURL(image.url, EMAIL_IMAGE_MAX_WIDTH, mimeType)
    : image.url

  return {
    alt: media.alt || '',
    height,
    src: toAbsoluteEmailURL(resolvedPath, siteURL),
    width,
  }
}

export function getSeasonalEmailImage(media: number | Media, siteURL: URL) {
  if (!isMedia(media)) throw new EmailValidationError('Les médias doivent être chargés avant le rendu de l’email.')
  return emailImage(media, siteURL)
}

export function renderSeasonalBlocks(blocks: SeasonalIssue['blocks'], siteURL: URL) {
  return (blocks || []).map((block: Block, index) => {
    const key = block.id || index

    if (block.blockType === 'textSection') {
      return <Section key={key}>{renderLexicalEmail(block.content, siteURL)}</Section>
    }

    if (block.blockType === 'image') {
      const image = getSeasonalEmailImage(block.image, siteURL)
      const caption = block.caption || (typeof block.image === 'object' ? block.image.caption : null)
      const img = (
        <Img
          alt={image.alt}
          height={image.height}
          src={image.src}
          style={{ borderRadius: '4px', display: 'block', height: 'auto', margin: '22px 0 0', width: '100%' }}
          width={image.width}
        />
      )
      return (
        <Section key={key}>
          {block.link ? <Link href={toAbsoluteEmailURL(block.link, siteURL)}>{img}</Link> : img}
          {caption ? (
            <Text style={{ color: '#6d665f', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '12px', margin: '7px 0 0' }}>
              {caption}
            </Text>
          ) : null}
        </Section>
      )
    }

    if (block.blockType === 'quote') {
      return (
        <Section key={key} style={{ borderLeft: '2px solid #a74928', marginTop: '26px', paddingLeft: '20px' }}>
          <Text style={{ color: '#2d2925', fontFamily: 'Georgia, Times New Roman, serif', fontSize: '22px', fontStyle: 'italic', lineHeight: '31px', margin: '0' }}>
            {block.quote}
          </Text>
          {block.source ? (
            <Text style={{ color: '#6d665f', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '13px', margin: '10px 0 0' }}>
              — {block.source}
            </Text>
          ) : null}
        </Section>
      )
    }

    if (block.blockType === 'callToAction') {
      const secondary = block.variant === 'secondary'
      return (
        <Section key={key} style={{ margin: '26px 0', textAlign: 'center' }}>
          <Button
            href={toAbsoluteEmailURL(block.url, siteURL)}
            style={{
              backgroundColor: secondary ? '#fbfaf7' : '#a74928',
              border: secondary ? '1px solid #a74928' : '0',
              borderRadius: '3px',
              color: secondary ? '#a74928' : '#ffffff',
              fontFamily: 'Arial, Helvetica, sans-serif',
              fontSize: '14px',
              fontWeight: 'bold',
              padding: '12px 20px',
              textDecoration: 'none',
            }}
          >
            {block.label}
          </Button>
        </Section>
      )
    }

    if (block.blockType === 'divider') {
      return <Hr key={key} style={{ borderColor: '#ded7ce', margin: '30px 0' }} />
    }

    return null
  })
}
