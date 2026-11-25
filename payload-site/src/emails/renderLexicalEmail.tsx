import React from 'react'

import { toAbsoluteEmailURL } from '@/lib/email-url'

type LexicalNode = {
  children?: LexicalNode[]
  format?: number
  listType?: string
  tag?: string
  text?: string
  type?: string
  url?: string
  fields?: {
    doc?: { relationTo?: string; value?: { slug?: string | null } | string | number | null } | null
    linkType?: string
    url?: string | null
  }
}

const INTERNAL_PATHS: Record<string, (slug: string) => string> = {
  pages: (slug) => `/${slug}`,
  'seasonal-issues': (slug) => `/rubrique/${slug}`,
  stages: (slug) => `/stages/${slug}`,
}

function linkTarget(node: LexicalNode) {
  const doc = node.fields?.doc
  if (node.fields?.linkType === 'internal' && doc?.relationTo && typeof doc.value === 'object' && doc.value?.slug) {
    const toPath = INTERNAL_PATHS[doc.relationTo]
    if (toPath) return toPath(doc.value.slug)
  }
  return node.fields?.url || node.url || ''
}

const paragraphStyle = {
  color: '#2d2925',
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSize: '16px',
  lineHeight: '25px',
  margin: '0 0 18px',
}

function logUnknownNode(type: string | undefined) {
  console.warn(JSON.stringify({ event: 'seasonal_email_unknown_lexical_node', type: type || 'unknown' }))
}

function renderText(node: LexicalNode, key: string): React.ReactNode {
  let value: React.ReactNode = node.text || ''
  const format = node.format || 0
  if (format & 1) value = <strong>{value}</strong>
  if (format & 2) value = <em>{value}</em>
  return <React.Fragment key={key}>{value}</React.Fragment>
}

function renderChildren(children: LexicalNode[] | undefined, siteURL: URL, prefix: string) {
  return (children || []).map((child, index) => renderNode(child, siteURL, `${prefix}-${index}`))
}

function renderNode(node: LexicalNode, siteURL: URL, key: string): React.ReactNode {
  switch (node.type) {
    case 'root':
      return <React.Fragment key={key}>{renderChildren(node.children, siteURL, key)}</React.Fragment>
    case 'text':
      return renderText(node, key)
    case 'linebreak':
      return <br key={key} />
    case 'paragraph':
      return <p style={paragraphStyle} key={key}>{renderChildren(node.children, siteURL, key)}</p>
    case 'heading': {
      const Tag = node.tag === 'h2' ? 'h2' : 'h3'
      const style = {
        color: '#2d2925',
        fontFamily: 'Georgia, Times New Roman, serif',
        fontSize: Tag === 'h2' ? '27px' : '22px',
        fontWeight: 500,
        lineHeight: '1.25',
        margin: '30px 0 12px',
      }
      return <Tag style={style} key={key}>{renderChildren(node.children, siteURL, key)}</Tag>
    }
    case 'link':
    case 'autolink': {
      const children = renderChildren(node.children, siteURL, key)
      try {
        return (
          <a href={toAbsoluteEmailURL(linkTarget(node), siteURL)} key={key} style={{ color: '#a74928' }}>
            {children}
          </a>
        )
      } catch {
        logUnknownNode('unsafe-link')
        return <React.Fragment key={key}>{children}</React.Fragment>
      }
    }
    case 'list': {
      const Tag = node.listType === 'number' ? 'ol' : 'ul'
      return (
        <Tag key={key} style={{ ...paragraphStyle, marginLeft: '0', paddingLeft: '24px' }}>
          {renderChildren(node.children, siteURL, key)}
        </Tag>
      )
    }
    case 'listitem':
      return <li key={key} style={{ marginBottom: '7px' }}>{renderChildren(node.children, siteURL, key)}</li>
    default:
      logUnknownNode(node.type)
      return <React.Fragment key={key}>{renderChildren(node.children, siteURL, key)}</React.Fragment>
  }
}

/** Explicit, safe renderer for the narrow Lexical feature set accepted by this collection. */
export function renderLexicalEmail(value: unknown, siteURL: URL): React.ReactNode {
  const root = (value as { root?: LexicalNode } | null | undefined)?.root
  if (!root) return null
  return renderNode(root, siteURL, 'root')
}
