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

export function formatStageDateRange(startDate?: string | null, endDate?: string | null) {
  if (!startDate) return 'Dates à confirmer'

  const start = parseStageDate(startDate)
  const end = parseStageDate(endDate)

  if (!start) return 'Dates à confirmer'

  const startDay = start.getUTCDate()
  const startMonth = MONTHS[start.getUTCMonth()]
  const startYear = start.getUTCFullYear()
  const startWeekday = WEEKDAYS_FULL[start.getUTCDay()]

  if (!end || start.getTime() === end.getTime()) {
    return `${startWeekday} ${startDay} ${startMonth}`
  }

  const endDay = end.getUTCDate()
  const endMonth = MONTHS[end.getUTCMonth()]
  const endYear = end.getUTCFullYear()
  const endWeekday = WEEKDAYS_FULL[end.getUTCDay()]

  // Meme annee : on n affiche pas l annee ; elle ne revient que si elle differe.
  if (start.getUTCMonth() === end.getUTCMonth() && startYear === endYear) {
    return `du ${startWeekday} ${startDay} au ${endWeekday} ${endDay} ${endMonth}`
  }

  if (startYear === endYear) {
    return `du ${startWeekday} ${startDay} ${startMonth} au ${endWeekday} ${endDay} ${endMonth}`
  }

  return `du ${startWeekday} ${startDay} ${startMonth} ${startYear} au ${endWeekday} ${endDay} ${endMonth} ${endYear}`
}
