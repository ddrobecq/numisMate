# Agent C : UI billets (liste, galerie, filtres, fiche, formulaire)

Branche suggérée : `feat/ui-banknotes`. Lis d'abord `CLAUDE.md`, `docs/data-model.md`,
`src/shared/api.ts`, `src/shared/condition.ts`, puis le code existant de `src/renderer/src`.

## Objectif

L'écran principal de l'application : parcourir, rechercher, consulter, créer, modifier et
supprimer des billets avec leurs photos recto et verso.

## Périmètre

✏️ Fichiers modifiables :
- `src/renderer/src/pages/BanknotesPage.tsx`
- `src/renderer/src/features/banknotes/**`

📖 Lecture seule (fournis par le socle, maintenus par l'agent B) :
`features/reference/useReferenceData.ts` (`useCountries`, `useCurrencies`),
`components/ConfirmDialog.tsx`, `components/notification-context.ts` (`useNotify`).
Si un composant générique te manque, crée-le dans `features/banknotes/`.

🚫 Interdit : `src/main/**`, `src/preload/**`, `src/shared/**`, `App.tsx`, `theme.ts`,
`main.tsx`, les pages Pays et Monnaies, `features/reference/**`.

## Contexte

Tant que la branche de l'agent A n'est pas fusionnée, `window.api` rejette avec `NOT_IMPLEMENTED`
et `numis-image://` répond 501 : l'UI doit afficher l'erreur proprement et prévoir un visuel de
remplacement pour une image absente ou en erreur.

## Travail attendu

1. **Barre d'outils** : filtres pays et monnaie (`Autocomplete` alimentés par `useCountries` /
   `useCurrencies`), année de… à…, état (`CONDITION_LABELS`), recherche texte (temporisation
   d'environ 300 ms), bouton « Réinitialiser » ; bascule **Liste / Galerie** (`ToggleButtonGroup`),
   le choix étant gardé dans `localStorage` ; bouton « Ajouter un billet ». Nombre de résultats affiché.
   Les filtres sont traduits en `BanknoteFilter` et envoyés à `window.api.banknotes.list(filter)`.
2. **Vue liste** : tableau MUI avec une petite vignette recto, le pays, la valeur faciale et la monnaie
   (formatée `Intl.NumberFormat('fr-FR')`, ex. « 10 000 Francs CFA (XOF) »), l'année et l'état.
   Clic sur une ligne → fiche.
3. **Vue galerie** : grille responsive de cartes ; image =
   `banknoteImageUrl(id, 'front', 'thumb', updatedAt)` avec `loading="lazy"` ; visuel de
   remplacement si `hasFrontImage` est faux ou si l'image échoue ; légende avec le pays, la valeur
   et l'année. Clic → fiche.
4. **Fiche billet** (dialogue large ou panneau) : recto et verso en grand (variante `full`), clic
   pour agrandir ; tous les champs (descriptions recto, verso, filigrane, dimensions
   « L × l mm », état, notes) ; boutons Modifier et Supprimer (`ConfirmDialog`).
5. **Formulaire création / modification** :
   - pays et monnaie obligatoires (`Autocomplete`), valeur faciale obligatoire (> 0, décimales
     acceptées avec virgule ou point), année, largeur et longueur en mm, état (liste + « Non renseigné »),
     descriptions recto, verso et filigrane (multilignes), notes ;
   - photo recto et photo verso : zone glisser-déposer + bouton « Choisir… » (`<input type="file"
     accept="image/jpeg,image/png">`), aperçu via `URL.createObjectURL` (révoqué au démontage),
     bouton « Retirer ». Construire `BanknoteImagesInput` : clé absente = inchangé, `null` = supprimer,
     `new Uint8Array(await file.arrayBuffer())` = remplacer ;
   - erreurs `VALIDATION` / `INVALID_IMAGE` du main affichées près du formulaire ; succès →
     notification, fermeture, rechargement de la liste.
6. **Logique pure testable** dans des `.ts` avec tests Vitest : état du formulaire ↔ `BanknoteInput`
   (parsing des nombres français, chaînes vides → `null`), validation, état des filtres →
   `BanknoteFilter`, formatage de la valeur faciale.
   Plus quelques tests de composants (`*.test.tsx`, Testing Library) sur les parcours clés, avec
   `window.api` simulé par `vi.fn()`.

## Critères de fin

- `npm run typecheck && npm run lint && npm test` passent.
- Aucun fichier modifié hors du périmètre.
- Tous les textes visibles en français.
- Commits Conventional Commits (`feat(ui): …`). Ne pas pousser ni fusionner.
