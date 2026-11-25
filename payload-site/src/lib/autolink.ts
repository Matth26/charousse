import { randomBytes } from 'node:crypto'

type LexicalNode = {
  children?: LexicalNode[]
  text?: string
  type: string
  [key: string]: unknown
}

const BARE = /(?<url>(?:https?:\/\/|www\.)[^\s<>"]+)|(?<email>[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g

// Retire la ponctuation finale, et les « ) » sans « ( » correspondante
// (une URL Wikipedia « .../Foo_(bar) » garde sa parenthese).
function trimUrl(value: string) {
  let url = value
  for (;;) {
    const last = url.at(-1)
    if (last && '.,;:!?\'"'.includes(last)) url = url.slice(0, -1)
    else if (last === ')' && url.split('(').length < url.split(')').length) url = url.slice(0, -1)
    else return url
  }
}

/**
 * L ancien site (remark + GFM) rendait cliquables les URLs et emails nus du
 * markdown DatoCMS ; convertMarkdownToLexical ne le fait pas. On les remplace
 * par des noeuds `link` Lexical, sans toucher aux liens existants.
 */
export function autolink<T extends { root: LexicalNode }>(state: T): T {
  const visit = (node: LexicalNode) => {
    if (!node.children || ['autolink', 'code', 'link'].includes(node.type)) return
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
    const value = match.groups?.url ? trimUrl(match[0]) : match[0]
    if (!value.replace(/^(?:https?:\/\/|www\.)/, '')) continue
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
