import { describe, expect, it } from 'vitest'

import { formatStageDateRange, formatStageHours } from '../../src/lib/dates'
import { excerpt, jsonLd, pageSeo, stageDates, stageJsonLd, stageSeo } from '../../src/lib/seo'

const lexical = (text: string) => ({
  root: { children: [{ children: [{ text, type: 'text' }], type: 'paragraph' }], type: 'root' },
})

const stage = {
  description: lexical('Trois jours de pratique au calme.') as never,
  endDate: '2027-08-07T00:00:00.000Z',
  id: 1,
  organizer: { name: 'Lila' } as never,
  slug: 'yoga-2027-08-01',
  startDate: '2027-08-01T00:00:00.000Z',
  summary: 'Infos à venir',
  title: 'Yoga',
}

describe('seo', () => {
  it('formats stage dates with the year, once', () => {
    expect(stageDates('2027-08-01', '2027-08-07')).toBe('du 1 au 7 août 2027')
    expect(stageDates('2027-04-30', '2027-05-02')).toBe('du 30 avril au 2 mai 2027')
    expect(stageDates('2026-12-21', '2027-01-03')).toBe('du 21 décembre 2026 au 3 janvier 2027')
    expect(stageDates('2027-08-01')).toBe('le 1 août 2027')
    expect(stageDates(null)).toBe('')
  })

  it('cuts excerpts on a word boundary', () => {
    expect(excerpt('un deux trois', 10)).toBe('un deux…')
    expect(excerpt('  court  texte ')).toBe('court texte')
  })

  it('builds stage titles and descriptions, skipping placeholder summaries', () => {
    expect(stageSeo(stage)).toEqual({
      description:
        'À Charousse (Vercors, Drôme) du 1 au 7 août 2027. Trois jours de pratique au calme.',
      title: 'Yoga, du 1 au 7 août 2027',
    })
    expect(stageSeo({ ...stage, seo: { description: 'Sur mesure', title: 'Titre' } })).toEqual({
      description: 'Sur mesure',
      title: 'Titre',
    })
  })

  it('describes a stage as a schema.org Event with day-only dates', () => {
    expect(stageJsonLd(stage)).toMatchObject({
      '@type': 'Event',
      endDate: '2027-08-07',
      organizer: { name: 'Lila' },
      startDate: '2027-08-01',
      url: 'https://charousse.fr/stages/yoga-2027-08-01',
    })
  })

  it('adds Paris times to the Event, summer and winter', () => {
    expect(stageJsonLd({ ...stage, endTime: '16:00', startTime: '17:00' })).toMatchObject({
      endDate: '2027-08-07T16:00:00+02:00',
      startDate: '2027-08-01T17:00:00+02:00',
    })
    const kirtan = { endDate: '2026-11-12', endTime: '21:00', startDate: '2026-11-12', startTime: '19:30' }
    expect(stageJsonLd({ ...stage, ...kirtan }).startDate).toBe('2026-11-12T19:30:00+01:00')
    expect(formatStageHours(kirtan)).toBe('de 19h30 à 21h')
    expect(formatStageHours({ ...stage, endTime: '16:00', startTime: '17:00' })).toBe(
      'arrivée à 17h, départ à 16h',
    )
    expect(formatStageHours(stage)).toBe('')
    expect(formatStageDateRange('2026-11-09', '2026-11-13', '17:00', '16:00')).toBe(
      'du lundi 9 à 17h au vendredi 13 novembre à 16h',
    )
    expect(formatStageDateRange('2026-11-12', '2026-11-12', '19:30', '21:00')).toBe(
      'jeudi 12 novembre, de 19h30 à 21h',
    )
    expect(formatStageDateRange('2026-11-09', '2026-11-13')).toBe('du lundi 9 au vendredi 13 novembre')
  })

  it('falls back to the page content for unknown pages', () => {
    expect(pageSeo('autre', 'Liens', [{ blockType: 'image' }, { blockType: 'textSection', content: lexical('Les praticiennes et praticiens de la vallée, à deux pas de la maison.') }])).toEqual({
      description: 'Les praticiennes et praticiens de la vallée, à deux pas de la maison.',
      title: 'Liens',
    })
    expect(pageSeo('vide', 'Vide', [{ blockType: 'textSection', content: lexical('Court.') }]).description).toBeUndefined()
    expect(pageSeo('plan', 'Plan d\'accès').title).toBe('Plan d’accès')
  })

  it('cannot close its script tag', () => {
    expect(jsonLd({ name: '</script>' })).not.toContain('</script>')
  })
})
