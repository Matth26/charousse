import { randomBytes } from 'node:crypto'

type LexicalNode = {
  children?: LexicalNode[]
  text?: string
  type: string
  [key: string]: unknown
}

const BARE =
  /(?<url>(?:https?:\/\/|www\.)[^\s<>"]*[^\s<>".,;:!?)'"])|(?<email>[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g

/**
 * L ancien site (remark + GFM) rendait cliquables les URLs et emails nus du
 * markdown DatoCMS ; convertMarkdownToLexical ne le fait pas. On les remplace
 * par des noeuds `link` Lexical, sans toucher aux liens existants.
 */
export function autolink<T extends { root: LexicalNode }>(state: T): T {
  const visit = (node: LexicalNode) => {
    if (!node.children || node.type === 'link' || node.type === 'autolink') return
    node.children = node.children.flatMap((child) => {
      if (child.type === 'text') return splitText(child)
      visit(child)
      return [child]
    })
  }
  visit(state.root)
  return state
}

function splitText(node: LexicalNode): LexicalNode[] {
  const text = node.text || ''
  const out: LexicalNode[] = []
  let last = 0
  for (const match of text.matchAll(BARE)) {
    const value = match[0]
    const url = match.groups?.email
      ? `mailto:${value}`
      : value.startsWith('www.')
        ? `https://${value}`
        : value
    if (match.index > last) out.push({ ...node, text: text.slice(last, match.index) })
    out.push({
      children: [{ ...node, text: value }],
      direction: null,
      fields: { linkType: 'custom', newTab: false, url },
      format: '',
      id: randomBytes(12).toString('hex'),
      indent: 0,
      type: 'link',
      version: 3,
    })
    last = match.index + value.length
  }
  if (!out.length) return [node]
  if (last < text.length) out.push({ ...node, text: text.slice(last) })
  return out
}
