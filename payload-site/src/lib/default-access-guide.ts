import type { Page } from '@/payload-types'

type AccessGuide = Extract<NonNullable<Page['blocks']>[number], { blockType: 'accessGuide' }>

export function getDefaultAccessGuide(): AccessGuide {
  return {
    blockType: 'accessGuide',
    intro:
      'Charousse se rejoint par les petites routes de la vallée de la Sye. Les deux itinéraires ci-dessous vous conduisent jusqu’au dernier chemin, à parcourir tranquillement.',
    destination: 'La Charousse · 26400 Gigors-et-Lozeron',
    wazeUrl: 'https://www.waze.com/ul?q=La%20Charousse%2C%2026400%20Gigors-et-Lozeron&navigate=yes',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=La%20Charousse%2C%2026400%20Gigors-et-Lozeron',
    routes: [
      {
        title: 'Depuis Aouste-sur-Sye',
        steps: [
          {
            text: 'À Aouste-sur-Sye, prendre la D731 en direction de Cobonne, Gigors et Lozeron.',
          },
          {
            text: 'Faire 13 km en remontant la vallée de la Sye : dépasser Cobonne, puis un petit hameau.',
          },
          {
            text: 'Après le hameau de La Rivière, continuer jusqu’à l’abribus en béton portant l’inscription « La Caisse d’Épargne vous abrite ».',
          },
          {
            text: 'Prendre le chemin qui contourne l’abribus sur la gauche, puis monter pendant environ 350 m.',
          },
        ],
      },
      {
        title: 'Via Combovin / Gigors',
        steps: [
          {
            text: 'Dans le village de Gigors, rester sur la route goudronnée et ne pas prendre la rue indiquée par un panneau sans issue.',
          },
          {
            text: 'Continuer jusqu’à l’abribus en béton, à droite dans la grande courbe, portant l’inscription « La Caisse d’Épargne vous abrite ».',
          },
          {
            text: 'Prendre le chemin qui contourne l’abribus sur la gauche, puis monter pendant environ 350 m.',
          },
        ],
      },
    ],
    warningTitle: 'Attention avec Google Maps',
    warningBody:
      'En passant par Gigors, Google Maps peut proposer des chemins non carrossables. Préférez Waze ou suivez les indications ci-dessus en restant sur la route goudronnée.',
    notes: [
      {
        title: 'Depuis Crest ou Valence : train et bus',
        body: 'Les lignes 25 et 28 relient régulièrement Valence à Crest. Des trains permettent également de rejoindre ces deux villes.',
        linkLabel: 'Voir les lignes de bus',
        linkUrl:
          'https://www.keolis-portes-du-dauphine.fr/fr/nos-lignes/car-region-drome/lignes-regulieres/ligne-d24-valence-crest.html',
      },
      {
        title: 'Depuis la gare de Crest',
        body: 'Un taxi peut prolonger votre billet de train jusqu’à l’arrêt La Rivière, sur réservation au moins 24 h à l’avance au 04 80 00 70 00. Pensez à demander au taxi de monter jusqu’à Charousse. Le service n’est pas disponible après 20 h ni le dimanche.',
      },
      {
        title: 'Si vous ne pouvez pas réserver de taxi',
        body: 'Un aller simple Crest / Charousse peut être proposé par nos services occasionnels : 10 €.',
      },
    ],
  }
}
