import { Button, Hr, Img, Section, Text } from 'react-email'
import React from 'react'

import { toAbsoluteEmailURL } from '@/lib/email-url'
import type { Media, SeasonalIssue } from '@/payload-types'

import { renderLexicalEmail } from './renderLexicalEmail'

type Block = NonNullable<SeasonalIssue['blocks']>[number]

function isMedia(value: number | Media | null | undefined): value is Media {
  return typeof value === 'object' && value !== null && Boolean(value.url)
}

function emailImage(media: Media, siteURL: URL) {
  const image = media.sizes?.lg || media.sizes?.md || media.sizes?.sm || media
  if (!image.url) throw new Error('Une image de la rubrique ne possède pas d’URL publique.')

  return {
    alt: media.alt || '',
    height: image.height || undefined,
    src: toAbsoluteEmailURL(image.url, siteURL),
    width: image.width || undefined,
  }
}

export function getSeasonalEmailImage(media: number | Media, siteURL: URL) {
  if (!isMedia(media)) throw new Error('Les médias doivent être chargés avant le rendu de l’email.')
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
      const content = (
        <>
          <Img
            alt={image.alt}
            height={image.height}
            src={image.src}
            style={{ borderRadius: '4px', display: 'block', height: 'auto', margin: '22px 0 0', width: '100%' }}
            width={image.width}
          />
          {block.caption ? (
            <Text style={{ color: '#6d665f', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '12px', margin: '7px 0 0' }}>
              {block.caption}
            </Text>
          ) : null}
        </>
      )
      return block.link ? (
        <a href={toAbsoluteEmailURL(block.link, siteURL)} key={key}>{content}</a>
      ) : (
        <Section key={key}>{content}</Section>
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
