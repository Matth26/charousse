const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

function isProduction() {
  return process.env.NODE_ENV === 'production'
}

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (LOCAL_HOSTS.has(host) || host.endsWith('.localhost') || host.endsWith('.local')) return true
  if (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) return true

  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!match) return false
  const octets = match.slice(1).map(Number)
  if (octets.some((octet) => octet > 255)) return false
  return (
    octets[0] === 10 ||
    octets[0] === 127 ||
    (octets[0] === 169 && octets[1] === 254) ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
  )
}

function ensureSafeURL(url: URL): URL {
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Les liens d’email doivent utiliser http ou https.')
  }

  if (url.username || url.password) {
    throw new Error('Les liens d’email ne peuvent pas contenir d’identifiants.')
  }

  if (isProduction() && (isPrivateHost(url.hostname) || url.protocol !== 'https:')) {
    throw new Error('Les liens d’email de production doivent être publics et utiliser HTTPS.')
  }

  return url
}

export function getPublicSiteURL(value = process.env.PUBLIC_SITE_URL): URL {
  if (!value) throw new Error('La variable PUBLIC_SITE_URL est requise pour générer l’email.')

  try {
    return ensureSafeURL(new URL(value))
  } catch (error) {
    if (error instanceof Error) throw error
    throw new Error('PUBLIC_SITE_URL doit être une URL http(s) valide.')
  }
}

/** Resolve an editorial relative or absolute link for use outside the website. */
export function toAbsoluteEmailURL(value: string, siteURL = getPublicSiteURL()): string {
  if (!value || value.startsWith('//')) {
    throw new Error('Une URL d’email ne peut pas être vide ou utiliser un protocole implicite.')
  }

  try {
    return ensureSafeURL(new URL(value, siteURL)).toString()
  } catch (error) {
    if (error instanceof Error) throw error
    throw new Error('URL d’email invalide.')
  }
}
