/** Editorial validation failure; its French message is safe to show to editors. */
export class EmailValidationError extends Error {}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '::'])

function isProduction() {
  return process.env.NODE_ENV === 'production'
}

function isPrivateIPv4(host: string) {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!match) return false
  const octets = match.slice(1).map(Number)
  if (octets.some((octet) => octet > 255)) return false
  return (
    octets[0] === 0 ||
    octets[0] === 10 ||
    octets[0] === 127 ||
    (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127) ||
    (octets[0] === 169 && octets[1] === 254) ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
  )
}

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (LOCAL_HOSTS.has(host) || host.endsWith('.localhost') || host.endsWith('.local')) return true

  if (host.includes(':')) {
    // WHATWG URL serializes IPv4-mapped addresses as hex (::ffff:7f00:1), so reject the whole range.
    return (
      host.startsWith('::ffff:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80:')
    )
  }

  return isPrivateIPv4(host)
}

function ensureSafeURL(url: URL): URL {
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new EmailValidationError('Les liens d’email doivent utiliser http ou https.')
  }

  if (url.username || url.password) {
    throw new EmailValidationError('Les liens d’email ne peuvent pas contenir d’identifiants.')
  }

  if (isProduction() && (isPrivateHost(url.hostname) || url.protocol !== 'https:')) {
    throw new EmailValidationError('Les liens d’email de production doivent être publics et utiliser HTTPS.')
  }

  return url
}

const SAFE_MAILTO = /^mailto:[^\s@?#<>"]+@[^\s@?#<>"]+\.[^\s@?#<>"]+$/i

/** Accepts a single, plain email target: no headers (?subject=, ?bcc=), no control characters. */
export function isSafeMailto(value: string) {
  return SAFE_MAILTO.test(value) && !/[\u0000-\u001f\u007f]/.test(value)
}

export function getPublicSiteURL(value = process.env.PUBLIC_SITE_URL): URL {
  if (!value) throw new EmailValidationError('La variable PUBLIC_SITE_URL est requise pour générer l’email.')

  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new EmailValidationError('PUBLIC_SITE_URL doit être une URL http(s) valide.')
  }
  return ensureSafeURL(url)
}

/** Resolve an editorial relative or absolute link for use outside the website. */
export function toAbsoluteEmailURL(value: string, siteURL = getPublicSiteURL()): string {
  const trimmed = (value || '').trim()
  if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    throw new EmailValidationError('Une URL d’email ne peut pas être vide ou utiliser un protocole implicite.')
  }

  if (/^mailto:/i.test(trimmed)) {
    if (!isSafeMailto(trimmed)) throw new EmailValidationError('Adresse mailto: invalide dans l’email.')
    return trimmed
  }

  let url: URL
  try {
    url = new URL(trimmed, siteURL)
  } catch {
    throw new EmailValidationError('URL d’email invalide.')
  }
  return ensureSafeURL(url).toString()
}
