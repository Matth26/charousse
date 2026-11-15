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
      label: 'Site web',
    },
    {
      name: 'bio',
      type: 'textarea',
      label: 'Présentation',
    },
  ],
}
