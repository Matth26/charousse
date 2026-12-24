import { describe, expect, it } from 'vitest'

import { parseAnnuaire } from '../../src/lib/annuaire'

const text = (value: string) => ({ text: value, type: 'text' })
const link = (url: string) => ({ children: [text(url)], fields: { url }, type: 'link' })
const section = (title: string, ...items: object[][]) => ({
  root: {
    children: [
      { children: [text(title)], type: 'heading' },
      { children: items.map((children) => ({ children, type: 'listitem' })), type: 'list' },
    ],
  },
})

describe('parseAnnuaire', () => {
  it('splits each line into name, detail and a short link label', () => {
    const result = parseAnnuaire(
      section(
        'Intervenants',
        [text('Alain Maucci, Feldenkrais : '), link('https://www.lavoixducorps.com/stages/')],
        [text('Olga et Malina, chants slaves : '), link('mailto:exemple.contact@example.test')],
        [text('Amamou, Cuisine végétarienne, nourriture : 06.00.00.00.00')],
        [text('Mandoline Whittlesey : '), link('https://mandoline.blogspot.com')],
      ),
    )

    expect(result).toEqual({
      entries: [
        {
          detail: 'Feldenkrais',
          href: 'https://www.lavoixducorps.com/stages/',
          label: 'lavoixducorps.com',
          name: 'Alain Maucci',
        },
        {
          detail: 'chants slaves',
          href: 'mailto:exemple.contact@example.test',
          label: 'exemple.contact@example.test',
          name: 'Olga et Malina',
        },
        {
          detail: 'Cuisine végétarienne, nourriture',
          href: 'tel:0600000000',
          label: '06.00.00.00.00',
          name: 'Amamou',
        },
        {
          detail: '',
          href: 'https://mandoline.blogspot.com',
          label: 'mandoline.blogspot.com',
          name: 'Mandoline Whittlesey',
        },
      ],
      title: 'Intervenants',
    })
  })

  it('keeps an empty section empty and rejects free-form text', () => {
    expect(parseAnnuaire(section('Masseuses'))).toEqual({ entries: [], title: 'Masseuses' })
    expect(parseAnnuaire({ root: { children: [{ children: [text('Bonjour')], type: 'paragraph' }] } })).toBeNull()
  })
})
