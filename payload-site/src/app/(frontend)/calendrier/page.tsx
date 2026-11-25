import React from 'react'

import { CalendarClient } from '@/components/CalendarClient'
import { parisTodayISO } from '@/lib/dates'
import { pageMeta } from '@/lib/seo'
import { getSiteSettings } from '@/lib/settings'
import { getCalendarStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  description:
    'Le calendrier des stages et séjours accueillis à Charousse (Vercors, Drôme) : yoga, Qi gong, chant, danse, théâtre, méditation, retraites.',
  path: '/calendrier',
  title: 'Calendrier des stages',
})

export default async function CalendarPage() {
  // Une seule requete : la grille montre tout le mois en cours (stages passes
  // inclus), la liste n en garde que ce qui n est pas termine (heure de Paris).
  const [stages, settings] = await Promise.all([getCalendarStages(200), getSiteSettings()])
  const todayISO = parisTodayISO()
  const upcoming = stages.filter(
    (stage) => (stage.endDate || stage.startDate || '').slice(0, 10) >= todayISO,
  )

  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Calendrier</h1>
      </header>

      <CalendarClient
        contactEmail={settings.email}
        stages={stages}
        todayISO={todayISO}
        upcoming={upcoming}
      />
    </>
  )
}
