import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    group: 'Réglages',
    useAsTitle: 'email',
  },
  auth: true,
  labels: { plural: 'Utilisateurs', singular: 'Utilisateur' },
  fields: [
    // Email added by default
    // Add more fields as needed
  ],
  versions: false,
}
