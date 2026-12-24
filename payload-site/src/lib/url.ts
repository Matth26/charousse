const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

/** Return trimmed URL if safe (relative /... without // or /\, or http/https/mailto/tel), else null. */
export function safeHref(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('/')) {
    return /^\/[/\\]/.test(trimmed) || /[\u0000-\u001f\u007f]/.test(trimmed) ? null : trimmed
  }
  try {
    const url = new URL(trimmed)
    if (!SAFE_PROTOCOLS.has(url.protocol)) return null
    if ((url.protocol === 'http:' || url.protocol === 'https:') && (url.username || url.password)) {
      return null
    }
    return trimmed
  } catch {
    return null
  }
}

/** Payload field validator: returns true or a French error string. */
export function validateSafeWebURL(value: string | null | undefined): true | string {
  if (!value || !value.trim()) return true
  return safeHref(value)
    ? true
    : 'Lien invalide (utilisez https://, http://, mailto:, tel: ou un chemin /…).'
}
