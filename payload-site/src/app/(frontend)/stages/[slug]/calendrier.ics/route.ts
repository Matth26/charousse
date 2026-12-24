import { buildIcsCalendar, icsResponse } from '@/lib/ics'
import { getStageBySlug, stageToIcsStage } from '@/lib/stages'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{
    slug: string
  }>
}

// Export iCalendar d un stage individuel pour l ajouter directement a Apple Calendrier, Outlook, etc.
export async function GET(_request: Request, { params }: Props) {
  const { slug } = await params
  const stage = await getStageBySlug(slug)

  if (!stage || stage.kind === 'available' || stage.kind === 'closed' || !stage.startDate) {
    return new Response('Stage introuvable.', { status: 404 })
  }

  const ics = buildIcsCalendar([stageToIcsStage(stage)], { mode: 'single' })
  const safeSlug = stage.slug.replace(/[^a-z0-9-]/gi, '') || 'stage'

  return icsResponse(ics, `charousse-${safeSlug}.ics`, { download: true })
}
