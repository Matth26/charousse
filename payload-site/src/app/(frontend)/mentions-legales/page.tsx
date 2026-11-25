import React from 'react'

import { pageMeta } from '@/lib/seo'
import { getSiteSettings } from '@/lib/settings'

// Les reglages du site (courriel, reseaux) sont relus a chaque requete.
export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  description: 'Mentions légales du site de l’association Charousse Terre d’Avenir.',
  path: '/mentions-legales',
  title: 'Mentions légales',
})

export default async function MentionsLegalesPage() {
  const { email } = await getSiteSettings()
  const mail = <a href={`mailto:${email}`}>{email}</a>

  return (
    <>
      <header className="wrap entete-page">
        <h1 className="entete-page__titre">Mentions légales</h1>
      </header>

      <article className="wrap article">
        <div className="prose">
          <h2>Éditeur du site</h2>
          <p>
            Association « Charousse Terre d’Avenir », association régie par la loi du 1er juillet
            1901.
            <br />
            Siège : 106 chemin du Savelat, 26400 Gigors-et-Lozeron.
            <br />
            Courriel : {mail}
          </p>

          <h2>Directeur de la publication</h2>
          <p>Matthias Monnier.</p>

          <h2>Hébergement</h2>
          <p>
            Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis.
            <br />
            Téléphone : +1 650 319 8930.
          </p>

          <h2>Propriété intellectuelle</h2>
          <p>
            Les textes, les photographies et les dessins présents sur ce site sont, sauf mention
            contraire, la propriété de l’association ou de leurs auteurs respectifs. Toute
            reproduction sans autorisation est interdite.
          </p>

          <h2>Données personnelles</h2>
          <p>
            Les informations saisies dans le formulaire d’adhésion en ligne (prénom, nom, adresse
            postale, courriel, montant et mode de règlement, choix de recevoir ou non la newsletter),
            comme celles portées sur la fiche papier, sont enregistrées par l’association Charousse Terre d’Avenir uniquement dans le cadre de la gestion des
            adhésions et de la vie de l’association. Seules les personnes qui gèrent les adhésions y
            ont accès. Ces données ne sont ni vendues ni utilisées à des fins commerciales.
          </p>
          <p>
            Elles sont conservées le temps de l’adhésion, puis trois ans après la dernière
            cotisation. Elles sont stockées chez Cloudflare, société américaine qui adhère au cadre
            de protection des données entre l’Union européenne et les États-Unis.
          </p>
          <p>
            Si vous demandez à recevoir la newsletter (6 envois par an au plus), votre courriel est
            transmis à Brevo, le service qui l’envoie. Chaque envoi contient un lien pour vous
            désinscrire.
          </p>
          <p>
            Le règlement en ligne par carte se fait sur la plateforme Payasso, qui dispose de sa
            propre politique de confidentialité. Aucune coordonnée bancaire n’est enregistrée sur ce
            site.
          </p>
          <p>
            Vous pouvez exercer vos droits d’accès, de rectification, d’effacement et d’opposition en
            écrivant à {mail}. Vous pouvez aussi adresser une réclamation à la{' '}
            <a href="https://www.cnil.fr" rel="noopener noreferrer" target="_blank">
              CNIL
            </a>
            .
          </p>

          <h2>Cookies</h2>
          <p>
            Ce site ne dépose pas de cookie de suivi ni de publicité. La mesure d’audience
            (Cloudflare Web Analytics) fonctionne sans cookie. Seul l’espace d’administration utilise
            un cookie de connexion, réservé aux personnes qui gèrent le site.
          </p>
        </div>
      </article>
    </>
  )
}
