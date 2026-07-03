const MONTHS = [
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

export function parseStageDate(value?: string | null) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function monthLabel(index: number, year: number) {
  return `${MONTHS[index]} ${year}`
}

export function compactRange(start: Date | null, end: Date | null) {
  if (!start) return 'Dates à confirmer'

  const startDay = start.getUTCDate()
  const startMonth = MONTHS_ABBR[start.getUTCMonth()]

  if (!end || start.getTime() === end.getTime()) {
    return `le ${startDay} ${startMonth}`
  }

  const endDay = end.getUTCDate()
  const endMonth = MONTHS_ABBR[end.getUTCMonth()]

  if (start.getUTCMonth() === end.getUTCMonth() && start.getUTCFullYear() === end.getUTCFullYear()) {
    return `du ${startDay} au ${endDay} ${endMonth}`
  }

  return `du ${startDay} ${startMonth} au ${endDay} ${endMonth}`
}

export function formatStageDateRange(startDate?: string | null, endDate?: string | null) {
  if (!startDate) return 'Dates à confirmer'

  const start = parseStageDate(startDate)
  const end = parseStageDate(endDate)

  if (!start) return 'Dates à confirmer'

  const startDay = start.getUTCDate()
  const startMonth = MONTHS[start.getUTCMonth()]
  const startYear = start.getUTCFullYear()

  if (!end || start.getTime() === end.getTime()) {
    return `${startDay} ${startMonth} ${startYear}`
  }

  const endDay = end.getUTCDate()
  const endMonth = MONTHS[end.getUTCMonth()]
  const endYear = end.getUTCFullYear()

  if (start.getUTCMonth() === end.getUTCMonth() && startYear === endYear) {
    return `du ${startDay} au ${endDay} ${endMonth} ${endYear}`
  }

  if (startYear === endYear) {
    return `du ${startDay} ${startMonth} au ${endDay} ${endMonth} ${endYear}`
  }

  return `du ${startDay} ${startMonth} ${startYear} au ${endDay} ${endMonth} ${endYear}`
}
