// Page « Liens » : chaque section est saisie dans l admin comme un titre suivi
// d une liste a puces, une entree par ligne, sous la forme
// « Nom, activite : lien ». On en tire un annuaire, sans changer la saisie.

import { safeHref } from '@/lib/url'

type Node = { children?: Node[]; fields?: { url?: string }; text?: string; type?: string }

export type AnnuaireEntry = { detail: string; href?: string; label?: string; name: string }
export type Annuaire = { entries: AnnuaireEntry[]; title: string }

const textOf = (node: Node): string => node.text ?? (node.children || []).map(textOf).join('')

// Libelle court d un lien : le domaine sans « www. », ou l adresse mail.
function linkLabel(url: string) {
  if (url.startsWith('mailto:')) return url.slice('mailto:'.length)
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function toEntry(item: Node): AnnuaireEntry {
  const children = item.children || []
  const link = children.find((child) => child.type === 'link' || child.type === 'autolink')
  let text = children
    .filter((child) => child !== link)
    .map(textOf)
    .join('')
  let href = (link?.fields?.url && safeHref(link.fields.url)) || undefined
  let label = href ? linkLabel(href) : undefined

  // Sans lien, ce qui suit le dernier « : » peut etre un numero de telephone
  // (06 00 00 00 00, 06.00.00.00.00, 06-00-00-00-00 ou +33 6 00 00 00 00).
  const phone = link
    ? null
    : text.match(/^(.*?)\s*:\s*((?:\+33[ .-]?|0)[1-9](?:[ .-]?\d{2}){4})\s*$/)
  if (phone) {
    text = phone[1]
    label = phone[2].trim()
    href = `tel:${label.replace(/[^\d+]/g, '')}`
  }

  text = text.replace(/\s*:\s*$/, '').trim()
  const comma = text.indexOf(', ')
  return {
    detail: comma < 0 ? '' : text.slice(comma + 2),
    href,
    label,
    name: comma < 0 ? text : text.slice(0, comma),
  }
}

/** Renvoie null si le contenu n est pas exactement « un titre puis une liste ». */
export function parseAnnuaire(content: unknown): Annuaire | null {
  const nodes = (content as { root?: Node } | null)?.root?.children
  if (nodes?.length !== 2 || nodes[0].type !== 'heading' || nodes[1].type !== 'list') return null

  return {
    entries: (nodes[1].children || []).map(toEntry).filter((entry) => entry.name),
    title: textOf(nodes[0]),
  }
}
