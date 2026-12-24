import { absoluteURL, SITE_URL } from '@/lib/seo'
import { ASSOCIATION } from '@/lib/site'

export type IcsStage = {
  endDate?: string | null
  endTime?: string | null
  id: number | string
  kind?: string | null
  organizerName?: string | null
  slug: string
  startDate?: string | null
  startTime?: string | null
  status?: string | null
  summary?: string | null
  title: string
  updatedAt?: string | null
}

export const CHAROUSSE_LOCATION = `Gîte Charousse, ${ASSOCIATION.address}, France`
const CHAROUSSE_GEO = '44.799782;5.100927'
const DEFAULT_CALENDAR_NAME = 'Stages à Charousse'
const DEFAULT_CALENDAR_DESC =
  'Calendrier des stages et séjours accueillis à Charousse (Vercors, Drôme).'

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^(\d{1,2}):(\d{2})$/

const textEncoder = new TextEncoder()

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLocaleLowerCase('fr')
}

function parseTime(value?: string | null): { hours: number; minutes: number } | null {
  if (!value) return null
  const match = TIME_RE.exec(value.trim())
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return { hours, minutes }
}

function parseDayISO(value?: string | null): string | null {
  const day = value?.slice(0, 10)
  return day && DAY_RE.test(day) ? day : null
}

/** Retourne le decalage Europe/Paris en minutes (ex. +60 en hiver, +120 en ete) pour un instant donne. */
function parisOffsetMinutes(instant: Date): number {
  const part = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Paris',
    timeZoneName: 'longOffset',
  })
    .formatToParts(instant)
    .find((entry) => entry.type === 'timeZoneName')
    ?.value

  // Format attendu : 'GMT+01:00' ou 'GMT+02:00'.
  const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(part || '')
  if (!match) return 60
  const sign = match[1] === '-' ? -1 : 1
  return sign * (Number(match[2]) * 60 + Number(match[3]))
}

/**
 * Convertit une date et une heure locales (Europe/Paris) en instant UTC.
 * Passe en deux temps pour rester exact meme un jour de changement d heure.
 */
export function parisWallTimeToUtc(dayISO: string, timeHM: string): Date {
  const [year, month, day] = dayISO.split('-').map(Number)
  const parsed = parseTime(timeHM)
  const hours = parsed?.hours ?? 0
  const minutes = parsed?.minutes ?? 0

  const wallAsUtc = Date.UTC(year, month - 1, day, hours, minutes, 0)
  const firstOffset = parisOffsetMinutes(new Date(wallAsUtc))
  const firstGuess = wallAsUtc - firstOffset * 60_000
  const refinedOffset = parisOffsetMinutes(new Date(firstGuess))
  return new Date(wallAsUtc - refinedOffset * 60_000)
}

export function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  )
}

function formatDateOnly(dayISO: string): string {
  return dayISO.replace(/-/g, '')
}

function addDaysISO(dayISO: string, days: number): string {
  const [year, month, day] = dayISO.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

/** Echappement des caracteres reserves RFC 5545 pour les valeurs de type TEXT. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

/** Plie une ligne iCalendar a 75 octets UTF-8 maximum sans couper au milieu d un caractere. */
export function foldIcsLine(line: string, maxOctets = 75): string {
  if (textEncoder.encode(line).length <= maxOctets) return line

  const chunks: string[] = []
  let current = ''
  let currentBytes = 0
  let limit = maxOctets

  for (const char of line) {
    const charBytes = textEncoder.encode(char).length
    if (currentBytes + charBytes > limit && current.length > 0) {
      chunks.push(current)
      current = char
      currentBytes = charBytes
      // Les lignes de continuation commencent par un espace (1 octet).
      limit = maxOctets - 1
    } else {
      current += char
      currentBytes += charBytes
    }
  }

  if (current) chunks.push(current)
  return chunks.join('\r\n ')
}

export type StageEventDates =
  | { allDay: true; dtEnd: string; dtStart: string }
  | { allDay: false; dtEnd: string; dtStart: string }

/**
 * Calcule DTSTART et DTEND pour un stage.
 * - Sans heure de debut : evenement sur la journee entiere (DTEND exclusif, J+1).
 * - Avec heure de debut : horaire precis converti de Europe/Paris vers UTC.
 */
export function stageEventDates(
  stage: Pick<IcsStage, 'endDate' | 'endTime' | 'startDate' | 'startTime'>,
): StageEventDates | null {
  const startDay = parseDayISO(stage.startDate)
  if (!startDay) return null

  const rawEndDay = parseDayISO(stage.endDate)
  const endDay = rawEndDay && rawEndDay >= startDay ? rawEndDay : startDay

  const startTime = parseTime(stage.startTime)
  const endTime = parseTime(stage.endTime)

  if (!startTime) {
    return {
      allDay: true,
      dtEnd: formatDateOnly(addDaysISO(endDay, 1)),
      dtStart: formatDateOnly(startDay),
    }
  }

  const startUtc = parisWallTimeToUtc(startDay, `${pad2(startTime.hours)}:${pad2(startTime.minutes)}`)

  let endUtc: Date
  if (endTime) {
    endUtc = parisWallTimeToUtc(endDay, `${pad2(endTime.hours)}:${pad2(endTime.minutes)}`)
  } else if (endDay > startDay) {
    // Horaire de depart habituel a Charousse quand seul le debut est renseigne.
    endUtc = parisWallTimeToUtc(endDay, '16:00')
  } else {
    endUtc = new Date(startUtc.getTime() + 60 * 60_000)
  }

  if (endUtc.getTime() <= startUtc.getTime()) {
    endUtc = new Date(startUtc.getTime() + 60 * 60_000)
  }

  return {
    allDay: false,
    dtEnd: formatUtcStamp(endUtc),
    dtStart: formatUtcStamp(startUtc),
  }
}

export function stageEventTitle(stage: Pick<IcsStage, 'status' | 'title'>): string {
  const title = stage.title.trim()
  return stage.status === 'full' ? `${title} (complet)` : title
}

export function buildStageDescription(stage: IcsStage, stageUrl: string): string {
  const lines: string[] = []
  const summary = stage.summary?.trim() || ''

  if (summary && normalize(summary) !== normalize(stage.title)) {
    lines.push(summary)
  }
  if (stage.organizerName?.trim()) {
    lines.push(`Proposé par ${stage.organizerName.trim()}`)
  }
  if (stage.status === 'full') {
    lines.push('Statut : complet')
  }
  lines.push(`Plus d’informations : ${stageUrl}`)

  return lines.join('\n\n')
}

function siteHostname(): string {
  try {
    return new URL(SITE_URL).hostname
  } catch {
    return 'charousse.fr'
  }
}

function isExportableStage(stage: IcsStage): boolean {
  return stage.kind !== 'available' && stage.kind !== 'closed'
}

export function buildIcsCalendar(
  stages: IcsStage[],
  options: {
    calendarDescription?: string
    calendarName?: string
    mode?: 'feed' | 'single'
    now?: Date
  } = {},
): string {
  const mode = options.mode ?? 'feed'
  const now = options.now ?? new Date()
  const nowStamp = formatUtcStamp(now)
  const host = siteHostname()
  const calendarName = options.calendarName ?? DEFAULT_CALENDAR_NAME
  const calendarDescription = options.calendarDescription ?? DEFAULT_CALENDAR_DESC

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Charousse//Calendrier des stages//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ]

  if (mode === 'feed') {
    lines.push(
      `NAME:${escapeIcsText(calendarName)}`,
      `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
      `DESCRIPTION:${escapeIcsText(calendarDescription)}`,
      `X-WR-CALDESC:${escapeIcsText(calendarDescription)}`,
      'X-WR-TIMEZONE:Europe/Paris',
      'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
      'X-PUBLISHED-TTL:PT12H',
    )
  }

  for (const stage of stages) {
    if (!isExportableStage(stage)) continue
    const dates = stageEventDates(stage)
    if (!dates) continue

    const stageUrl = absoluteURL(`/stages/${stage.slug}`)
    const updated = stage.updatedAt ? new Date(stage.updatedAt) : null
    const validUpdated = updated && !Number.isNaN(updated.getTime()) ? updated : null

    lines.push('BEGIN:VEVENT')
    lines.push(`UID:stage-${stage.id}@${host}`)
    lines.push(`DTSTAMP:${validUpdated ? formatUtcStamp(validUpdated) : nowStamp}`)
    if (validUpdated) {
      lines.push(`LAST-MODIFIED:${formatUtcStamp(validUpdated)}`)
    }

    if (dates.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${dates.dtStart}`)
      lines.push(`DTEND;VALUE=DATE:${dates.dtEnd}`)
    } else {
      lines.push(`DTSTART:${dates.dtStart}`)
      lines.push(`DTEND:${dates.dtEnd}`)
    }

    lines.push(`SUMMARY:${escapeIcsText(stageEventTitle(stage))}`)
    lines.push(`DESCRIPTION:${escapeIcsText(buildStageDescription(stage, stageUrl))}`)
    lines.push(`LOCATION:${escapeIcsText(CHAROUSSE_LOCATION)}`)
    lines.push(`GEO:${CHAROUSSE_GEO}`)
    lines.push(`URL:${stageUrl}`)
    lines.push('STATUS:CONFIRMED')
    // Flux d abonnement : ne bloque pas toute l annee comme « Occupe » dans l agenda de l abonne.
    lines.push(`TRANSP:${mode === 'single' ? 'OPAQUE' : 'TRANSPARENT'}`)
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')

  return `${lines.map((line) => foldIcsLine(line)).join('\r\n')}\r\n`
}

export function webcalUrl(feedUrl: string): string {
  return feedUrl.replace(/^https?:\/\//i, 'webcal://')
}

export function googleCalendarSubscribeUrl(feedUrl: string): string {
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl(feedUrl))}`
}

export function googleCalendarStageUrl(stage: IcsStage): string | null {
  if (!isExportableStage(stage)) return null
  const dates = stageEventDates(stage)
  if (!dates) return null

  const stageUrl = absoluteURL(`/stages/${stage.slug}`)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    ctz: 'Europe/Paris',
    dates: `${dates.dtStart}/${dates.dtEnd}`,
    details: buildStageDescription(stage, stageUrl),
    location: CHAROUSSE_LOCATION,
    text: stageEventTitle(stage),
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function icsResponse(
  body: string,
  filename: string,
  options: { download?: boolean } = {},
): Response {
  const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '-')
  const disposition = options.download ? 'attachment' : 'inline'

  return new Response(body, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
      'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
      'Content-Type': 'text/calendar; charset=utf-8',
      'X-Robots-Tag': 'noindex',
    },
  })
}
