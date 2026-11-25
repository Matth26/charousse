import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type { SiteSetting } from '@/payload-types'
import { EMAIL, INSTAGRAM_URL } from '@/lib/site'

export type SiteSettings = {
  siteName: string
  copyright: string | null
  email: string
  social: { label: string; url: string }[]
}

const DEFAULTS: SiteSettings = {
  siteName: 'Charousse',
  copyright: null,
  email: EMAIL,
  social: [{ label: 'Instagram', url: INSTAGRAM_URL }],
}

// Une requete par rendu : le layout et la page la partagent.
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const payload = await getPayload({ config: configPromise })
  const settings = (await payload.findGlobal({
    slug: 'site-settings' as never,
    depth: 0,
  })) as SiteSetting

  const social = (settings.socialProfiles || [])
    .filter((profile) => profile.url)
    .map((profile) => ({ label: profile.profileType || 'Lien', url: profile.url as string }))

  return {
    siteName: settings.siteName || DEFAULTS.siteName,
    copyright: settings.copyright || DEFAULTS.copyright,
    email: settings.contactEmail || DEFAULTS.email,
    social: social.length ? social : DEFAULTS.social,
  }
})
