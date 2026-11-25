import type { CollectionConfig } from 'payload'

import { authenticated } from './access'

export const Organizers: CollectionConfig = {
  slug: 'organizers',
  // Emails et téléphones : pas de lecture publique. Les pages du site passent par la Local API.
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'email', 'phone'],
    group: 'Stages',
    useAsTitle: 'name',
  },
  labels: { plural: 'Organisateurs', singular: 'Organisateur' },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Nom',
      required: true,
    },
    {
      name: 'email',
      type: 'email',
      label: 'Email',
    },
    {
      name: 'phone',
      type: 'text',
      label: 'Téléphone',
    },
    {
      name: 'website',
      type: 'text',
      admin: { description: 'Une seule adresse, par exemple https://exemple.fr' },
      // « www.exemple.fr » sans https:// deviendrait un lien relatif cassé.
      hooks: {
        beforeValidate: [
          ({ value }) =>
            typeof value === 'string' && value.trim() && !/^https?:\/\//i.test(value.trim())
              ? `https://${value.trim()}`
              : value,
        ],
      },
      label: 'Site web',
      validate: (value: string | null | undefined) =>
        !value || URL.canParse(value) || 'Adresse invalide : une seule URL, par exemple https://exemple.fr',
    },
  ],
}
