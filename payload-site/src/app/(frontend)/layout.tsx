import type { Metadata } from 'next'
import React from 'react'
import './styles.css'

import { SiteChrome } from '@/components/SiteChrome'
import RefreshPreviewOnSave from '@/components/RefreshPreviewOnSave'
import { jsonLd, pageMeta, SITE_TITLE, SITE_URL, siteJsonLd } from '@/lib/seo'
import { getSiteSettings } from '@/lib/settings'

export const metadata: Metadata = {
  ...pageMeta({}),
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: '%s | Charousse',
  },
}

// Cloudflare Web Analytics : sans cookie, actif seulement si le jeton est defini au build.
const analyticsToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const settings = await getSiteSettings()

  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        {/* Polices du titre et du texte courant : decouvertes plus tot que via le CSS. */}
        <link
          as="font"
          crossOrigin="anonymous"
          href="/fonts/cormorant-garamond-500.woff2"
          rel="preload"
          type="font/woff2"
        />
        <link
          as="font"
          crossOrigin="anonymous"
          href="/fonts/alegreya-sans-400.woff2"
          rel="preload"
          type="font/woff2"
        />
        <script
          // Marque le document comme « JS actif » avant le premier rendu :
          // sans JS, les sections .rv restent visibles au lieu de disparaitre.
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: jsonLd(
              siteJsonLd({ email: settings.email, sameAs: settings.social.map((item) => item.url) }),
            ),
          }}
          type="application/ld+json"
        />
      </head>
      <body>
        <RefreshPreviewOnSave />
        <SiteChrome
          footer={{ copyright: settings.copyright, social: settings.social }}
        >
          {children}
        </SiteChrome>
        {analyticsToken && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: analyticsToken })}
          />
        )}
      </body>
    </html>
  )
}
