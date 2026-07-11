# Plan de corrections — Rubrique saisonnière et synchronisation Brevo

## 1. Objectif

Ce document transforme les conclusions de la revue de code en un plan d'implémentation vérifiable.

Les corrections doivent garantir que :

1. une rubrique ne peut pas créer plusieurs campagnes Brevo à cause de requêtes concurrentes ;
2. l'état `synced` signifie réellement que tout le HTML actuellement généré correspond au contenu envoyé ;
3. le dernier statut distant Brevo connu est conservé et présenté correctement ;
4. les routes, contrôles d'accès, erreurs et scénarios de synchronisation sont couverts par des tests ;
5. les pages publiques possèdent les métadonnées SEO et de partage attendues ;
6. l'interface d'administration fournit les informations nécessaires sans obliger l'administrateur à inspecter les champs techniques ;
7. les prévisualisations authentifiées ne sont pas mises en cache ;
8. une modification de slug publiée demande une confirmation explicite ;
9. les erreurs d'infrastructure ne sont pas masquées en faux « introuvable ».

Le périmètre reste limité à `payload-site/`. Aucune fonctionnalité d'envoi, de programmation ou de gestion des destinataires ne doit être ajoutée à Payload.

---

## 2. Ordre recommandé

Appliquer les travaux dans cet ordre :

1. sécuriser le verrou et la création Brevo ;
2. rendre l'empreinte fidèle au HTML généré ;
3. corriger la gestion du statut distant et des erreurs ;
4. compléter les tests serveur et Payload ;
5. améliorer l'interface d'administration ;
6. compléter SEO, cache et confirmation du slug ;
7. ajouter les tests Playwright et réaliser la validation finale.

Les lots 1 à 4 sont bloquants avant une première utilisation avec le vrai compte Brevo.

---

## 3. Lot 1 — Verrou atomique de synchronisation

### 3.1 Problème

Le flux actuel effectue :

1. lecture du document ;
2. vérification de `brevoSyncLockAt` ;
3. écriture d'un nouveau verrou ;
4. relecture du document.

Deux requêtes peuvent s'intercaler et toutes les deux atteindre la création distante. Le bouton désactivé côté navigateur protège uniquement un onglet et ne constitue pas un verrou serveur.

Fichiers concernés :

- `src/lib/brevo/sync.ts` ;
- éventuellement un nouveau `src/lib/brevo/lock.ts` ;
- tests du flux de synchronisation.

### 3.2 Comportement attendu

- L'acquisition du verrou doit être une opération atomique côté D1.
- Une seule requête obtient le verrou pour un document donné.
- Une requête concurrente reçoit un conflit HTTP `409` avant tout appel Brevo.
- Le verrou contient un jeton unique, et pas uniquement une date susceptible d'être identique.
- Seule la requête propriétaire du jeton peut libérer ou finaliser son verrou.
- Un verrou expiré peut être repris après deux minutes.
- Aucun retry automatique ne doit être ajouté au `POST` de création Brevo.

### 3.3 Modèle recommandé

Remplacer le champ date seul par deux informations :

- `brevoSyncLockAt` : date d'acquisition ;
- `brevoSyncLockToken` : UUID aléatoire du propriétaire.

Ajouter `brevoSyncLockToken` comme champ technique caché et non modifiable par l'API publique. Générer les types et une migration D1.

L'acquisition doit utiliser un `UPDATE` conditionnel unique, conceptuellement :

```sql
UPDATE seasonal_issues
SET brevo_sync_lock_at = ?, brevo_sync_lock_token = ?, brevo_sync_state = 'syncing'
WHERE id = ?
  AND (
    brevo_sync_lock_at IS NULL
    OR brevo_sync_lock_at < ?
  );
```

La synchronisation continue uniquement si une ligne a été modifiée. Il faut utiliser l'accès SQL/transaction fourni par l'adaptateur D1, sans construire la requête à partir de chaînes éditoriales.

La finalisation doit également être conditionnée par le jeton :

```sql
UPDATE seasonal_issues
SET brevo_sync_lock_at = NULL, brevo_sync_lock_token = NULL, ...
WHERE id = ? AND brevo_sync_lock_token = ?;
```

Si l'adaptateur rend cette opération trop couplée à son schéma interne, isoler tout le SQL dans `src/lib/brevo/lock.ts`. Le reste de `sync.ts` ne doit connaître que :

```ts
acquireBrevoSyncLock(id): Promise<{ token: string } | null>
completeBrevoSync(id, token, data): Promise<boolean>
failBrevoSync(id, token, safeError): Promise<boolean>
```

### 3.4 Gestion des cas limites

- Si l'acquisition échoue : retourner un `BrevoSyncConflictError`, sans modifier `brevoSyncState`.
- Si le verrou est perdu pendant le rendu : arrêter avant l'appel Brevo.
- Si le verrou est perdu après la création distante : enregistrer une erreur de réconciliation explicite et ne pas relancer la création.
- Si la création distante réussit mais que l'enregistrement local échoue : conserver un message demandant une vérification manuelle dans Brevo. Journaliser l'identifiant de campagne si celui-ci est connu, sans journaliser la clé API ni le HTML.
- La libération ne doit jamais effacer le verrou d'une requête concurrente plus récente.

### 3.5 Tests obligatoires

- deux synchronisations concurrentes sans `brevoCampaignId` n'appellent la création qu'une fois ;
- la seconde requête reçoit un conflit ;
- un verrou non expiré bloque l'appel ;
- un verrou expiré peut être repris ;
- un ancien propriétaire ne peut pas libérer un nouveau verrou ;
- un timeout ambigu de création libère le verrou mais place le document en `error` avec le message de réconciliation ;
- aucun test ne contacte l'API Brevo réelle.

### 3.6 Critères d'acceptation

- Un test concurrent reproductible prouve qu'un seul `POST /emailCampaigns` est émis.
- Toutes les sorties, succès ou erreur, laissent le document dans un état récupérable.
- La migration monte et redescend sur une base D1 locale.

---

## 4. Lot 2 — Empreinte fidèle au contenu email

### 4.1 Problème

L'empreinte actuelle est calculée sur une représentation partielle des données. Elle n'inclut notamment pas :

- le texte alternatif des images, alors qu'il est rendu dans le HTML ;
- les changements de `EmailHeader` et `EmailFooter` ;
- les styles, couleurs et libellés codés dans les composants email ;
- toute évolution future du renderer Lexical ou des composants de blocs.

Une campagne peut donc apparaître `synced` alors que le HTML actuel serait différent du HTML envoyé à Brevo.

Fichiers concernés :

- `src/lib/seasonal-email-hash.ts` ;
- `src/lib/render-seasonal-email.tsx` ;
- `src/lib/brevo/sync.ts` ;
- `src/emails/**` ;
- tests email.

### 4.2 Stratégie recommandée

Calculer l'empreinte directement à partir du HTML final rendu et des propriétés Brevo qui ne sont pas forcément contenues dans le HTML :

```ts
type SeasonalEmailFingerprintInput = {
  html: string
  subject: string
  previewText: string | null
  senderID: number
}
```

Normaliser les fins de ligne si le renderer peut en produire de différentes selon le runtime, puis calculer le SHA-256 de cette structure canonique.

Le renderer doit retourner le hash avec le HTML afin d'éviter deux rendus divergents dans une même synchronisation :

```ts
type RenderedSeasonalEmail = {
  html: string
  contentHash: string
  publicIssueURL: string
}
```

Le statut doit utiliser exactement la même fonction de rendu que la synchronisation. Il ne faut pas maintenir deux listes manuelles distinctes de champs influençant l'email.

### 4.3 Alternative acceptable

Si le coût du rendu HTML à chaque ouverture de l'administration devient trop important :

- conserver la structure canonique actuelle ;
- ajouter `alt`, dimensions et URL sélectionnée à chaque média ;
- ajouter une constante `SEASONAL_EMAIL_TEMPLATE_VERSION` ;
- incrémenter cette constante à chaque modification du template ou du renderer.

Cette alternative est plus fragile et doit être accompagnée d'un commentaire visible dans les composants email. Le hash du HTML reste préférable.

### 4.4 Points d'attention

- Le hash ne doit pas inclure `updatedAt`, `createdAt`, l'état du verrou ou les messages d'erreur.
- Il doit inclure le sujet, le préheader et l'expéditeur réellement envoyés à Brevo.
- Une modification d'alt text doit produire `stale`.
- Une modification de styles ou de footer doit pouvoir invalider les campagnes existantes.
- Les placeholders `{{ mirror }}` et `{{ unsubscribe }}` doivent rester littéraux avant le hash et dans le HTML envoyé.

### 4.5 Tests obligatoires

- même HTML et mêmes paramètres : même hash ;
- sujet, préheader, texte, lien, image, alt text ou expéditeur modifié : hash différent ;
- uniquement `updatedAt` modifié : même hash ;
- une version de template différente : hash différent si l'alternative avec version est retenue ;
- `sync-status` retourne `stale` lorsque l'alt text ou le template diffère ;
- le hash stocké après synchronisation correspond au HTML transmis au mock Brevo.

### 4.6 Critères d'acceptation

- Il existe une seule définition de ce qui est « synchronisé ».
- Aucun champ ou composant influençant le rendu ne peut changer sans faire évoluer le hash.

---

## 5. Lot 3 — Statut distant Brevo et erreurs récupérables

### 5.1 Problème

Lorsque `getBrevoCampaign()` retourne un statut autre que `draft`, la synchronisation est refusée, mais le statut découvert n'est pas enregistré dans `brevoCampaignStatus`.

### 5.2 Comportement attendu

- Enregistrer `remote.status` immédiatement après la lecture distante.
- Si le statut est `draft`, poursuivre la mise à jour.
- Sinon :
  - conserver le statut distant ;
  - libérer le verrou avec son jeton ;
  - placer la synchronisation dans un état explicite ;
  - retourner HTTP `409` ;
  - ne jamais appeler l'endpoint Brevo de mise à jour.
- Le composant admin ne doit plus proposer une action de mise à jour comme si la campagne était modifiable.

### 5.3 Choix d'état

Conserver `brevoSyncState = error` pour éviter une migration supplémentaire, mais afficher un message fonctionnel spécifique :

> Campagne Brevo envoyée ou programmée : le contenu historique ne peut plus être modifié.

Une évolution ultérieure pourrait ajouter `locked` ou `immutable`, mais ce n'est pas nécessaire au correctif.

### 5.4 Ne plus masquer les erreurs d'infrastructure

`getSeasonalIssueDraftByID()` ne doit pas transformer toute exception en `null`.

Recommandation :

- retourner `null` uniquement pour une erreur Payload « not found » ou un refus d'accès attendu ;
- relancer les erreurs D1, de configuration et de sérialisation ;
- convertir ces erreurs au niveau des routes en réponse `500` avec un message utilisateur générique ;
- journaliser côté serveur une erreur structurée avec un identifiant de corrélation, sans données sensibles.

### 5.5 Tests obligatoires

- `draft` autorise l'update ;
- `scheduled`, `sent`, `queued`, `suspended` ou tout autre statut non `draft` refuse l'update ;
- le statut distant refusé est stocké ;
- aucune requête `PUT` n'est effectuée après le conflit ;
- une erreur D1 produit une erreur serveur et non un faux `404` ;
- les erreurs rendues au navigateur ne contiennent jamais la clé API, les headers ou le HTML.

---

## 6. Lot 4 — Couverture de tests serveur et Payload

### 6.1 Organisation recommandée

Séparer les tests par responsabilité :

- `tests/int/seasonal-email.int.spec.ts` : rendu, URLs, hash et client HTTP Brevo ;
- `tests/int/seasonal-access.int.spec.ts` : collection et champs techniques ;
- `tests/int/seasonal-sync.int.spec.ts` : orchestration et états ;
- `tests/int/seasonal-routes.int.spec.ts` : authentification et réponses HTTP ;
- `tests/e2e/seasonal-admin.e2e.spec.ts` : parcours administrateur ;
- `tests/e2e/seasonal-frontend.e2e.spec.ts` : publication et frontend.

### 6.2 Faux Brevo

Le client doit être injectable afin que `syncSeasonalIssueToBrevo` puisse recevoir un client mocké :

```ts
type BrevoCampaignClient = {
  createDraft(input): Promise<{ id: number }>
  getCampaign(id): Promise<BrevoCampaign>
  updateDraft(id, input): Promise<void>
}
```

La valeur par défaut utilise le vrai client serveur. Les tests passent un mock en mémoire ou un faux serveur local. Ne jamais définir une vraie `BREVO_API_KEY` dans les fixtures.

### 6.3 Matrice minimale d'intégration

#### Accès

- un anonyme ne lit pas un brouillon ;
- un anonyme lit une rubrique publiée ;
- un administrateur lit la dernière version brouillon ;
- un anonyme reçoit `401` sur preview email, statut et synchronisation ;
- un administrateur peut utiliser ces routes ;
- les champs techniques ne peuvent pas être modifiés par une requête REST authentifiée ordinaire ;
- les mises à jour internes contrôlées peuvent modifier ces champs.

#### Synchronisation

- première synchronisation : création et stockage de l'ID ;
- deuxième synchronisation : même ID et un seul `PUT` ;
- campagne non modifiable : conflit et aucun écrasement ;
- erreur réseau avant réponse de création : état ambigu et instruction de réconciliation ;
- erreur certaine sur création, par exemple HTTP `400` : état `error` et retry autorisé ;
- erreur sur update : ID conservé, verrou libéré ;
- rendu trop grand ou URL invalide : aucun appel Brevo ;
- contenu modifié après synchronisation : `stale` ;
- contenu inchangé : `synced`.

#### Rendu

- chaque bloc email est rendu ;
- H2, H3, paragraphe, gras, italique, lien et listes Lexical sont rendus ;
- les URL dangereuses sont rejetées ou rendues sans lien ;
- les textes sont échappés ;
- les placeholders Brevo sont conservés ;
- `localhost`, HTTP et les hôtes privés sont refusés en production si la politique d'URL publique est renforcée.

### 6.4 Isolation des tests

- Continuer à utiliser D1 local, jamais le binding distant.
- Créer des fixtures uniques et les supprimer en `finally`/`afterEach`.
- Restaurer toutes les variables d'environnement modifiées.
- Réinitialiser les mocks après chaque test.
- Éviter que les tests dépendent de l'ordre d'exécution ou des données déjà présentes dans `.wrangler/state`.

---

## 7. Lot 5 — Interface d'administration

### 7.1 Informations à afficher

Étendre `SeasonalIssueActions.tsx` pour présenter :

- état éditorial Payload ;
- état Brevo traduit en français ;
- identifiant de campagne ;
- dernier statut distant ;
- date de dernière synchronisation ;
- dernier message d'erreur ;
- message explicite si l'état calculé est `stale`.

Traductions suggérées :

| État | Texte affiché |
|---|---|
| `never` | Jamais synchronisée |
| `syncing` | Synchronisation en cours |
| `synced` | À jour dans Brevo |
| `stale` | Des changements n'ont pas encore été envoyés à Brevo |
| `error` | Synchronisation à vérifier |

### 7.2 Données de `sync-status`

Faire retourner une structure utile et stable :

```ts
{
  state,
  campaignID,
  campaignStatus,
  syncedAt,
  lastError,
  canUpdateRemote
}
```

Ne pas renvoyer `brevoContentHash`, le jeton de verrou ou d'autres champs techniques inutiles au navigateur.

### 7.3 Actions

- Désactiver la synchronisation lorsque le formulaire est modifié ou qu'une requête est active.
- Désactiver la mise à jour si le dernier statut distant connu n'est pas `draft`.
- Après synchronisation, mettre à jour immédiatement l'état local affiché ; ne pas dépendre uniquement de `router.refresh()`.
- Afficher le numéro de campagne après création.
- Fournir un lien générique vers la liste des campagnes Brevo, sans supposer une URL interne par ID non documentée.
- Conserver la confirmation avant la première création.
- Ne jamais ajouter de bouton « envoyer ».

### 7.4 Accessibilité et présentation

- Utiliser une zone avec `aria-live="polite"` pour l'état asynchrone.
- Ne pas transmettre l'information uniquement par couleur.
- Employer les composants Payload plutôt que des styles inline lorsque des équivalents existent.
- Vérifier l'affichage sur une largeur d'administration réduite.

### 7.5 Tests

- libellé correct pour chaque état ;
- bouton désactivé si formulaire modifié ;
- confirmation avant création ;
- campagne immuable : bouton désactivé et explication visible ;
- succès : ID et date affichés sans rechargement manuel ;
- erreur : message sûr et action de reprise cohérente.

---

## 8. Lot 6 — SEO et partage

### 8.1 Métadonnées permanentes

Compléter `src/app/(frontend)/rubrique/[slug]/page.tsx` avec :

- titre ;
- description ;
- URL canonique `/rubrique/[slug]` ;
- Open Graph `title`, `description`, `url`, `type: article` et image principale ;
- métadonnées Twitter cohérentes si le site les utilise déjà.

Toutes les URL doivent être absolues et utiliser le même helper de base publique, éventuellement généralisé depuis `email-url.ts` vers un helper partagé.

### 8.2 Page `/rubrique`

La page de dernière édition doit avoir une canonique claire :

- soit `/rubrique` reste une page éditoriale distincte et se canonise elle-même ;
- soit elle est considérée comme un alias de la dernière édition et sa canonique pointe vers `/rubrique/[slug]`.

Recommandation : conserver `/rubrique` comme page d'index avec archives et canonique propre. Le lien « édition permanente » reste visible.

### 8.3 Image Open Graph

- Utiliser l'image principale si son URL peut être convertie en URL absolue publique.
- Fournir largeur, hauteur et alt si disponibles.
- Ne pas faire échouer toute la page si l'image manque ou si une ancienne donnée ne peut être résolue ; omettre l'image OG dans ce cas et journaliser le diagnostic.

### 8.4 Éviter les doubles requêtes

`generateMetadata()` et la page chargent actuellement le même document. Utiliser `cache()` de React ou un helper mémoïsé par requête afin de partager le résultat sans créer de cache public persistant pour les brouillons.

### 8.5 Tests

- la page permanente rend title, description et canonique ;
- l'image OG est absolue ;
- un slug inconnu retourne `404` ;
- un brouillon n'est jamais présent dans les métadonnées publiques ;
- `/rubrique` et la page permanente ont les canoniques décidées.

---

## 9. Lot 7 — Cache des routes authentifiées

### 9.1 Routes concernées

- `GET /api/seasonal-issues/[id]/email-preview` ;
- `GET /api/seasonal-issues/[id]/sync-status` ;
- `/admin-preview/rubrique/[id]`.

### 9.2 Modifications

Ajouter explicitement :

```http
Cache-Control: private, no-store, max-age=0
X-Robots-Tag: noindex, nofollow
```

La page Next doit rester `dynamic = 'force-dynamic'`. Les réponses d'erreur authentifiées doivent recevoir la même politique de cache.

Pour la prévisualisation web, configurer les headers au niveau de la route ou convertir la prévisualisation en route handler si nécessaire. Vérifier le comportement produit par OpenNext/Cloudflare et pas uniquement le serveur Next local.

### 9.3 Tests

- les réponses `200`, `401`, `404` et `422` de preview ne sont pas stockables ;
- les headers robots sont présents ;
- une modification enregistrée apparaît lors du prochain chargement sans ancienne réponse mise en cache.

---

## 10. Lot 8 — Protection du slug publié

### 10.1 Comportement attendu

- Avant la première publication, le slug reste librement modifiable.
- Après publication, une modification reste possible mais demande confirmation.
- Le message explique que l'ancienne URL cessera de fonctionner.
- Une modification via API doit être traitée explicitement : soit refusée sans indicateur d'override, soit journalisée et autorisée uniquement aux administrateurs.

### 10.2 Implémentation recommandée

Ajouter un hook `beforeChange` qui compare :

- `originalDoc.slug` ;
- `data.slug` ;
- l'existence d'une version publiée.

Le formulaire admin peut utiliser un champ/composant personnalisé pour demander confirmation et envoyer un indicateur contrôlé. Ne pas faire confiance à un booléen arbitraire provenant de l'API publique.

Option plus simple pour le MVP : interdire la modification du slug après publication et prévoir une action administrative dédiée. Cette option évite les liens cassés et est préférable si aucun besoin réel de correction n'existe.

### 10.3 Redirection facultative

Si les slugs publiés doivent réellement pouvoir changer, ajouter un historique de slugs et rediriger les anciennes URL en `301` ou `308`. Sans historique, l'avertissement doit indiquer clairement que les anciens liens seront cassés.

### 10.4 Tests

- slug modifiable en brouillon initial ;
- publication puis modification sans confirmation refusée ;
- modification confirmée selon le mécanisme retenu ;
- unicité toujours appliquée ;
- ancien slug redirigé si l'historique est implémenté.

---

## 11. Durcissement complémentaire des URL publiques

Cette amélioration n'était pas un finding principal, mais elle complète la promesse que les ressources email sont publiquement accessibles.

En production, `getPublicSiteURL()` devrait refuser :

- `localhost`, `.localhost` et `.local` ;
- les adresses loopback ;
- les plages privées IPv4 et IPv6 ;
- les URL contenant un nom d'utilisateur ou un mot de passe ;
- tout protocole autre que HTTPS.

Pour les liens éditoriaux absolus externes, conserver HTTP si le besoin éditorial l'exige, ou passer à HTTPS uniquement après décision explicite. La contrainte de site public et celle des liens externes ne doivent pas nécessairement être identiques.

---

## 12. Migrations et types

Les changements de schéma prévus sont :

- ajout recommandé de `brevoSyncLockToken` ;
- éventuellement aucun autre champ si les états existants sont conservés.

Étapes :

1. modifier `SeasonalIssues.ts` ;
2. exécuter `pnpm run generate:types` ;
3. générer une migration Payload clairement nommée ;
4. relire le SQL D1, particulièrement les tables de versions ;
5. vérifier que le champ est présent dans le document et dans `_seasonal_issues_v` ;
6. tester la montée ;
7. créer une rubrique et un verrou de test ;
8. tester la descente avec des données présentes et des documents verrouillés ;
9. régénérer l'import map seulement si un composant admin est ajouté ou déplacé.

Ne pas réécrire la migration déjà générée si elle a été appliquée dans un environnement partagé. Ajouter une nouvelle migration corrective.

---

## 13. Validation finale

### 13.1 Commandes locales

```bash
pnpm lint
pnpm test:int
pnpm test:e2e
pnpm build
pnpm preview
```

Le problème existant de bundling natif `sharp` doit être résolu séparément afin que `pnpm preview` puisse devenir un contrôle bloquant. Une réussite de `next build` seule ne valide pas le Worker OpenNext.

### 13.2 Parcours manuel sans envoi

1. Créer une rubrique complète en brouillon.
2. Vérifier les previews web et email.
3. Publier et vérifier `/rubrique` et `/rubrique/[slug]`.
4. Créer un brouillon Brevo sans destinataire.
5. Vérifier l'ID, le statut et la date dans Payload.
6. Modifier un texte et constater `stale`.
7. Mettre à jour le même brouillon et constater `synced`.
8. Modifier l'alt text d'une image et constater `stale`.
9. Programmer temporairement la campagne dans un environnement de test Brevo, puis vérifier que Payload refuse toute mise à jour.
10. Annuler toute programmation de test sans envoyer la campagne.
11. Simuler deux clics/requêtes concurrents et vérifier qu'une seule campagne existe.

### 13.3 Vérification email

- Gmail web et mobile ;
- Apple Mail ;
- Outlook bureau représentatif ;
- liens miroir et désinscription ;
- images R2 accessibles sans cookie ;
- taille HTML inférieure à 95 ko ;
- aucun lien local, privé ou HTTP en production ;
- aucun destinataire ajouté par Payload.

---

## 14. Définition de terminé

La correction est terminée lorsque toutes les affirmations suivantes sont vraies :

- [ ] Le verrou Brevo est acquis et libéré atomiquement avec un jeton propriétaire.
- [ ] Deux requêtes concurrentes ne créent jamais deux campagnes dans le test automatisé.
- [ ] Le hash représente le HTML final, le sujet, le préheader et l'expéditeur.
- [ ] Une modification d'alt text ou de template produit `stale`.
- [ ] Le dernier statut distant Brevo est stocké même lorsqu'il bloque une mise à jour.
- [ ] Une campagne non `draft` ne reçoit aucun `PUT`.
- [ ] Les erreurs D1 ne sont plus masquées en `404`.
- [ ] Les champs techniques restent protégés de l'API ordinaire.
- [ ] Les routes preview et statut sont authentifiées et non mises en cache.
- [ ] L'administration affiche l'ID, le statut, la date, l'état obsolète et la dernière erreur.
- [ ] Le slug publié est protégé par la politique choisie.
- [ ] Les pages publiques ont une canonique et des métadonnées Open Graph.
- [ ] Les tests unitaires, intégration et E2E couvrent la matrice de ce document.
- [ ] Lint, tests, build Next et preview OpenNext réussissent.
- [ ] Un test manuel crée puis met à jour un brouillon Brevo sans destinataire et sans envoi.
- [ ] Aucune clé, aucun header d'authentification et aucun HTML complet ne sont présents dans les logs ou fixtures.

---

## 15. Découpage suggéré des commits

1. `fix(seasonal): make Brevo synchronization lock atomic`
2. `fix(seasonal): hash rendered email output`
3. `fix(seasonal): persist remote Brevo campaign status`
4. `test(seasonal): cover access and Brevo synchronization`
5. `feat(seasonal): improve admin synchronization status`
6. `feat(seasonal): add canonical and social metadata`
7. `fix(seasonal): prevent caching authenticated previews`
8. `fix(seasonal): protect published slugs`
9. `test(seasonal): add admin and frontend Playwright coverage`

Conserver les corrections de la rubrique séparées des modifications concurrentes de la page d'adhésion et des autres changements non liés présents dans le worktree.
