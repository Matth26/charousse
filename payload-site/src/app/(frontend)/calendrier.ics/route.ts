import { buildIcsCalendar, icsResponse } from '@/lib/ics'
import { getIcsStages } from '@/lib/stages'

export const dynamic = 'force-dynamic'

// Flux iCalendar (RFC 5545) de tous les stages publies : abonnement (webcal/https) ou telechargement (?download=1).
export async function GET(request: Request) {
  const stages = await getIcsStages(200)
  const download = new URL(request.url).searchParams.get('download') === '1'
  const ics = buildIcsCalendar(stages, { mode: 'feed' })

  return icsResponse(ics, 'charousse-calendrier.ics', { download })
}
