# Plan de développement — Rubrique saisonnière, site et brouillon Brevo

## 1. Objectif

Permettre à un administrateur de rédiger une rubrique saisonnière une seule fois dans Payload CMS, puis de :

1. prévisualiser sa version web ;
2. prévisualiser sa version email ;
3. la publier sur le site ;
4. créer ou mettre à jour un brouillon de campagne dans Brevo ;
5. terminer dans Brevo le choix des destinataires, les tests, la programmation, l'envoi et le suivi statistique.

La règle structurante est la suivante : **Payload est la source du contenu, Brevo est l'outil de diffusion**.

Le périmètre cible est l'application `payload-site/` basée sur Next.js 15, Payload 3, Cloudflare Workers, D1 et R2. L'ancien site Gatsby à la racine du dépôt n'est pas concerné par les nouveaux développements, sauf pour la reprise éventuelle de contenu historique.

---

## 2. Décisions d'architecture

### 2.1 Source unique du contenu

- Le titre, le chapô, les textes, images, citations et boutons sont saisis dans Payload.
- La page publique et l'email lisent le même document Payload.
- Les composants de rendu sont différents : HTML/CSS du site pour le web, composants et styles compatibles email pour Brevo.
- Le contenu éditorial ne doit pas être corrigé directement dans Brevo. Une correction se fait dans Payload, puis le brouillon Brevo est resynchronisé.

### 2.2 Responsabilités de Brevo

Brevo reste responsable de :

- la liste ou le segment destinataire ;
- la gestion des contacts et des désinscriptions ;
- l'envoi de tests ;
- la programmation ;
- l'envoi définitif ;
- les statistiques d'ouverture et de clic ;
- l'archivage opérationnel des campagnes envoyées.

Payload ne comportera donc **aucun bouton « Envoyer maintenant »** dans cette première version.

### 2.3 Synchronisation limitée à un brouillon

Le bouton Payload « Créer le brouillon Brevo » envoie à Brevo :

- le nom interne de la campagne ;
- le sujet ;
- le préheader ;
- l'expéditeur Brevo configuré ;
- le HTML généré par React Email.

La liste de destinataires et la date d'envoi ne sont pas définies par Payload. Une campagne existante ne peut être mise à jour que si Brevo indique qu'elle est encore modifiable. Une campagne déjà envoyée ou programmée ne doit jamais être écrasée.

### 2.4 Appels Brevo depuis Cloudflare

Utiliser en priorité `fetch` et l'API REST Brevo depuis le serveur, plutôt que le SDK complet :

- seulement trois opérations sont nécessaires : créer, lire et mettre à jour une campagne ;
- `fetch` est natif dans Cloudflare Workers ;
- cela limite la taille du bundle Worker et les risques de dépendances Node incompatibles ;
- la clé API reste exclusivement côté serveur.

---

## 3. Parcours administrateur cible

### Création initiale

1. L'administrateur ouvre **Contenu → Rubriques saisonnières**.
2. Il crée une édition, par exemple « Automne 2026 ».
3. Il saisit le contenu avec les blocs autorisés et enregistre un brouillon.
4. Il ouvre « Prévisualiser sur le site » et « Prévisualiser l'email ».
5. Il corrige le contenu si nécessaire.
6. Il publie la rubrique sur le site.
7. Il clique sur « Créer le brouillon Brevo ».
8. Payload affiche l'identifiant de la campagne créée et la date de synchronisation.
9. L'administrateur ouvre Brevo, choisit la liste, envoie un test, puis programme ou envoie la campagne.

### Modification avant envoi

1. Le contenu est modifié dans Payload.
2. L'admin signale que la version Payload est plus récente que la dernière synchronisation.
3. Le bouton devient « Mettre à jour le brouillon Brevo ».
4. La synchronisation vérifie d'abord le statut distant de la campagne.
5. Si elle est encore en brouillon, son contenu est mis à jour.
6. Sinon, Payload refuse l'opération avec une explication claire.

### Modification après envoi

- La page web peut être corrigée et republiée.
- L'email déjà envoyé reste un instantané historique immuable.
- Une nouvelle campagne ne peut être créée que par une action distincte et explicite, hors périmètre du MVP si elle n'est pas nécessaire immédiatement.

---

## 4. Périmètre fonctionnel

### Inclus dans le MVP

- collection Payload dédiée ;
- brouillons, versions et publication Payload ;
- page publique de la dernière rubrique ;
- URL permanente pour chaque édition ;
- liste d'archives ;
- prévisualisation web d'un brouillon ;
- prévisualisation email ;
- rendu HTML email via React Email ;
- création d'un brouillon Brevo ;
- mise à jour d'un brouillon Brevo existant ;
- indicateur de synchronisation à jour ou obsolète ;
- contrôle d'accès administrateur ;
- migrations, types, tests et documentation d'exploitation.

### Hors périmètre du MVP

- gestion des contacts Brevo dans Payload ;
- sélection des listes Brevo dans Payload ;
- envoi de test depuis Payload ;
- programmation ou envoi définitif depuis Payload ;
- remontée des statistiques Brevo dans Payload ;
- A/B testing ;
- personnalisation individuelle avancée ;
- éditeur drag-and-drop d'email ;
- synchronisation bidirectionnelle des modifications faites dans l'éditeur Brevo.

---

## 5. Modèle de données Payload

Créer `src/collections/SeasonalIssues.ts` et enregistrer la collection dans `src/payload.config.ts`.

### 5.1 Configuration générale

- `slug`: `seasonal-issues`
- libellé singulier : `Rubrique saisonnière`
- libellé pluriel : `Rubriques saisonnières`
- groupe admin : `Contenu`
- titre admin : champ `title`
- colonnes par défaut : `title`, `season`, `year`, `_status`, `brevoSyncState`, `updatedAt`
- tri par défaut : date de publication décroissante, puis date de création décroissante
- versions : activées
- brouillons : activés
- autosave : activé avec un intervalle raisonnable, par exemple 1 500 ms
- nombre de versions : plafonné, par exemple 50 par document, pour maîtriser la taille de D1

### 5.2 Contrôle d'accès

- lecture anonyme : uniquement les documents `_status = published` ;
- lecture authentifiée : brouillons et documents publiés ;
- création, modification et suppression : utilisateur Payload authentifié ;
- endpoints de prévisualisation et de synchronisation : utilisateur Payload authentifié obligatoire ;
- champs techniques Brevo : non modifiables directement dans le formulaire ou par l'API publique.

### 5.3 Champs éditoriaux

#### Identité

- `title` — texte requis, exemple « Automne 2026 » ;
- `slug` — texte requis, unique et indexé, exemple `automne-2026` ;
- `season` — sélection : `printemps`, `ete`, `automne`, `hiver` ;
- `year` — nombre entier requis ;
- `publicationDate` — date éditoriale utilisée pour l'ordre des archives ;
- `excerpt` — textarea courte pour le chapô, les archives, le SEO et l'introduction email ;
- `heroImage` — relation vers `media`, requise ou fortement recommandée ;
- `heroImagePosition` — option facultative si le cadrage web doit être contrôlé sans activer le crop Worker.

#### Contenu

Créer un champ `blocks` avec un jeu volontairement restreint de blocs compatibles avec le site et l'email :

1. `textSection`
   - contenu Lexical ;
   - fonctionnalités autorisées au MVP : paragraphes, titres H2/H3, gras, italique, liens, listes à puces et listes numérotées ;
   - exclure les tableaux, embeds et mises en page complexes tant que le rendu email ne les gère pas.

2. `image`
   - média requis ;
   - légende facultative ;
   - texte alternatif provenant du média ;
   - lien facultatif autour de l'image.

3. `quote`
   - citation ;
   - auteur ou source facultative.

4. `callToAction`
   - libellé ;
   - URL absolue ou relative au site ;
   - variante visuelle limitée, par exemple principale ou secondaire.

5. `divider`
   - séparateur sémantique sans contenu.

Ne pas inclure le diaporama existant dans le MVP email. Un diaporama web ne se transpose pas proprement dans un client de messagerie.

### 5.4 Champs email

Regrouper dans un onglet ou un groupe « Email » :

- `emailSubject` — requis avant synchronisation, avec valeur initiale dérivée du titre ;
- `emailPreviewText` — préheader recommandé, longueur indicative 40 à 120 caractères ;
- `emailIntro` — facultatif uniquement si une introduction différente du chapô est réellement nécessaire ; sinon réutiliser `excerpt` ;
- `emailWebLinkLabel` — valeur par défaut « Lire cette rubrique sur le site ».

Éviter les variantes de contenu spécifiques à l'email tant qu'un besoin éditorial concret ne les justifie pas. Chaque divergence augmente le risque que les deux versions ne racontent plus la même chose.

### 5.5 Champs techniques Brevo

Regrouper dans un onglet ou une sidebar « Brevo » et les rendre en lecture seule :

- `brevoCampaignId` — identifiant numérique distant ;
- `brevoCampaignStatus` — dernier statut distant connu ;
- `brevoSyncState` — `never`, `syncing`, `synced`, `stale`, `error` ;
- `brevoSyncedAt` — date de la dernière synchronisation réussie ;
- `brevoContentHash` — empreinte du contenu effectivement envoyé à Brevo ;
- `brevoLastError` — message de diagnostic expurgé de toute donnée sensible ;
- `brevoSyncLockAt` — verrou court pour réduire le risque de double création lors de clics concurrents.

Le hash doit être calculé sur une représentation stable des données influençant l'email : sujet, préheader, contenu, médias, URL publique et paramètres de marque. Il ne doit pas inclure les timestamps techniques Payload.

### 5.6 Slug

- Générer le slug depuis le titre à la création.
- Permettre une correction manuelle avant la première publication.
- Après publication, afficher un avertissement avant modification car l'URL publique changerait.
- Valider l'unicité côté Payload et côté base.

---

## 6. Réutilisation et organisation des blocs

Le fichier actuel `src/collections/Pages.ts` déclare ses blocs directement dans la collection. Pour éviter de recopier les définitions :

1. créer `src/blocks/TextSection.ts`, `ImageBlock.ts`, `QuoteBlock.ts`, `CallToActionBlock.ts` et `DividerBlock.ts`, ou un fichier groupé `src/blocks/seasonal.ts` ;
2. utiliser les définitions communes dans `SeasonalIssues` ;
3. ne refactorer `Pages` vers ces définitions que si cela ne modifie pas son schéma existant ;
4. éviter une migration involontaire des pages actuelles.

Le type généré par Payload devient la source des types pour les renderers web et email. Ne pas maintenir une interface TypeScript manuelle parallèle si le type généré suffit.

---

## 7. Rendu public

### 7.1 Accès aux données

Créer `src/lib/seasonal-issues.ts` avec :

- `getLatestPublishedSeasonalIssue()` ;
- `getPublishedSeasonalIssueBySlug(slug)` ;
- `listPublishedSeasonalIssues()` ;
- `getSeasonalIssueDraftByID(id, userContext)` pour la prévisualisation authentifiée.

Les requêtes publiques doivent filtrer explicitement `_status = published`, même si le contrôle d'accès de la collection le fait déjà. Cette redondance rend l'intention claire et réduit le risque de fuite lors d'un futur changement d'accès.

### 7.2 Routes

Créer :

- `src/app/(frontend)/rubrique/page.tsx`
  - affiche la dernière édition publiée ;
  - présente un lien vers les archives ;
  - retourne un état vide éditorialement propre s'il n'existe aucune édition.

- `src/app/(frontend)/rubrique/[slug]/page.tsx`
  - affiche une édition permanente ;
  - retourne `notFound()` pour un brouillon ou un slug inexistant ;
  - expose une navigation vers l'édition précédente et suivante si cela reste simple.

- `src/app/(frontend)/rubrique/archives/page.tsx`, ou une section d'archives dans `/rubrique`
  - liste les éditions par date décroissante ;
  - affiche saison, année, titre, chapô et vignette.

La route concrète `/rubrique` prendra la priorité sur l'actuelle route dynamique `[slug]`. Une fois la migration validée, supprimer ou archiver le document générique `pages` dont le slug est `rubrique` afin d'éviter deux sources de vérité.

### 7.3 Composants web

Créer :

- `src/components/seasonal/SeasonalIssuePage.tsx` ;
- `src/components/seasonal/SeasonalBlocks.tsx` ;
- `src/components/seasonal/SeasonalArchive.tsx` ;
- éventuellement des composants de bloc spécifiques.

Réutiliser les helpers `responsiveImage` et les styles du site lorsque possible. Ajouter les styles saisonniers à `src/app/(frontend)/styles.css` en conservant les variables de couleur, les polices et les conventions existantes.

### 7.4 SEO et partage

- générer `title` et `description` depuis le document ;
- utiliser `heroImage` pour Open Graph si l'URL publique du média est absolue ;
- définir une URL canonique ;
- s'assurer qu'un brouillon n'est jamais indexable ;
- ajouter la rubrique à la navigation principale ou au footer selon la décision éditoriale.

---

## 8. Prévisualisation des brouillons

### 8.1 Prévisualisation web

Créer une route serveur réservée aux utilisateurs Payload, par exemple :

`/admin-preview/rubrique/[id]`

Cette route :

- vérifie la session Payload ;
- charge la version la plus récente avec `draft: true` ;
- réutilise exactement `SeasonalIssuePage` ;
- ajoute `robots: noindex, nofollow` ;
- ne dépend pas d'un token exposé dans l'URL si le cookie de session admin suffit.

### 8.2 Prévisualisation email

Créer un endpoint authentifié renvoyant le HTML email, par exemple :

`GET /api/seasonal-issues/:id/email-preview`

La vue admin ouvre ce HTML dans un nouvel onglet ou dans une fenêtre dédiée. Ajouter une largeur de prévisualisation mobile et desktop si cela peut être réalisé sans construire un éditeur complet.

### 8.3 État non enregistré

Une synchronisation ou prévisualisation serveur ne peut utiliser que des données enregistrées. Le composant admin doit donc :

- soit enregistrer automatiquement le formulaire comme brouillon avant l'action ;
- soit désactiver l'action lorsque le formulaire contient des changements non enregistrés et afficher « Enregistrez le brouillon avant de continuer ».

Choix recommandé pour le MVP : désactiver et expliquer. Ce comportement est plus prévisible qu'une sauvegarde implicite suivie d'un appel externe.

---

## 9. Génération de l'email React

### 9.1 Dépendance

Ajouter une version explicitement fixée de `react-email` compatible avec React 19 et le build Cloudflare. Avant de poursuivre l'intégration, réaliser un test minimal de rendu pendant `pnpm build` et dans l'environnement de preview OpenNext.

Le test de compatibilité Cloudflare est un jalon bloquant : si le package apporte une dépendance Node incompatible, conserver les composants React mais remplacer uniquement la fonction de rendu par une solution supportée par le Worker.

### 9.2 Fichiers proposés

- `src/emails/SeasonalIssueEmail.tsx` — structure complète de l'email ;
- `src/emails/components/EmailHeader.tsx` ;
- `src/emails/components/EmailFooter.tsx` ;
- `src/emails/renderSeasonalBlocks.tsx` ;
- `src/emails/renderLexicalEmail.tsx` ;
- `src/lib/render-seasonal-email.ts` — orchestration et retour HTML ;
- `src/lib/email-url.ts` — normalisation des URL absolues.

### 9.3 Structure de l'email

L'email doit contenir :

1. préheader invisible mais accessible aux clients mail ;
2. lien miroir `{{ mirror }}` ;
3. en-tête Charousse ;
4. titre, saison et image principale ;
5. chapô ;
6. blocs de contenu ;
7. bouton vers l'URL publique permanente ;
8. coordonnées et mentions de l'association ;
9. lien de désinscription `{{ unsubscribe }}` clairement visible.

Les placeholders Brevo doivent rester intacts après le rendu React et la sérialisation HTML.

### 9.4 Contraintes email

- largeur principale proche de 600 px ;
- styles essentiels inline ;
- pas de JavaScript ;
- pas de CSS dépendant des variables du site ;
- polices de repli sûres, car les polices web ne sont pas universellement prises en charge ;
- images avec largeur, hauteur et texte alternatif ;
- URL d'images et de liens toujours absolues ;
- poids HTML inférieur à la limite Brevo et suffisamment compact pour éviter la troncature Gmail ;
- contraste et taille de texte accessibles ;
- rendu acceptable sans images.

### 9.5 Rendu du contenu Lexical

Ne pas injecter aveuglément le HTML web dans l'email. Implémenter un sérialiseur explicite pour les nœuds autorisés :

- paragraphe ;
- titre H2/H3 ;
- texte ;
- gras et italique ;
- lien ;
- liste ordonnée ou non ordonnée ;
- saut de ligne.

Pour un type de nœud inconnu :

- journaliser un avertissement côté serveur ;
- produire un fallback textuel sûr si possible ;
- ne jamais rendre du HTML non assaini ;
- ajouter un test avant d'autoriser ce type dans l'éditeur.

---

## 10. URL publiques et médias dans les emails

Les médias actuels peuvent utiliser des chemins relatifs comme `/api/media/file/...`. Les clients mail et Brevo ont besoin d'URL absolues.

### Configuration

Ajouter :

- `PUBLIC_SITE_URL`, exemple `https://charousse.fr` ;
- validation au démarrage ou lors de la synchronisation ;
- aucune valeur de production codée en dur dans le renderer.

### Normalisation

- une URL commençant par `/` est résolue contre `PUBLIC_SITE_URL` ;
- une URL `https://` valide est conservée ;
- les schémas non sûrs sont rejetés ;
- en production, refuser les URL `localhost` ;
- choisir pour l'email la variante d'image adaptée, typiquement `md` ou une largeur proche de 1 200 px pour les écrans haute densité ;
- vérifier que les fichiers R2 sont publiquement accessibles depuis l'extérieur avant le premier test Brevo.

---

## 11. Client Brevo serveur

Créer `src/lib/brevo/client.ts` avec une petite couche typée autour de `fetch`.

### 11.1 Configuration

- `BREVO_API_KEY` — secret Cloudflare, jamais exposé au client ;
- `BREVO_SENDER_ID` — identifiant d'un expéditeur déjà validé dans Brevo ;
- `BREVO_API_BASE_URL` — valeur par défaut `https://api.brevo.com/v3`, surchargeable uniquement pour les tests ;
- `PUBLIC_SITE_URL` — nécessaire au HTML email.

Mettre à jour :

- `.env.example` avec des valeurs factices et des commentaires ;
- `cloudflare-env.d.ts` via la commande de génération prévue par le projet ;
- la documentation Cloudflare pour l'ajout du secret ;
- les variables des environnements staging et production.

Ne jamais committer une vraie clé dans `.env.example`, les fixtures, les snapshots ou les logs.

### 11.2 Fonctions

Implémenter :

- `createBrevoCampaignDraft(input)` ;
- `getBrevoCampaign(campaignId)` ;
- `updateBrevoCampaignDraft(campaignId, input)` ;
- `toSafeBrevoError(response)`.

Chaque appel doit :

- envoyer `api-key`, `accept` et `content-type` ;
- appliquer un timeout avec `AbortController` ;
- traiter les réponses non JSON ;
- convertir les erreurs Brevo en messages utiles mais non sensibles ;
- ne jamais journaliser les headers d'authentification ;
- rester sans retry automatique sur la création, afin d'éviter les doublons en cas de réponse réseau ambiguë.

### 11.3 Données envoyées à la création

- `name`: par exemple `Rubrique saisonnière — Automne 2026` ;
- `sender`: `{ id: BREVO_SENDER_ID }` ;
- `subject`: `emailSubject` ;
- `previewText`: `emailPreviewText` ;
- `htmlContent`: résultat de React Email ;
- `mirrorActive`: activé si cohérent avec le lien miroir du template ;
- un tag stable, par exemple `rubrique-saisonniere`.

Ne pas fournir `recipients` dans le MVP : ils seront sélectionnés dans Brevo.

---

## 12. Endpoint de synchronisation Brevo

Ajouter un endpoint Payload ou une route serveur équivalente :

`POST /api/seasonal-issues/:id/sync-brevo`

### 12.1 Préconditions

1. utilisateur authentifié ;
2. document existant ;
3. contenu enregistré ;
4. sujet et préheader valides ;
5. image et URL publique résolubles ;
6. variables Brevo présentes ;
7. aucun verrou de synchronisation récent ;
8. HTML généré avec succès ;
9. placeholders de miroir et de désinscription présents ;
10. taille HTML acceptable.

La rubrique peut rester en brouillon éditorial pendant la création du brouillon Brevo, mais le lien « lire sur le site » ne fonctionnera publiquement qu'après publication. Afficher un avertissement si l'utilisateur synchronise avant de publier.

### 12.2 Algorithme

#### Sans `brevoCampaignId`

1. poser `brevoSyncState = syncing` et `brevoSyncLockAt` ;
2. générer le contenu et son hash ;
3. appeler la création Brevo ;
4. enregistrer l'identifiant, le statut, le hash et la date ;
5. passer l'état à `synced` ;
6. en cas d'erreur, passer à `error`, conserver un diagnostic sûr et libérer le verrou.

#### Avec `brevoCampaignId`

1. lire la campagne distante ;
2. vérifier qu'elle est encore en brouillon et modifiable ;
3. refuser avec HTTP 409 si elle est envoyée, en file, suspendue ou archivée ;
4. mettre à jour le contenu ;
5. enregistrer le nouveau hash et la date ;
6. remettre l'état à `synced`.

### 12.3 Idempotence et double clic

- désactiver le bouton pendant l'appel ;
- utiliser `brevoSyncLockAt` avec expiration courte ;
- relire le document après la pose du verrou ;
- ne pas retry automatiquement un POST de création après un timeout ;
- si Brevo a peut-être créé la campagne mais que la réponse a été perdue, afficher une erreur demandant une vérification manuelle dans Brevo avant un nouvel essai ;
- journaliser un identifiant de corrélation ne contenant aucune donnée personnelle.

---

## 13. Interface d'administration Payload

### 13.1 Composant d'actions

Ajouter un champ `ui` ou un composant injecté dans la vue d'édition, par exemple :

`src/components/admin/SeasonalIssueActions.tsx`

Le composant doit utiliser les composants de `@payloadcms/ui` et être enregistré dans la configuration de la collection, puis dans l'import map générée par Payload.

### 13.2 Informations affichées

- statut éditorial Payload ;
- état de synchronisation Brevo ;
- campagne Brevo n°X ;
- dernière synchronisation ;
- message « Des changements n'ont pas encore été envoyés à Brevo » si le hash courant diffère ;
- dernier message d'erreur, formulé pour un administrateur non technique.

### 13.3 Actions

- « Prévisualiser sur le site » ;
- « Prévisualiser l'email » ;
- « Créer le brouillon Brevo » si aucune campagne n'est liée ;
- « Mettre à jour le brouillon Brevo » si une campagne modifiable existe ;
- lien ou instruction « Ouvrir la campagne dans Brevo » après synchronisation.

Ne pas coder en dur une URL interne de l'application Brevo tant que son format stable n'est pas confirmé. À défaut, afficher l'identifiant de campagne avec un lien générique vers les campagnes Brevo.

### 13.4 États et messages

- bouton désactivé si le formulaire a des changements non enregistrés ;
- bouton avec état de chargement pendant la requête ;
- confirmation simple avant la première création externe ;
- succès : « Brouillon Brevo créé. Terminez l'envoi dans Brevo. » ;
- conflit : « Cette campagne n'est plus modifiable dans Brevo. Aucun contenu n'a été écrasé. » ;
- configuration absente : message indiquant quelle variable manque, sans afficher sa valeur ;
- réseau : proposer de réessayer seulement si la création distante est certaine de ne pas avoir abouti.

---

## 14. Détection d'une synchronisation obsolète

Créer `src/lib/seasonal-email-hash.ts`.

### Stratégie

1. extraire uniquement les champs qui influencent l'email ;
2. normaliser l'ordre des clés et les valeurs absentes ;
3. représenter les médias par leur identifiant et URL utile ;
4. sérialiser de façon déterministe ;
5. calculer un SHA-256 avec Web Crypto, compatible Workers ;
6. comparer au `brevoContentHash` stocké.

L'état affiché peut être dérivé ainsi :

- aucun identifiant : `never` ;
- erreur du dernier appel : `error` ;
- hash identique : `synced` ;
- hash différent : `stale`.

Éviter de mettre à jour le document à chaque frappe uniquement pour passer à `stale`. Le composant admin peut calculer cet état à l'ouverture, et l'enregistrer lors d'une sauvegarde ou d'une synchronisation.

---

## 15. Migration et reprise du contenu existant

### 15.1 Schéma

Après ajout de la collection :

1. exécuter `pnpm run generate:types` ;
2. vérifier `src/payload-types.ts` ;
3. créer une migration Payload nommée clairement ;
4. relire la migration D1 avant exécution ;
5. tester la montée et, si le projet le permet, le rollback en local.

### 15.2 Rubrique actuelle

Le contenu actuel semble exister sous forme d'une page Payload générique de slug `rubrique`, issue de DatoCMS. Prévoir un script ponctuel ou une migration de données qui :

- retrouve cette page ;
- crée une première `seasonal-issue` ;
- transpose les blocs texte et image compatibles ;
- laisse les champs email à compléter manuellement ;
- ne supprime pas la page source automatiquement ;
- produit un compte rendu des blocs ignorés.

Après validation visuelle et éditoriale :

- publier la nouvelle édition ;
- vérifier `/rubrique` et son URL permanente ;
- archiver ou supprimer manuellement l'ancien document `pages/rubrique` ;
- conserver un export de sécurité si nécessaire.

---

## 16. Tests

### 16.1 Tests unitaires

Ajouter des tests pour :

- génération et validation du slug ;
- conversion des URLs relatives en URLs absolues ;
- rejet de `localhost` en production ;
- hash déterministe ;
- changement de hash lorsque le sujet, le texte, une image ou un lien change ;
- stabilité du hash lorsque seul `updatedAt` change ;
- rendu de chaque type de bloc email ;
- rendu Lexical : titre, paragraphe, gras, italique, lien et liste ;
- conservation littérale de `{{ mirror }}` et `{{ unsubscribe }}` ;
- échappement du texte et absence d'injection HTML ;
- message d'erreur Brevo expurgé.

### 16.2 Tests d'intégration Payload

- un anonyme ne lit pas un brouillon ;
- un anonyme lit une édition publiée ;
- un admin lit la dernière version brouillon ;
- les champs Brevo ne sont pas modifiables par une requête publique ;
- la prévisualisation refuse un utilisateur anonyme ;
- la synchronisation refuse un utilisateur anonyme ;
- la synchronisation valide les champs requis ;
- la première synchronisation crée et stocke l'identifiant ;
- la seconde met à jour le même brouillon ;
- une campagne envoyée provoque un conflit sans écrasement ;
- une erreur réseau place le document dans un état récupérable.

Le client Brevo doit être mocké. Aucun test automatique ne doit appeler le vrai compte Brevo.

### 16.3 Tests end-to-end Playwright

Compléter les tests existants :

- accès à la liste « Rubriques saisonnières » ;
- création d'un brouillon minimal ;
- présence des actions de prévisualisation ;
- prévisualisation web authentifiée ;
- prévisualisation email ;
- publication puis affichage sur `/rubrique` ;
- accès à `/rubrique/[slug]` ;
- absence d'un brouillon sur le frontend public ;
- affichage des archives.

Le scénario Brevo E2E doit utiliser un faux serveur configuré par `BREVO_API_BASE_URL`, jamais l'API réelle.

### 16.4 Vérification visuelle email

Avant mise en production :

- Gmail web et mobile ;
- Apple Mail ;
- Outlook, au minimum une version de bureau représentative ;
- affichage sombre si possible ;
- images bloquées ;
- liens miroir, site et désinscription ;
- largeur mobile proche de 320 px ;
- texte long et titres sur plusieurs lignes.

L'envoi réel de ces tests reste effectué depuis le brouillon Brevo.

### 16.5 Commandes de validation

Depuis `payload-site/` :

```bash
pnpm run generate:types
pnpm lint
pnpm test:int
pnpm test:e2e
pnpm build
pnpm preview
```

Le build et la preview Cloudflare sont obligatoires : une réussite dans le serveur Next local ne garantit pas la compatibilité avec Workers/OpenNext.

---

## 17. Sécurité et conformité

- stocker `BREVO_API_KEY` comme secret Cloudflare ;
- ne jamais transmettre la clé à un composant client ;
- restreindre les endpoints à une session Payload valide ;
- utiliser un expéditeur Brevo déjà validé ;
- conserver un lien de désinscription visible ;
- ne pas stocker les destinataires dans D1 ;
- ne pas journaliser le contenu complet de l'email si celui-ci peut contenir des informations sensibles ;
- limiter les erreurs retournées au navigateur ;
- ajouter des limites de taille au contenu et au HTML ;
- assainir ou sérialiser explicitement tout contenu riche ;
- interdire les schémas de liens dangereux ;
- protéger la synchronisation contre les doubles clics et appels concurrents ;
- vérifier les droits côté serveur même si le bouton est masqué côté client.

---

## 18. Observabilité et exploitation

Journaliser sous forme structurée :

- identifiant Payload de la rubrique ;
- identifiant Brevo si connu ;
- type d'opération : create, get ou update ;
- résultat et code HTTP ;
- durée ;
- identifiant de corrélation ;
- message d'erreur sûr.

Ne jamais journaliser :

- clé API ;
- headers complets ;
- HTML complet ;
- cookies de session ;
- liste de destinataires.

Prévoir dans le README une procédure courte :

1. vérifier les secrets ;
2. retrouver une campagne par son identifiant ;
3. diagnostiquer un état `error` ;
4. lever manuellement un verrou expiré ;
5. réconcilier un timeout ambigu après vérification dans Brevo.

---

## 19. Découpage recommandé des développements

### Lot 0 — Spike de compatibilité

- installer React Email sur une branche dédiée ;
- rendre un email minimal ;
- exécuter `pnpm build` et la preview OpenNext ;
- tester un `fetch` mocké au format Brevo depuis le runtime Worker ;
- valider la taille du bundle.

**Sortie attendue :** preuve que le renderer et le client HTTP fonctionnent sur Cloudflare.

### Lot 1 — Modèle éditorial

- créer les définitions de blocs ;
- créer `SeasonalIssues` ;
- activer drafts et versions ;
- définir les accès ;
- enregistrer la collection ;
- générer les types et la migration ;
- ajouter les tests d'accès.

**Sortie attendue :** une rubrique peut être créée, sauvegardée en brouillon et publiée dans Payload.

### Lot 2 — Site public

- créer les helpers de données ;
- créer les renderers web ;
- créer `/rubrique`, `/rubrique/[slug]` et les archives ;
- ajouter SEO et navigation ;
- ajouter les tests frontend.

**Sortie attendue :** seule une édition publiée est visible publiquement.

### Lot 3 — Email et prévisualisation

- créer le template React Email ;
- créer le sérialiseur Lexical ;
- normaliser les médias et URLs ;
- créer l'endpoint de prévisualisation ;
- créer la route de prévisualisation web du brouillon ;
- ajouter les tests unitaires et visuels de base.

**Sortie attendue :** le même document possède deux prévisualisations cohérentes.

### Lot 4 — Synchronisation Brevo

- ajouter la configuration et les secrets ;
- créer le client REST ;
- créer l'endpoint de synchronisation ;
- ajouter le hash et les états ;
- gérer création, mise à jour, conflit et timeout ;
- mocker Brevo dans les tests.

**Sortie attendue :** un brouillon Brevo est créé puis mis à jour sans possibilité d'envoi depuis Payload.

### Lot 5 — Expérience admin

- créer le composant d'actions ;
- gérer les états non enregistré, chargement, succès et erreur ;
- afficher le statut de synchronisation ;
- ajouter les boutons de preview ;
- régénérer l'import map ;
- compléter les tests Playwright admin.

**Sortie attendue :** le parcours complet est utilisable par une personne non technique.

### Lot 6 — Reprise et mise en production

- importer la rubrique existante ;
- effectuer la recette éditoriale ;
- tester le brouillon dans le vrai compte Brevo sans l'envoyer ;
- réaliser les envois de test depuis Brevo ;
- déployer les migrations D1 ;
- déployer l'application ;
- surveiller les logs ;
- archiver l'ancienne page générique après validation.

**Sortie attendue :** première rubrique publiée et brouillon Brevo prêt à être diffusé.

---

## 20. Fichiers principaux envisagés

### À créer

- `src/collections/SeasonalIssues.ts`
- `src/blocks/seasonal.ts` ou plusieurs fichiers sous `src/blocks/`
- `src/lib/seasonal-issues.ts`
- `src/lib/seasonal-email-hash.ts`
- `src/lib/render-seasonal-email.ts`
- `src/lib/email-url.ts`
- `src/lib/brevo/client.ts`
- `src/emails/SeasonalIssueEmail.tsx`
- `src/emails/renderSeasonalBlocks.tsx`
- `src/emails/renderLexicalEmail.tsx`
- `src/components/seasonal/SeasonalIssuePage.tsx`
- `src/components/seasonal/SeasonalBlocks.tsx`
- `src/components/seasonal/SeasonalArchive.tsx`
- `src/components/admin/SeasonalIssueActions.tsx`
- `src/app/(frontend)/rubrique/page.tsx`
- `src/app/(frontend)/rubrique/[slug]/page.tsx`
- route de preview web authentifiée
- tests unitaires, intégration et E2E correspondants
- migration Payload/D1

### À modifier

- `src/payload.config.ts`
- `src/payload-types.ts` via génération
- `src/app/(frontend)/styles.css`
- `src/lib/site.ts` pour la navigation si nécessaire
- `src/app/(payload)/admin/importMap.js` via génération
- `.env.example`
- `cloudflare-env.d.ts` via génération
- `README.md`
- configurations de test pour le faux endpoint Brevo

---

## 21. Critères d'acceptation

La fonctionnalité est terminée lorsque :

- [ ] un admin peut créer une rubrique saisonnière en brouillon ;
- [ ] l'autosave et l'historique de versions fonctionnent ;
- [ ] un brouillon n'est jamais visible publiquement ;
- [ ] une édition publiée apparaît sur `/rubrique` ;
- [ ] chaque édition possède une URL permanente ;
- [ ] les archives listent uniquement les éditions publiées ;
- [ ] les previews web et email utilisent la dernière version enregistrée ;
- [ ] l'email restitue tous les blocs autorisés ;
- [ ] toutes les images et tous les liens de l'email sont absolus ;
- [ ] le lien vers le site, le lien miroir et la désinscription sont présents ;
- [ ] Payload peut créer un brouillon Brevo sans destinataire ;
- [ ] une modification Payload peut mettre à jour ce brouillon ;
- [ ] Payload refuse d'écraser une campagne non modifiable ;
- [ ] aucun envoi définitif n'est possible depuis Payload ;
- [ ] la clé Brevo n'apparaît ni dans le navigateur, ni dans les logs, ni dans Git ;
- [ ] les tests n'appellent jamais le compte Brevo réel ;
- [ ] lint, tests, build Next et preview Cloudflare réussissent ;
- [ ] le parcours est documenté pour l'administrateur et l'exploitant.

---

## 22. Points à confirmer avant implémentation

Les choix suivants ne bloquent pas la conception, mais doivent être confirmés avant le Lot 1 :

1. **URL publique**
   - recommandation : `/rubrique` pour la dernière édition et `/rubrique/[slug]` pour les archives.

2. **Nom dans l'admin**
   - recommandation : « Rubriques saisonnières ».

3. **Jeu de blocs initial**
   - recommandation : texte, image, citation, bouton et séparateur uniquement.

4. **Expéditeur Brevo**
   - récupérer l'identifiant de l'expéditeur déjà validé et le configurer via `BREVO_SENDER_ID`.

5. **Contenu existant**
   - décider si l'ancienne rubrique devient la première archive ou si la nouvelle collection commence avec la prochaine édition.

6. **Emplacement des archives**
   - recommandation : section en bas de `/rubrique` au MVP ; route dédiée seulement si le volume le justifie.

7. **Publication avant synchronisation**
   - recommandation : autoriser la synchronisation d'un brouillon avec avertissement, mais exiger la publication avant l'envoi final réalisé dans Brevo.

---

## 23. Références techniques

- Brevo — créer une campagne : <https://developers.brevo.com/reference/create-email-campaign>
- Brevo — mettre à jour une campagne : <https://developers.brevo.com/reference/update-email-campaign>
- Brevo — envoyer une campagne : <https://developers.brevo.com/reference/send-email-campaign-now>
- Brevo — lien de désinscription : <https://help.brevo.com/hc/fr/articles/209553645-Ins%C3%A9rer-un-lien-de-d%C3%A9sinscription-personnalis%C3%A9-dans-vos-emails>
- React Email — rendu HTML : <https://react.email/docs/utilities/render>
- Payload — drafts : <https://payloadcms.com/docs/versions/drafts>
- Payload — versions : <https://payloadcms.com/docs/versions/overview>
- Payload — autosave : <https://payloadcms.com/docs/versions/autosave>
- Payload — composants de vue d'édition : <https://payloadcms.com/docs/custom-components/edit-view>
- Payload — champs UI personnalisés : <https://payloadcms.com/docs/fields/ui>
- Payload — API REST et endpoints personnalisés : <https://payloadcms.com/docs/rest-api/overview>
