# Agent B : UI pays & monnaies + mise en page

Branche suggérée : `feat/ui-reference`. Lis d'abord `CLAUDE.md`, `docs/data-model.md`,
`src/shared/api.ts`, puis le code existant de `src/renderer/src`.

## Objectif

Écrans de gestion des tables de référence (pays, monnaies) et finitions de la mise en page générale.

## Périmètre

✏️ Fichiers modifiables :
- `src/renderer/src/App.tsx`, `theme.ts`, `main.tsx`
- `src/renderer/src/pages/CountriesPage.tsx`, `src/renderer/src/pages/CurrenciesPage.tsx`
- `src/renderer/src/features/reference/**`
- `src/renderer/src/components/**`

🚫 Interdit : `src/main/**`, `src/preload/**`, `src/shared/**`, `pages/BanknotesPage.tsx`,
`features/banknotes/**`.

⚠️ L'agent C utilise déjà `useCountries()`, `useCurrencies()` (`features/reference/useReferenceData.ts`),
`ConfirmDialog` et `useNotify()`. **Ne change pas leur signature** ; tu peux en ajouter d'autres.

## Contexte

Tant que la branche de l'agent A n'est pas fusionnée, `window.api` rejette avec `NOT_IMPLEMENTED` :
l'UI doit afficher l'erreur proprement (message en français) sans planter. Pour vérifier
visuellement, l'utilisateur lancera `npm run dev` sous Windows après les fusions.

## Travail attendu

1. **Mise en page** (`App.tsx`) : garder la navigation par onglets Billets / Pays / Monnaies
   (pas de routeur, pas de nouvelle dépendance), barre supérieure soignée, contenu centré avec
   largeur maximale confortable. Le thème peut être affiné.
2. **Écran Pays** et **écran Monnaies** : la même structure, à factoriser dans
   `features/reference/` (par exemple un composant générique `ReferenceTable` configuré par entité) :
   - tableau MUI (`Table`, pas de DataGrid) : nom, code ISO, actions modifier/supprimer ;
   - champ de recherche filtrant côté client sur le nom et le code, insensible aux accents et à la casse ;
   - tri par nom ou par code en cliquant sur l'en-tête ;
   - pagination côté client (`TablePagination`, 25 lignes par défaut) : il y a plus de 160 lignes au départ ;
   - bouton « Ajouter » → dialogue formulaire (nom obligatoire, code ISO facultatif à 2 lettres
     pour un pays, 3 pour une monnaie, saisi en majuscules), validation en direct ;
   - modifier : même dialogue prérempli ;
   - supprimer : `ConfirmDialog`, puis appel API ; une erreur `IN_USE` s'affiche via `useNotify`
     en `error` avec le message renvoyé par le main ;
   - erreurs `VALIDATION` du main affichées dans le dialogue ;
   - succès → notification + rechargement de la liste.
3. **Logique pure testable** extraite dans des `.ts` (normalisation pour la recherche, tri,
   validation du formulaire) avec tests Vitest.
   Plus quelques tests de composants (`*.test.tsx`, Testing Library) sur les parcours clés, avec
   `window.api` simulé par `vi.fn()`.

## Critères de fin

- `npm run typecheck && npm run lint && npm test` passent.
- Aucun fichier modifié hors du périmètre.
- Tous les textes visibles en français.
- Commits Conventional Commits (`feat(ui): …`). Ne pas pousser ni fusionner.
