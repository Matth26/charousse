import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { renderLexicalEmail } from '@/emails/renderLexicalEmail'
import { renderSeasonalBlocks } from '@/emails/renderSeasonalBlocks'

import {
  createBrevoCampaignDraft,
  getBrevoConfig,
  type BrevoConfig,
} from '@/lib/brevo/client'
import { getPublicSiteURL, toAbsoluteEmailURL } from '@/lib/email-url'
import { SeasonalEmailRenderError, renderSeasonalEmail } from '@/lib/render-seasonal-email'
import { computeSeasonalEmailHash } from '@/lib/seasonal-email-hash'
import { isValidSlug, slugify } from '@/lib/slug'
import type { Media, SeasonalIssue } from '@/payload-types'

const media: Media = {
  alt: 'La maison de Charousse',
  createdAt: '2026-07-11T12:00:00.000Z',
  filename: 'charousse.jpg',
  height: 900,
  id: 1,
  sizes: {
    lg: { height: 900, url: '/api/media/file/charousse-lg.jpg', width: 1600 },
  },
  updatedAt: '2026-07-11T12:00:00.000Z',
  url: '/api/media/file/charousse.jpg',
  width: 1600,
}

function issueFixture(): SeasonalIssue {
  return {
    _status: 'draft',
    blocks: [
      {
        blockType: 'textSection',
        content: {
          root: {
            children: [
              {
                children: [
                  { format: 1, text: 'Bonjour <script>alert(1)</script>', type: 'text', version: 1 },
                ],
                direction: null,
                format: '',
                indent: 0,
                type: 'paragraph',
                version: 1,
              },
            ],
            direction: null,
            format: '',
            indent: 0,
            type: 'root',
            version: 1,
          },
        },
      },
      { blockType: 'image', image: media, link: '/presentation' },
      { blockType: 'quote', quote: 'Prendre le temps.', source: 'Charousse' },
      { blockType: 'callToAction', label: 'Découvrir', url: '/presentation', variant: 'primary' },
      { blockType: 'divider' },
    ],
    createdAt: '2026-07-11T12:00:00.000Z',
    emailPreviewText: 'Les nouvelles de Charousse.',
    emailSubject: 'Été à Charousse',
    emailWebLinkLabel: 'Lire sur le site',
    excerpt: 'Les nouvelles de la maison et de la vallée.',
    heroImage: media,
    id: 10,
    season: 'ete',
    slug: 'ete-2026',
    title: 'Été 2026',
    updatedAt: '2026-07-11T12:00:00.000Z',
    year: 2026,
  }
}

describe('seasonal email helpers', () => {
  it('creates and validates stable slugs', () => {
    expect(slugify(' Été à Charousse — 2026 ')).toBe('ete-a-charousse-2026')
    expect(isValidSlug('ete-a-charousse-2026')).toBe(true)
    expect(isValidSlug('Été 2026')).toBe(false)
  })

  it('normalizes relative email URLs and rejects unsafe values', () => {
    const siteURL = getPublicSiteURL('https://charousse.fr')
    expect(toAbsoluteEmailURL('/rubrique/ete-2026', siteURL)).toBe('https://charousse.fr/rubrique/ete-2026')
    expect(() => toAbsoluteEmailURL('javascript:alert(1)', siteURL)).toThrow(/http ou https/)
    expect(() => toAbsoluteEmailURL('//untrusted.test', siteURL)).toThrow(/protocole implicite/)
  })

  it('hashes the final HTML and Brevo campaign settings deterministically', async () => {
    const input = {
      html: '<html>\r\n  <img alt="Maison" />\r\n</html>',
      previewText: 'Les nouvelles de Charousse.',
      senderID: 17,
      subject: 'Été à Charousse',
    }
    const first = await computeSeasonalEmailHash(input)
    const normalizedWhitespace = await computeSeasonalEmailHash({ ...input, html: '<html>\n  <img alt="Maison" />\n</html>' })
    const changedAltText = await computeSeasonalEmailHash({ ...input, html: '<html>\n  <img alt="La maison de Charousse" />\n</html>' })
    const changedSubject = await computeSeasonalEmailHash({ ...input, subject: 'Automne à Charousse' })
    const changedSender = await computeSeasonalEmailHash({ ...input, senderID: 18 })

    expect(normalizedWhitespace).toBe(first)
    expect(changedAltText).not.toBe(first)
    expect(changedSubject).not.toBe(first)
    expect(changedSender).not.toBe(first)
  })

  it('renders safe HTML with literal Brevo placeholders', async () => {
    const previousURL = process.env.PUBLIC_SITE_URL
    process.env.PUBLIC_SITE_URL = 'https://charousse.fr'
    try {
      const { html } = await renderSeasonalEmail(issueFixture())
      expect(html).toContain('{{ mirror }}')
      expect(html).toContain('{{ unsubscribe }}')
      expect(html).toContain('https://charousse.fr/api/media/file/charousse-lg.jpg')
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
      expect(html).not.toContain('<script>alert(1)</script>')
    } finally {
      if (previousURL === undefined) delete process.env.PUBLIC_SITE_URL
      else process.env.PUBLIC_SITE_URL = previousURL
    }
  })

  it('renders the complete email without a hero image', async () => {
    const previousURL = process.env.PUBLIC_SITE_URL
    process.env.PUBLIC_SITE_URL = 'https://charousse.fr'
    try {
      const issue = issueFixture()
      const { html } = await renderSeasonalEmail({
        ...issue,
        blocks: issue.blocks?.filter((block) => block.blockType !== 'image'),
        heroImage: null,
      })
      expect(html).toContain('Été 2026')
      expect(html).toContain(issue.title)
      expect(html).toContain('{{ unsubscribe }}')
      expect(html).not.toContain('charousse-lg.jpg')
    } finally {
      if (previousURL === undefined) delete process.env.PUBLIC_SITE_URL
      else process.env.PUBLIC_SITE_URL = previousURL
    }
  })
})

describe('Brevo client', () => {
  it('validates the numeric sender ID', () => {
    expect(getBrevoConfig({ BREVO_API_KEY: 'secret', BREVO_SENDER_ID: '17' }).senderID).toBe(17)
    expect(() => getBrevoConfig({ BREVO_API_KEY: 'secret', BREVO_SENDER_ID: 'sender' })).toThrow(
      /numérique positif/,
    )
  })

  it('creates an empty-recipient campaign draft without exposing API configuration', async () => {
    const fetchImpl = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body)) as Record<string, unknown>
      expect(payload).not.toHaveProperty('recipients')
      expect(payload.sender).toEqual({ id: 17 })
      expect(payload.htmlContent).toBe('<html>email</html>')
      return new Response(JSON.stringify({ id: 94 }), { status: 201 })
    }) as unknown as typeof fetch
    const config: BrevoConfig = {
      apiBaseURL: 'https://brevo.test/v3',
      apiKey: 'secret',
      senderID: 17,
    }

    await expect(
      createBrevoCampaignDraft(
        { htmlContent: '<html>email</html>', name: 'Rubrique', previewText: 'Préheader', subject: 'Objet' },
        { config, fetchImpl },
      ),
    ).resolves.toEqual({ id: 94 })
    expect(fetchImpl).toHaveBeenCalledOnce()
  })
})

function toHTML(node: React.ReactNode) {
  return renderToStaticMarkup(React.createElement(React.Fragment, null, node))
}

const text = (value: string, format = 0) => ({ format, text: value, type: 'text' })
const link = (url: string, label: string) => ({ children: [text(label)], fields: { linkType: 'custom', url }, type: 'link' })

describe('seasonal email rendering regressions', () => {
  const siteURL = new URL('https://charousse.fr')

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('renders Payload Lexical links, headings, lists, italics and line breaks', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const html = toHTML(
      renderLexicalEmail(
        {
          root: {
            children: [
              { children: [text('Titre')], tag: 'h2', type: 'heading' },
              {
                children: [
                  link('https://charousse.fr/calendrier', 'absolu'),
                  link('/calendrier', 'relatif'),
                  link('mailto:contact@charousse.fr', 'écrire'),
                  link('javascript:alert(1)', 'piège'),
                  { type: 'linebreak' },
                  text('penché', 2),
                ],
                type: 'paragraph',
              },
              { children: [{ children: [text('un')], type: 'listitem' }], listType: 'bullet', type: 'list' },
              {
                children: [
                  {
                    children: [text('page')],
                    fields: { doc: { relationTo: 'stages', value: { slug: 'vannerie' } }, linkType: 'internal' },
                    type: 'link',
                  },
                ],
                type: 'paragraph',
              },
            ],
            type: 'root',
          },
        },
        siteURL,
      ),
    )
    expect(html).toContain('<h2')
    expect(html).toContain('href="https://charousse.fr/calendrier"')
    expect(html.match(/href="https:\/\/charousse.fr\/calendrier"/g)).toHaveLength(2)
    expect(html).toContain('href="mailto:contact@charousse.fr"')
    expect(html).toContain('href="https://charousse.fr/stages/vannerie"')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('piège')
    expect(html).toContain('<br/>')
    expect(html).toContain('<em>penché</em>')
    expect(html).toMatch(/<ul[^>]*><li[^>]*>un<\/li><\/ul>/)
  })

  it('validates email URLs against bypasses without blocking public hosts', () => {
    vi.stubEnv('NODE_ENV', 'production')
    expect(toAbsoluteEmailURL('https://fdsea26.fr', siteURL)).toBe('https://fdsea26.fr/')
    expect(toAbsoluteEmailURL('  /calendrier ', siteURL)).toBe('https://charousse.fr/calendrier')
    expect(toAbsoluteEmailURL('mailto:contact@charousse.fr', siteURL)).toBe('mailto:contact@charousse.fr')
    expect(() => toAbsoluteEmailURL('/\\evil.com', siteURL)).toThrow(/protocole implicite/)
    expect(() => toAbsoluteEmailURL('https://[::ffff:127.0.0.1]/', siteURL)).toThrow(/publics/)
    expect(() => toAbsoluteEmailURL('https://100.64.0.1/', siteURL)).toThrow(/publics/)
    expect(() => toAbsoluteEmailURL('https://0.0.0.0/', siteURL)).toThrow(/publics/)
    expect(() => toAbsoluteEmailURL('mailto:a@b.fr?bcc=x@y.fr', siteURL)).toThrow(/mailto/)
    expect(() => getPublicSiteURL('mailto:contact@charousse.fr')).toThrow(/http ou https/)
  })

  it('keeps linked images in a table with the caption outside the link and caps their width', () => {
    const html = toHTML(
      renderSeasonalBlocks(
        [{ blockType: 'image', image: { ...media, caption: 'Légende du média' }, link: '/presentation' }],
        siteURL,
      ),
    )
    expect(html).toMatch(/<table[^>]*><tbody><tr><td><a /)
    expect(html).toMatch(/<a [^>]*href="https:\/\/charousse.fr\/presentation"[^>]*><img [^>]*><\/a><p/)
    expect(html).toContain('Légende du média')
    const width = Number(/width="(\d+)"/.exec(html.slice(html.indexOf('<img')))?.[1])
    expect(width).toBeLessThanOrEqual(544)
    expect(html).toContain('height="306"')
  })

  it('surfaces validation errors as render errors', async () => {
    vi.stubEnv('PUBLIC_SITE_URL', 'ftp://charousse.fr')
    await expect(renderSeasonalEmail(issueFixture())).rejects.toBeInstanceOf(SeasonalEmailRenderError)
    await expect(renderSeasonalEmail(issueFixture())).rejects.toThrow(/http ou https/)
  })

  it('converts WebP and oversized email images via Cloudflare in production while keeping PNG and sized JPEG', () => {
    vi.stubEnv('NODE_ENV', 'production')

    const webpHtml = toHTML(
      renderSeasonalBlocks(
        [
          {
            blockType: 'image',
            image: {
              ...media,
              filename: 'jardin.webp',
              mimeType: 'image/webp',
              sizes: undefined,
              url: '/api/media/file/jardin.webp',
              width: 800,
            },
          },
        ],
        siteURL,
      ),
    )
    expect(webpHtml).toContain(
      'src="https://charousse.fr/cdn-cgi/image/width=1088,fit=scale-down,format=jpeg,quality=82,onerror=redirect/api/media/file/jardin.webp"',
    )

    const pngHtml = toHTML(
      renderSeasonalBlocks(
        [
          {
            blockType: 'image',
            image: {
              ...media,
              filename: 'plan.png',
              mimeType: 'image/png',
              sizes: undefined,
              url: '/api/media/file/plan.png',
              width: 2000,
            },
          },
        ],
        siteURL,
      ),
    )
    expect(pngHtml).toContain(
      'src="https://charousse.fr/cdn-cgi/image/width=1088,fit=scale-down,quality=82,onerror=redirect/api/media/file/plan.png"',
    )

    const sizedJpegHtml = toHTML(
      renderSeasonalBlocks(
        [
          {
            blockType: 'image',
            image: {
              ...media,
              mimeType: 'image/jpeg',
              sizes: {
                md: { height: 683, mimeType: 'image/jpeg', url: '/api/media/file/charousse-md.jpg', width: 1024 },
              },
            },
          },
        ],
        siteURL,
      ),
    )
    expect(sizedJpegHtml).toContain('src="https://charousse.fr/api/media/file/charousse-md.jpg"')
    expect(sizedJpegHtml).not.toContain('/cdn-cgi/image/')
  })
})
