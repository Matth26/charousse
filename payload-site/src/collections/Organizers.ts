import type { CollectionConfig } from 'payload'

export const Organizers: CollectionConfig = {
  slug: 'organizers',
  access: {
    read: () => true,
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
