import React from 'react'

import { CalendarClient } from '@/components/CalendarClient'
import { getPublicStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Calendrier des stages | Charousse',
}

export default async function CalendarPage() {
  const stages = await getPublicStages(200)

  return (
    <>
      <header className="wrap entete-page">
        <span className="label entete-page__label">Yoga, Qi gong, méditation et retraites</span>
        <h1 className="entete-page__titre">Calendrier</h1>
      </header>

      <CalendarClient stages={stages} />
    </>
  )
}
