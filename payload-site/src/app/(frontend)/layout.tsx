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
    <html lang="fr">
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
