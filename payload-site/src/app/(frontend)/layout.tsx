import React from 'react'
import './styles.css'

import { SiteChrome } from '@/components/SiteChrome'
import { getSiteSettings } from '@/lib/settings'

export const metadata = {
  description:
    'Lieu privilégié au coeur de la Nature pour les pratiques de yoga, Qi gong, méditation et retraites dans le Vercors.',
  title: 'Charousse',
}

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
        <SiteChrome
          footer={{ copyright: settings.copyright, email: settings.email, social: settings.social }}
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  )
}
