# Plan — Gestion des adhérents dans Payload

## 1. Objectif

Ajouter à l’administration Payload un espace privé permettant de :

- créer et mettre à jour les fiches des adhérents ;
- enregistrer une adhésion par saison ;
- suivre le règlement d’une cotisation ;
- retrouver rapidement une personne ou une adhésion ;
- conserver l’historique des renouvellements ;
- protéger les données personnelles de toute lecture publique.

La première version est un outil interne à `/admin`. Elle ne comprend ni formulaire public
d’adhésion, ni paiement en ligne, ni synchronisation automatique avec un service tiers.

> **État au 14/11/2026.** Les collections `members` et `memberships` sont en place, avec les
> champs de la fiche papier (date de naissance facultative, code postal et ville séparés). Le
> formulaire public de `/adhesion` crée une adhésion en attente de règlement
> (`src/lib/membership-request.ts`). Restent hors de cette étape : paiement en ligne rapproché
> automatiquement (Stripe), emails de confirmation, numéro d’adhérent.

## 2. Choix de modélisation

Créer deux collections séparées plutôt qu’une seule grande liste :

1. `members` — identité et coordonnées de la personne ;
2. `memberships` — adhésion de cette personne pour une saison donnée.

Cette séparation évite d’écraser les informations d’une ancienne adhésion au moment du
renouvellement. Un adhérent peut ainsi avoir plusieurs adhésions, mais une seule pour une même
saison.

Les noms techniques restent en anglais pour suivre les conventions actuelles du projet. Tous les
libellés affichés dans Payload seront en français.

## 3. Collection « Adhérents »

Fichier cible : `src/collections/Members.ts`.

### Champs

| Champ technique | Libellé | Type | Obligatoire | Remarques |
| --- | --- | --- | --- | --- |
| `displayName` | Nom complet | `text` | oui | Calculé automatiquement, non modifiable, utilisé comme titre dans Payload |
| `lastName` | Nom | `text` | oui | Normaliser les espaces, conserver la casse saisie |
| `firstName` | Prénom | `text` | oui | Normaliser les espaces |
| `email` | Email | `email` | non | Non unique : deux personnes peuvent partager une adresse familiale |
| `phone` | Téléphone | `text` | non | Pas de normalisation stricte dans la V1 |
| `address` | Adresse | `textarea` | non | Un champ libre suffit pour la V1 |
| `privacyNoticeDeliveredAt` | Information sur les données remise le | `date` | non | Trace la remise de la notice d’information |
| `newsletterConsent` | Accepte les actualités par email | `checkbox` | non | Distinct de la gestion administrative de l’adhésion |
| `notes` | Notes internes | `textarea` | non | Ne pas y stocker de données sensibles inutiles |

Ne pas collecter la date de naissance, la profession, une pièce d’identité ou des informations de
santé tant qu’un besoin concret de l’association ne le justifie pas.

### Comportement d’administration

- groupe de navigation : `Association` ;
- libellés : `Adhérent` / `Adhérents` ;
- titre : `displayName` ;
- colonnes par défaut : nom complet, email, téléphone, date de mise à jour ;
- recherche : nom complet, nom, prénom, email et téléphone ;
- tri par défaut : nom puis prénom ;
- `displayName` produit dans un hook `beforeValidate` sous la forme `Prénom NOM` ;
- index sur les champs utilisés fréquemment pour la recherche.

### Liens avec les adhésions

Ajouter si cela fonctionne proprement avec Payload 3.82.1 un champ `join` en lecture seule qui
affiche les adhésions liées à la fiche. Ce confort d’interface ne doit pas bloquer la V1 : la relation
obligatoire reste portée par `memberships.member`.

## 4. Collection « Adhésions »

Fichier cible : `src/collections/Memberships.ts`.

### Champs

| Champ technique | Libellé | Type | Obligatoire | Remarques |
| --- | --- | --- | --- | --- |
| `displayName` | Libellé | `text` | oui | Calculé, par exemple `Camille Dupont — 2027` |
| `member` | Adhérent | `relationship` vers `members` | oui | Relation vers une fiche existante, avec création possible depuis le tiroir Payload |
| `season` | Saison | `text` | oui | Année civile au format `AAAA`, par exemple `2027` (adhésion valable du 1er janvier au 31 décembre) |
| `joinedAt` | Date d’adhésion | `date` | oui | Sélecteur de jour sans heure |
| `expiresAt` | Fin d’adhésion | `date` | non | Doit être postérieure ou égale à la date d’adhésion |
| `status` | Statut | `select` | oui | `active`, `expired`, `cancelled` ; valeur initiale `active` |
| `amount` | Montant de la cotisation (€) | `number` | oui | Minimum `0`, deux décimales au maximum |
| `paymentStatus` | Paiement | `select` | oui | `pending`, `paid`, `exempt`, `refunded` |
| `paymentMethod` | Moyen de paiement | `select` | non | `cash`, `cheque`, `transfer`, `card`, `other` |
| `paidAt` | Date de règlement | `date` | non | Requise lorsque le statut est `paid` |
| `paymentReference` | Référence du règlement | `text` | non | Référence interne seulement, jamais de coordonnées bancaires |
| `notes` | Notes internes | `textarea` | non | Commentaire administratif facultatif |

### Validations

- vérifier que la saison respecte `^\\d{4}$` ;
- empêcher une date de fin antérieure à la date d’adhésion ;
- demander une date de règlement lorsque `paymentStatus` vaut `paid` ;
- remettre `paymentMethod`, `paidAt` et `paymentReference` à vide si le statut repasse à
  `pending`, sauf décision contraire explicitement testée ;
- calculer `displayName` côté serveur à partir de l’adhérent et de la saison ;
- créer un index composé unique sur `member` et `season` pour empêcher deux adhésions de la même
  personne pendant la même saison.

La contrainte d’unicité doit être portée par la base via `indexes`, et complétée par un message de
validation compréhensible dans l’administration si l’erreur brute de D1 n’est pas suffisamment
claire.

### Comportement d’administration

- groupe de navigation : `Association` ;
- libellés : `Adhésion` / `Adhésions` ;
- titre : `displayName` ;
- colonnes par défaut : adhérent, saison, statut, paiement, montant et date d’adhésion ;
- recherche : libellé calculé et saison ;
- filtres natifs Payload sur saison, statut, paiement et moyen de paiement ;
- tri par défaut : saison décroissante, puis date d’adhésion décroissante.

## 5. Sécurité et données personnelles

Les deux collections doivent être entièrement privées :

```ts
const authenticated = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)

access: {
  create: authenticated,
  read: authenticated,
  update: authenticated,
  delete: authenticated,
}
```

Points à respecter :

- ne jamais utiliser `read: () => true` sur ces collections ;
- ne créer aucune page frontend qui expose leur contenu ;
- vérifier que les routes REST et GraphQL refusent un visiteur anonyme ;
- considérer tous les utilisateurs Payload actuels comme gestionnaires dans la V1 ;
- prévoir des rôles séparés plus tard si certains comptes ne doivent gérer que le contenu public ;
- documenter une procédure de suppression définitive sur demande ;
- ne pas journaliser les fiches complètes ou les coordonnées lors des hooks et migrations.

La case d’actualités par email ne doit pas être présentée comme une autorisation générale de gérer
l’adhésion. Elle ne concerne que les communications facultatives.

## 6. Intégration au projet

### Fichiers à créer

- `src/collections/Members.ts` ;
- `src/collections/Memberships.ts` ;
- `tests/int/members.int.spec.ts` ;
- `tests/int/memberships.int.spec.ts` ;
- une migration Payload/D1 horodatée et son instantané JSON associé.

### Fichiers générés ou modifiés

- `src/payload.config.ts` : importer et enregistrer les deux collections ;
- `src/payload-types.ts` : régénérer les types ;
- `src/migrations/index.ts` : enregistrer la migration ;
- `src/app/(payload)/admin/importMap.js` uniquement si la génération Payload le modifie.

Ne pas modifier les pages publiques du site pour cette V1.

## 7. Migration D1

Ordre prévu depuis `payload-site/` :

1. ajouter les deux configurations de collection ;
2. lancer `pnpm generate:types` ;
3. créer la migration avec `pnpm payload migrate:create` ;
4. inspecter manuellement le SQL généré, notamment les clés étrangères et l’index unique
   `member + season` ;
5. vérifier la fonction `down` et l’instantané de schéma ;
6. appliquer la migration sur la base locale ;
7. ne déployer la migration distante qu’après validation fonctionnelle et sauvegarde adaptée.

La migration ne doit toucher aucune donnée existante : les deux tables commencent vides.

## 8. Tests

### Tests d’intégration

Vérifier au minimum :

- un utilisateur authentifié peut créer, lire, modifier et supprimer un adhérent ;
- un visiteur anonyme ne peut ni lister ni lire les adhérents via l’API ;
- le nom complet est généré et mis à jour après modification du nom ou du prénom ;
- les champs obligatoires et les formats email sont validés ;
- une adhésion valide peut être créée pour un adhérent ;
- deux adhésions `member + season` identiques sont refusées ;
- le même adhérent peut renouveler lors d’une autre saison ;
- plusieurs adhérents peuvent avoir une adhésion pendant la même saison ;
- une saison mal formée est refusée ;
- une fin antérieure au début est refusée ;
- le statut `paid` sans date de règlement est refusé ;
- les adhésions sont également inaccessibles sans authentification.

### Vérification manuelle de l’administration

- les deux entrées apparaissent sous `Association` ;
- la création d’une fiche est claire sur mobile et ordinateur ;
- le sélecteur d’adhérent affiche bien le nom complet ;
- les colonnes, tris, recherches et filtres sont utilisables ;
- les libellés, accents et messages d’erreur sont en français ;
- aucune donnée personnelle n’apparaît sur une page publique ou dans une réponse API anonyme.

### Commandes de validation

```bash
pnpm generate:types
pnpm lint
pnpm test:int
pnpm build
```

## 9. Définition de terminé

La V1 est terminée lorsque :

- les deux collections sont disponibles dans l’administration de production ;
- les données sont privées pour les visiteurs anonymes ;
- une personne peut être créée une seule fois puis renouvelée chaque saison ;
- l’unicité adhérent/saison est garantie par la base ;
- le paiement peut être suivi sans stocker de données bancaires ;
- les types Payload et la migration D1 sont à jour ;
- les tests d’accès, de validation et de renouvellement passent ;
- `lint`, les tests d’intégration et le build réussissent.

## 10. Évolutions possibles hors V1

- import initial et export CSV ;
- formulaire public avec validation manuelle avant activation ;
- paiement en ligne et rapprochement automatique ;
- reçus ou attestations PDF ;
- relances pour les cotisations en attente ;
- synchronisation Brevo limitée aux personnes ayant accepté les actualités ;
- rôles Payload (`administrateur`, `gestionnaire des adhésions`, `éditeur de contenu`) ;
- tableau de bord avec effectifs et cotisations par saison.

