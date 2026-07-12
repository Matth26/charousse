import { describe, expect, it, vi } from 'vitest'

import {
  createBrevoCampaignDraft,
  getBrevoConfig,
  type BrevoConfig,
} from '@/lib/brevo/client'
import { getPublicSiteURL, toAbsoluteEmailURL } from '@/lib/email-url'
import { renderSeasonalEmail } from '@/lib/render-seasonal-email'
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
