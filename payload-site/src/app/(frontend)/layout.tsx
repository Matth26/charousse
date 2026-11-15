import React from 'react'
import './styles.css'

import { SiteChrome } from '@/components/SiteChrome'
import RefreshPreviewOnSave from '@/components/RefreshPreviewOnSave'
import { getSiteSettings } from '@/lib/settings'

export const metadata = {
  description:
    'Charousse, maison d’accueil sous la falaise dans la vallée de la Sye (Vercors, Drôme). Stages et séjours : yoga, Qi gong, chant, danse, théâtre, méditation, jeûne, randonnées.',
  title: 'Charousse',
}

// Cloudflare Web Analytics : sans cookie, actif seulement si le jeton est defini au build.
const analyticsToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const settings = await getSiteSettings()

  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          // Marque le document comme « JS actif » avant le premier rendu :
          // sans JS, les sections .rv restent visibles au lieu de disparaitre.
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
        />
      </head>
      <body>
        <RefreshPreviewOnSave />
        <SiteChrome
          footer={{ copyright: settings.copyright, email: settings.email, social: settings.social }}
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
