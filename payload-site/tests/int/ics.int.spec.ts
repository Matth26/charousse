import { describe, expect, it } from 'vitest'

import {
  buildIcsCalendar,
  escapeIcsText,
  foldIcsLine,
  googleCalendarStageUrl,
  googleCalendarSubscribeUrl,
  icsResponse,
  parisWallTimeToUtc,
  stageEventDates,
  webcalUrl,
  type IcsStage,
} from '../../src/lib/ics'

const unfold = (ics: string) => ics.replace(/\r\n /g, '')

const sampleStage: IcsStage = {
  endDate: '2027-08-07T00:00:00.000Z',
  endTime: '16:00',
  id: 42,
  kind: 'stage',
  organizerName: 'Lila',
  slug: 'yoga-2027-08-01',
  startDate: '2027-08-01T00:00:00.000Z',
  startTime: '17:00',
  status: 'published',
  summary: 'Trois jours de pratique, respiration; et silence.',
  title: 'Yoga d’été',
  updatedAt: '2027-01-15T10:30:00.000Z',
}

describe('ics', () => {
  it('converts Europe/Paris wall times to UTC in summer, winter, and across DST', () => {
    // Ete (CEST = UTC+2)
    expect(parisWallTimeToUtc('2027-08-01', '17:00').toISOString()).toBe('2027-08-01T15:00:00.000Z')
    // Hiver (CET = UTC+1)
    expect(parisWallTimeToUtc('2026-11-12', '19:30').toISOString()).toBe('2026-11-12T18:30:00.000Z')
    // Jour du passage a l heure d ete (dernier dimanche de mars 2027 = 28 mars)
    expect(parisWallTimeToUtc('2027-03-28', '01:30').toISOString()).toBe('2027-03-28T00:30:00.000Z')
    expect(parisWallTimeToUtc('2027-03-28', '03:30').toISOString()).toBe('2027-03-28T01:30:00.000Z')
  })

  it('builds timed and all-day event dates accurately', () => {
    expect(stageEventDates(sampleStage)).toEqual({
      allDay: false,
      dtEnd: '20270807T140000Z',
      dtStart: '20270801T150000Z',
    })

    // Sans heure de debut : journee entiere avec DTEND exclusif (J+1).
    expect(
      stageEventDates({
        endDate: '2027-08-07',
        startDate: '2027-08-01',
      }),
    ).toEqual({
      allDay: true,
      dtEnd: '20270808',
      dtStart: '20270801',
    })

    // Une seule journee sans heure : DTEND = lendemain.
    expect(stageEventDates({ startDate: '2027-04-30' })).toEqual({
      allDay: true,
      dtEnd: '20270501',
      dtStart: '20270430',
    })

    // Une seule journee avec startTime seulement : duree de repli 1h.
    expect(stageEventDates({ startDate: '2026-11-12', startTime: '19:30' })).toEqual({
      allDay: false,
      dtEnd: '20261112T193000Z',
      dtStart: '20261112T183000Z',
    })
  })

  it('escapes RFC 5545 text characters and folds lines at 75 UTF-8 octets', () => {
    expect(escapeIcsText('a, b; c\\d\ne\r\nf')).toBe('a\\, b\\; c\\\\d\\ne\\nf')

    const longLine = `SUMMARY:${'é'.repeat(50)}`
    const folded = foldIcsLine(longLine)
    const parts = folded.split('\r\n')
    expect(parts.length).toBeGreaterThan(1)
    for (const part of parts) {
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75)
    }
    expect(unfold(folded)).toBe(longLine)
  })

  it('builds a valid feed calendar, skipping available/closed slots and marking full stages', () => {
    const ics = buildIcsCalendar(
      [
        sampleStage,
        {
          ...sampleStage,
          id: 43,
          slug: 'complet-2027-09-01',
          startDate: '2027-09-01',
          endDate: '2027-09-03',
          startTime: null,
          endTime: null,
          status: 'full',
          title: 'Qi gong',
        },
        { ...sampleStage, id: 44, kind: 'available', slug: 'libre', title: 'Créneau libre' },
        { ...sampleStage, id: 45, kind: 'closed', slug: 'ferme', title: 'Maison fermée' },
      ],
      { mode: 'feed', now: new Date('2027-01-01T00:00:00Z') },
    )

    // Terminaisons CRLF obligatoires.
    expect(ics.endsWith('\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n')

    const plain = unfold(ics)
    expect(plain).toContain('BEGIN:VCALENDAR')
    expect(plain).toContain('X-WR-CALNAME:Stages à Charousse')
    expect(plain).toContain('REFRESH-INTERVAL;VALUE=DURATION:PT12H')
    expect(plain).toContain('UID:stage-42@charousse.fr')
    expect(plain).toContain('DTSTART:20270801T150000Z')
    expect(plain).toContain('DTEND:20270807T140000Z')
    expect(plain).toContain('SUMMARY:Yoga d’été')
    expect(plain).toContain('SUMMARY:Qi gong (complet)')
    expect(plain).toContain('DTSTART;VALUE=DATE:20270901')
    expect(plain).toContain('DTEND;VALUE=DATE:20270904')
    expect(plain).toContain('TRANSP:TRANSPARENT')
    expect(plain).toContain('URL:https://charousse.fr/stages/yoga-2027-08-01')
    expect(plain).not.toContain('stage-44@')
    expect(plain).not.toContain('stage-45@')
  })

  it('uses OPAQUE transparency and omits feed headers for single-stage export', () => {
    const ics = unfold(buildIcsCalendar([sampleStage], { mode: 'single' }))
    expect(ics).toContain('TRANSP:OPAQUE')
    expect(ics).not.toContain('X-WR-CALNAME:')
    expect(ics).not.toContain('REFRESH-INTERVAL')
  })

  it('builds webcal and Google Calendar links', () => {
    expect(webcalUrl('https://charousse.fr/calendrier.ics')).toBe(
      'webcal://charousse.fr/calendrier.ics',
    )
    expect(googleCalendarSubscribeUrl('https://charousse.fr/calendrier.ics')).toBe(
      'https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fcharousse.fr%2Fcalendrier.ics',
    )

    const stageUrl = googleCalendarStageUrl(sampleStage)
    expect(stageUrl).toBeTruthy()
    const parsed = new URL(stageUrl!)
    expect(parsed.origin + parsed.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(parsed.searchParams.get('action')).toBe('TEMPLATE')
    expect(parsed.searchParams.get('text')).toBe('Yoga d’été')
    expect(parsed.searchParams.get('dates')).toBe('20270801T150000Z/20270807T140000Z')
    expect(parsed.searchParams.get('location')).toContain('106 chemin du Savelat')
    expect(googleCalendarStageUrl({ ...sampleStage, kind: 'available' })).toBeNull()
  })

  it('sets proper headers on ICS responses', () => {
    const inline = icsResponse('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n', 'charousse-calendrier.ics')
    expect(inline.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8')
    expect(inline.headers.get('Content-Disposition')).toBe(
      'inline; filename="charousse-calendrier.ics"',
    )
    expect(inline.headers.get('X-Robots-Tag')).toBe('noindex')

    const download = icsResponse('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n', 'charousse-yoga.ics', {
      download: true,
    })
    expect(download.headers.get('Content-Disposition')).toBe(
      'attachment; filename="charousse-yoga.ics"',
    )
  })
})
