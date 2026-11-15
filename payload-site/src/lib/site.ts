// Valeurs de repli (surchargees par le global site-settings quand il est renseigne).
export const EMAIL = 'accueil.charousse@gmail.com'

export const INSTAGRAM_URL = 'https://www.instagram.com/charousse_/'

// Reglement des adhesions par cheque ou virement.
export const ASSOCIATION = {
  address: '106 chemin du Savelat, 26400 Gigors et Lozeron',
  bic: 'CMCIFR2A',
  iban: 'FR76 1027 8089 3100 0210 6630 149',
  name: 'Charousse Terre d’Avenir',
}
export const PAYASSO_URL = 'https://www.payasso.fr/association-charousse-terre-davenir/adhesion'

/** Image importee dans Payload, servie par la route media (disque en dev, R2 en prod). */
export function mediaFile(filename: string) {
  return `/api/media/file/${filename}`
}

// Photos editoriales de la page d accueil : fichiers importes depuis DatoCMS.
export const PHOTO_FILES = {
  hero: '1575197396-fond.jpg',
  maison: '1720161445-charousse.jpg',
  jardin: '1720161577-photo-site-6.jpg',
  vallee: '1746615141-img_2114.jpg',
}

// URLs de repli (fichier original) si le media n est pas retrouve.
export const PHOTOS = {
  hero: mediaFile(PHOTO_FILES.hero),
  maison: mediaFile(PHOTO_FILES.maison),
  jardin: mediaFile(PHOTO_FILES.jardin),
  vallee: mediaFile(PHOTO_FILES.vallee),
}

// En-tete : items principaux uniquement. Plan d acces et Liens vivent dans le
// pied de page (toujours accessible) + un lien contextuel sur l accueil.
export const NAV = [
  { href: '/presentation', label: 'Présentation' },
  { href: '/calendrier', label: 'Calendrier' },
  { href: '/tarifs', label: 'Tarifs' },
  { href: '/adhesion', label: 'Adhésion' },
  { href: '/rubrique', label: 'Rubrique' },
  { href: '/plan', label: 'Accès' },
  { href: '/contact', label: 'Contact' },
]

export const FOOTER_NAV = [
  { href: '/contact', label: 'Contact' },
  { href: '/presentation', label: 'Présentation' },
  { href: '/tarifs', label: 'Tarifs' },
  { href: '/vallee', label: 'Vallée' },
  { href: '/plan', label: "Plan d'accès" },
  { href: '/liens', label: 'Liens' },
  { href: '/mentions-legales', label: 'Mentions légales' },
]
