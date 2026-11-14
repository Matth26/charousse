import React from 'react'

import { CalendarClient } from '@/components/CalendarClient'
import { getCalendarStages, getPublicStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Calendrier des stages | Charousse',
}

export default async function CalendarPage() {
  // La grille montre tout le mois en cours (stages passes inclus) ; la liste
  // conserve exactement les memes prochains stages qu ailleurs sur le site.
  const [stages, upcoming] = await Promise.all([getCalendarStages(200), getPublicStages(200)])

  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Calendrier</h1>
      </header>

      <CalendarClient stages={stages} upcoming={upcoming} />
    </>
  )
}
