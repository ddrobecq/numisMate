# Agent A : backend (main process)

Branche suggérée : `feat/backend`. Lis d'abord `CLAUDE.md`, `docs/data-model.md`, `src/shared/api.ts`.

## Objectif

Implémenter tout ce que le renderer appelle via `window.api` et le protocole `numis-image://`,
pour remplacer les stubs `NOT_IMPLEMENTED` et la réponse 501 posés en phase 0.

## Périmètre

✏️ Fichiers modifiables : `src/main/**` uniquement.
🚫 Interdit : `src/shared/**` (contrat gelé), `src/preload/**`, `src/renderer/**`, `drizzle/**`
(pas de nouvelle migration : le schéma est figé ; si tu en as besoin, arrête-toi et signale-le).

## Travail attendu

1. **Services** dans `src/main/services/` : `countries.ts`, `currencies.ts`, `banknotes.ts`.
   Chaque service prend `db: AppDatabase` en paramètre (pas d'état global), pour être testable
   avec une base `:memory:`.
   - Pays / monnaies : `list` triée par nom (`localeCompare` français, insensible aux accents),
     `create`, `update`, `delete`.
     - `name` : trim, non vide, sinon `VALIDATION`.
     - `isoCode` : trim + majuscules ; vide → `null` ; sinon `^[A-Z]{2}$` (pays) ou
       `^[A-Z]{3}$` (monnaie), sinon `VALIDATION`.
     - Doublon de nom ou de code → `VALIDATION` avec un message clair (« Un pays nommé … existe déjà »).
     - `update` / `delete` d'un id inconnu → `NOT_FOUND`.
     - `delete` d'une ligne utilisée par au moins un billet → `IN_USE` (« Ce pays est utilisé par N billet(s) »).
   - Billets :
     - `list(filter)` : jointure pays + monnaie → `BanknoteSummary[]`, **sans lire les BLOB**
       (`hasFrontImage` / `hasBackImage` via `EXISTS` ou jointure gauche sur `banknote_image`,
       sans sélectionner les colonnes `image` / `thumbnail`). Tri : pays, monnaie, valeur faciale, année.
       Filtres : `countryId`, `currencyId`, `yearFrom`, `yearTo` (bornes incluses), `condition`, `text`
       (LIKE insensible à la casse sur les trois descriptions et les notes, `%` et `_` échappés).
     - `get(id)` → `Banknote | null`.
     - `create(input, images)` / `update(id, input, images)` dans **une transaction** ; `updated_at`
       mis à jour à chaque update (images comprises). Renvoie le `Banknote` à jour.
     - Validation de `BanknoteInput` : pays et monnaie existants, `faceValue` > 0 et fini,
       `issueYear` entier entre 1600 et l'année courante + 1, dimensions > 0 et ≤ 500,
       `condition` via `isCondition`, chaînes trim → `null` si vides. Échec → `VALIDATION`
       avec un message qui nomme le champ.
     - `delete(id)` : les images partent en cascade ; id inconnu → `NOT_FOUND`.
2. **Images** dans `src/main/images/` :
   - `process.ts` : interface `ImageProcessor { process(bytes: Uint8Array): { mimeType: string; image: Buffer; thumbnail: Buffer } }`
     et une implémentation `nativeImageProcessor` basée sur `nativeImage` d'Electron
     (règles de taille et qualité dans `docs/data-model.md`). Image vide ou illisible → `INVALID_IMAGE`.
   - Les services billets reçoivent l'`ImageProcessor` par injection (tests : faux processeur,
     car `nativeImage` n'existe pas sous Vitest/Node).
   - `protocol.ts` : implémenter `registerImageProtocol`. Extraire une fonction pure
     `resolveImageRequest(db, url): { mimeType, bytes } | null` testable. URL invalide → 400,
     image absente → 404, sinon 200 avec `Content-Type` et `Cache-Control: no-cache`.
3. **IPC** : dans `src/main/ipc/register.ts`, remplacer les stubs de `buildHandlers` par les appels
   aux services. **Valider les arguments reçus** (ids entiers positifs, objets attendus, `Uint8Array`
   pour les images) : le renderer n'est pas une source de confiance. Garder le mécanisme
   `ApiError` / `toIpcError` existant.
4. **Tests** Vitest à côté de chaque fichier : validations, doublons, `IN_USE`, `NOT_FOUND`,
   filtres de liste (chaque critère, combinaisons, échappement LIKE), images (ajout, remplacement,
   suppression via `null`, conservation si clé absente), `resolveImageRequest`, cascade.

## Critères de fin

- `npm run typecheck && npm run lint && npm test` passent.
- Plus aucun `NOT_IMPLEMENTED` dans `src/main`.
- Aucun fichier modifié hors `src/main/**`.
- Commits Conventional Commits, petits et thématiques (`feat(main): …`, `test(main): …`).
- Ne pas pousser ni fusionner : l'utilisateur relit la branche.
