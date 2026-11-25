export const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]

const MONTHS_ABBR = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
]

// Indexes par getUTCDay() : 0 = dimanche.
const WEEKDAYS_ABBR = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
const WEEKDAYS_FULL = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

// Un fragment de date : les jours de la semaine sont isoles (weekday: true)
// pour pouvoir etre masques en CSS quand la colonne est trop etroite. Sans
// eux, les fragments restants reforment exactement le format compact.
export type DateToken = { text: string; weekday?: boolean }

export function parseStageDate(value?: string | null) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function monthLabel(index: number, year: number) {
  return `${MONTHS[index]} ${year}`
}

export function compactRangeTokens(start: Date | null, end: Date | null): DateToken[] {
  if (!start) return [{ text: 'Dates à confirmer' }]

  const startDay = start.getUTCDate()
  const startMonth = MONTHS_ABBR[start.getUTCMonth()]
  const startWeekday = WEEKDAYS_ABBR[start.getUTCDay()]

  if (!end || start.getTime() === end.getTime()) {
    return [
      { text: 'le ' },
      { text: `${startWeekday} `, weekday: true },
      { text: `${startDay} ${startMonth}` },
    ]
  }

  const endDay = end.getUTCDate()
  const endMonth = MONTHS_ABBR[end.getUTCMonth()]
  const endWeekday = WEEKDAYS_ABBR[end.getUTCDay()]
  const sameMonth =
    start.getUTCMonth() === end.getUTCMonth() && start.getUTCFullYear() === end.getUTCFullYear()

  return [
    { text: 'du ' },
    { text: `${startWeekday} `, weekday: true },
    { text: sameMonth ? `${startDay} au ` : `${startDay} ${startMonth} au ` },
    { text: `${endWeekday} `, weekday: true },
    { text: `${endDay} ${endMonth}` },
  ]
}

export function compactRange(start: Date | null, end: Date | null) {
  return compactRangeTokens(start, end)
    .map((token) => token.text)
    .join('')
}

export function formatStageDateRange(
  startDate?: string | null,
  endDate?: string | null,
  startTime?: string | null,
  endTime?: string | null,
) {
  if (!startDate) return 'Dates à confirmer'

  const start = parseStageDate(startDate)
  const end = parseStageDate(endDate)

  if (!start) return 'Dates à confirmer'

  const startDay = start.getUTCDate()
  const startMonth = MONTHS[start.getUTCMonth()]
  const startYear = start.getUTCFullYear()
  const startWeekday = WEEKDAYS_FULL[start.getUTCDay()]

  if (!end || start.getTime() === end.getTime()) {
    const hours = formatStageHours({ startTime, endTime })
    return `${startWeekday} ${startDay} ${startMonth}${hours ? `, ${hours}` : ''}`
  }

  const from = startTime ? ` à ${formatTime(startTime)}` : ''
  const to = endTime ? ` à ${formatTime(endTime)}` : ''

  const endDay = end.getUTCDate()
  const endMonth = MONTHS[end.getUTCMonth()]
  const endYear = end.getUTCFullYear()
  const endWeekday = WEEKDAYS_FULL[end.getUTCDay()]

  // Meme annee : on n affiche pas l annee ; elle ne revient que si elle differe.
  if (start.getUTCMonth() === end.getUTCMonth() && startYear === endYear) {
    return `du ${startWeekday} ${startDay}${from} au ${endWeekday} ${endDay} ${endMonth}${to}`
  }

  if (startYear === endYear) {
    return `du ${startWeekday} ${startDay} ${startMonth}${from} au ${endWeekday} ${endDay} ${endMonth}${to}`
  }

  return `du ${startWeekday} ${startDay} ${startMonth} ${startYear}${from} au ${endWeekday} ${endDay} ${endMonth} ${endYear}${to}`
}

/** '17:00' -> '17h', '19:30' -> '19h30'. */
export function formatTime(value?: string | null) {
  if (!value || !/^\d{1,2}:\d{2}$/.test(value.trim())) return ''
  const [hours, minutes] = value.trim().split(':')
  return `${Number(hours)}h${minutes === '00' ? '' : minutes}`
}

type StageTimes = {
  endDate?: string | null
  endTime?: string | null
  startDate?: string | null
  startTime?: string | null
}

// L heure de debut vaut pour le premier jour, celle de fin pour le dernier.
export function formatStageHours({ endDate, endTime, startDate, startTime }: StageTimes) {
  const from = formatTime(startTime)
  const to = formatTime(endTime)
  const sameDay = !endDate || endDate.slice(0, 10) === startDate?.slice(0, 10)

  if (!sameDay) {
    return [from && `arrivée à ${from}`, to && `départ à ${to}`].filter(Boolean).join(', ')
  }
  if (from && to) return `de ${from} à ${to}`
  if (from) return `à ${from}`
  return to ? `jusqu’à ${to}` : ''
}

/** Current date 'YYYY-MM-DD' in Europe/Paris timezone. */
export function parisTodayISO(now: Date = new Date()): string {
  // en-CA formate en YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(now)
}

/** First day of current month 'YYYY-MM-01' in Europe/Paris timezone. */
export function parisMonthStartISO(now: Date = new Date()): string {
  return `${parisTodayISO(now).slice(0, 7)}-01`
}
