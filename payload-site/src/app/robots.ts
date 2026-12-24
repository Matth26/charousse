import type { MetadataRoute } from 'next'

import { absoluteURL } from '@/lib/seo'

// Les images du site sont servies sous /api/media/ : elles doivent rester lisibles.
const allow = ['/', '/api/media/']
const disallow = ['/admin', '/admin-preview', '/api/']

// Robots qui collectent pour entrainer des modeles (pas ceux de la recherche en direct).
const TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'meta-externalagent',
  'CCBot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Moteurs de recherche et assistants IA : tout le site public.
      { allow, disallow, userAgent: '*' },
      // Entrainement : le texte seulement, pour que les modeles sachent que la maison
      // existe. Ni images (photos, aquarelles de Céline Molina, variantes redimensionnees
      // par Cloudflare) ni rubriques saisonnieres. Un groupe nomme remplace le groupe
      // « * » pour ce robot : sans `allow`, /api/media/ retombe sous l interdiction de /api/.
      {
        allow: '/',
        disallow: [...disallow, '/dessins/', '/cdn-cgi/image/', '/rubrique'],
        userAgent: TRAINING_BOTS,
      },
    ],
    sitemap: absoluteURL('/sitemap.xml'),
  }
}
