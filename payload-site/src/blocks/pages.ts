import type { Block } from 'payload'

const textSection: Block = {
  slug: 'textSection',
  labels: { plural: 'Textes', singular: 'Texte' },
  fields: [
    {
      name: 'content',
      type: 'richText',
      label: 'Texte',
    },
  ],
}

const image: Block = {
  slug: 'image',
  labels: { plural: 'Images', singular: 'Image' },
  fields: [
    {
      name: 'image',
      type: 'upload',
      label: 'Image',
      relationTo: 'media',
    },
  ],
}

const slideshow: Block = {
  slug: 'slideshow',
  labels: { plural: 'Diaporamas', singular: 'Diaporama' },
  fields: [
    {
      name: 'images',
      type: 'upload',
      hasMany: true,
      label: 'Images',
      relationTo: 'media',
    },
  ],
}

const pricingGrid: Block = {
  slug: 'pricingGrid',
  labels: { plural: 'Grilles tarifaires', singular: 'Grille tarifaire' },
  fields: [
    {
      name: 'heading',
      type: 'text',
      label: 'Titre de la section',
      required: true,
    },
    {
      name: 'intro',
      type: 'textarea',
      label: 'Introduction',
    },
    {
      name: 'cards',
      type: 'array',
      label: 'Formules',
      labels: { plural: 'Formules', singular: 'Formule' },
      minRows: 1,
      fields: [
        {
          name: 'eyebrow',
          type: 'text',
          label: 'Surtitre',
        },
        {
          name: 'title',
          type: 'text',
          label: 'Nom de la formule',
          required: true,
        },
        {
          name: 'price',
          type: 'text',
          label: 'Prix principal',
        },
        {
          name: 'unit',
          type: 'text',
          label: 'Unité du prix',
        },
        {
          name: 'secondaryPrice',
          type: 'text',
          label: 'Prix secondaire',
        },
        {
          name: 'secondaryLabel',
          type: 'text',
          label: 'Précision du prix secondaire',
        },
        {
          name: 'description',
          type: 'textarea',
          label: 'Description',
        },
        {
          name: 'featured',
          type: 'checkbox',
          label: 'Mettre cette formule en avant',
          defaultValue: false,
        },
        {
          name: 'items',
          type: 'array',
          label: 'Détails et prestations',
          labels: { plural: 'Lignes', singular: 'Ligne' },
          fields: [
            {
              name: 'label',
              type: 'text',
              label: 'Intitulé',
              required: true,
            },
            {
              name: 'price',
              type: 'text',
              label: 'Prix',
            },
            {
              name: 'detail',
              type: 'textarea',
              label: 'Précision',
            },
          ],
        },
      ],
    },
  ],
}

const notice: Block = {
  slug: 'notice',
  labels: { plural: 'Encarts', singular: 'Encart' },
  fields: [
    {
      name: 'eyebrow',
      type: 'text',
      label: 'Surtitre',
    },
    {
      name: 'title',
      type: 'text',
      label: 'Titre',
      required: true,
    },
    {
      name: 'body',
      type: 'textarea',
      label: 'Texte',
      required: true,
    },
    {
      name: 'tone',
      type: 'select',
      label: 'Style',
      defaultValue: 'soft',
      options: [
        { label: 'Doux', value: 'soft' },
        { label: 'Important', value: 'important' },
      ],
      required: true,
    },
  ],
}

const accordion: Block = {
  slug: 'accordion',
  labels: { plural: 'Informations repliables', singular: 'Informations repliables' },
  fields: [
    {
      name: 'heading',
      type: 'text',
      label: 'Titre de la section',
      required: true,
    },
    {
      name: 'items',
      type: 'array',
      label: 'Informations',
      labels: { plural: 'Informations', singular: 'Information' },
      minRows: 1,
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Titre',
          required: true,
        },
        {
          name: 'body',
          type: 'textarea',
          label: 'Texte',
          required: true,
        },
        {
          name: 'linkLabel',
          type: 'text',
          label: 'Texte du lien',
        },
        {
          name: 'linkUrl',
          type: 'text',
          label: 'Adresse du lien',
        },
      ],
    },
  ],
}

const pageCta: Block = {
  slug: 'pageCta',
  labels: { plural: 'Appels à l’action', singular: 'Appel à l’action' },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Titre',
      required: true,
    },
    {
      name: 'body',
      type: 'textarea',
      label: 'Texte',
    },
    {
      name: 'primaryLabel',
      type: 'text',
      label: 'Bouton principal',
      required: true,
    },
    {
      name: 'primaryUrl',
      type: 'text',
      label: 'Lien principal',
      required: true,
    },
    {
      name: 'secondaryLabel',
      type: 'text',
      label: 'Bouton secondaire',
    },
    {
      name: 'secondaryUrl',
      type: 'text',
      label: 'Lien secondaire',
    },
  ],
}

const accessGuide: Block = {
  slug: 'accessGuide',
  labels: { plural: 'Guides d’accès', singular: 'Guide d’accès' },
  fields: [
    {
      name: 'intro',
      type: 'textarea',
      label: 'Introduction',
      required: true,
    },
    {
      name: 'destination',
      type: 'text',
      label: 'Destination affichée',
      required: true,
    },
    {
      name: 'wazeUrl',
      type: 'text',
      label: 'Lien Waze',
      required: true,
    },
    {
      name: 'googleMapsUrl',
      type: 'text',
      label: 'Lien Google Maps',
      required: true,
    },
    {
      name: 'routes',
      type: 'array',
      label: 'Itinéraires en voiture',
      labels: { plural: 'Itinéraires', singular: 'Itinéraire' },
      minRows: 1,
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Titre',
          required: true,
        },
        {
          name: 'steps',
          type: 'array',
          label: 'Étapes',
          labels: { plural: 'Étapes', singular: 'Étape' },
          minRows: 1,
          fields: [
            {
              name: 'text',
              type: 'textarea',
              label: 'Texte',
              required: true,
            },
          ],
        },
      ],
    },
    {
      name: 'warningTitle',
      type: 'text',
      label: 'Titre de l’alerte',
      required: true,
    },
    {
      name: 'warningBody',
      type: 'textarea',
      label: 'Texte de l’alerte',
      required: true,
    },
    {
      name: 'notes',
      type: 'array',
      label: 'Venir autrement',
      labels: { plural: 'Informations pratiques', singular: 'Information pratique' },
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Titre',
          required: true,
        },
        {
          name: 'body',
          type: 'textarea',
          label: 'Texte',
          required: true,
        },
        {
          name: 'linkLabel',
          type: 'text',
          label: 'Texte du lien',
        },
        {
          name: 'linkUrl',
          type: 'text',
          label: 'Adresse du lien',
        },
      ],
    },
  ],
}

export const pageBlocks: Block[] = [
  textSection,
  image,
  slideshow,
  pricingGrid,
  notice,
  accordion,
  pageCta,
  accessGuide,
]
