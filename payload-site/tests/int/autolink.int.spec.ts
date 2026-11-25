import { describe, expect, it } from 'vitest'

import { autolink } from '../../src/lib/autolink'

type Node = { children?: Node[]; fields?: { url?: string }; text?: string; type: string }
type State = { root: { children: Node[] } }

const text = (value: string) => ({ format: 0, text: value, type: 'text', version: 1 })
const paragraph = (...children: { type: string }[]) => ({
  root: { children: [{ children, type: 'paragraph' }], type: 'root' },
})

describe('autolink', () => {
  it('links bare URLs, www hosts and emails, keeping surrounding text', () => {
    const state = autolink(
      paragraph(text('Site : https://a.fr/x. Ou www.b.org, ou c.d@e.fr !')),
    ) as State
    const nodes = state.root.children[0].children!
    expect(nodes.map((n) => n.fields?.url ?? n.text)).toEqual([
      'Site : ',
      'https://a.fr/x',
      '. Ou ',
      'https://www.b.org',
      ', ou ',
      'mailto:c.d@e.fr',
      ' !',
    ])
    expect(nodes[1].children![0].text).toBe('https://a.fr/x')
  })

  it('leaves existing links untouched', () => {
    const link = { children: [text('https://a.fr')], fields: { url: 'https://a.fr' }, type: 'link' }
    const state = autolink(paragraph(link)) as State
    expect(state.root.children[0].children).toEqual([link])
  })
})
