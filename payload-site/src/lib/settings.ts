import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { Media, SiteSetting } from '@/payload-types'
import { EMAIL, INSTAGRAM_URL } from '@/lib/site'

export type SiteSettings = {
  siteName: string
  copyright: string | null
  email: string
  heroImage: Media | null
  social: { label: string; url: string }[]
}

const DEFAULTS: SiteSettings = {
  siteName: 'Charousse',
  copyright: null,
  email: EMAIL,
  heroImage: null,
  social: [{ label: 'Instagram', url: INSTAGRAM_URL }],
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const payload = await getPayload({ config: configPromise })
  const settings = (await payload.findGlobal({
    slug: 'site-settings' as never,
    depth: 1,
  })) as SiteSetting

  const social = (settings.socialProfiles || [])
    .filter((profile) => profile.url)
    .map((profile) => ({ label: profile.profileType || 'Lien', url: profile.url as string }))

  return {
    siteName: settings.siteName || DEFAULTS.siteName,
    copyright: settings.copyright || DEFAULTS.copyright,
    email: settings.contactEmail || DEFAULTS.email,
    heroImage: typeof settings.heroImage === 'object' ? settings.heroImage : null,
    social: social.length ? social : DEFAULTS.social,
  }
}
