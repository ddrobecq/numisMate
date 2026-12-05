# Phase 0 : socle (terminée)

But : fournir aux trois agents de la phase 1 un socle qui compile, un schéma figé et un contrat
IPC commun, pour qu'ils travaillent en parallèle sans se gêner.

## Livré

- Projet electron-vite (main / preload / renderer), TypeScript strict, alias `@shared` et `@renderer`.
- `src/shared/api.ts` : entités, `NumisApi`, `IPC_CHANNELS`, erreurs codées, `banknoteImageUrl()`.
- `src/shared/condition.ts` : échelle UNC → P et libellés français.
- `src/main/db/schema.ts` + `drizzle/0000_init.sql` : tables `country`, `currency`, `banknote`,
  `banknote_image` (voir `docs/data-model.md`).
- `src/main/db/client.ts` : `openDatabase()` (WAL, clés étrangères, migrations, seed).
- `src/main/db/seed*.ts` : 249 pays ISO 3166-1 et 160 monnaies ISO 4217, noms français via `Intl`.
- `src/main/ipc/register.ts` : enregistre tous les canaux ; chaque handler est un **stub qui lève
  `NOT_IMPLEMENTED`** ; classe `ApiError`.
- `src/main/images/protocol.ts` : schéma `numis-image` enregistré ; handler stub qui répond 501.
- `src/preload/index.ts` : `window.api` complet, typé `NumisApi`.
- Renderer : thème MUI (locale `frFR`), navigation par onglets, trois pages vides ;
  briques partagées par B et C : `useCountries` / `useCurrencies`, `ConfirmDialog`,
  `NotificationProvider` + `useNotify`.
- Outillage : ESLint, Vitest (projets `node` et `dom` jsdom + Testing Library), electron-builder (NSIS x64, migrations dans `extraResources`).
- Tests : contrat d'erreurs, URL d'images, migrations + seed + contraintes en base.

## Vérifié

`npm run typecheck`, `npm run lint`, `npm test` (7 tests), `electron-vite build`.

## Non vérifié

Lancement réel d'Electron (impossible dans WSL sans bibliothèques système) et `dist:win`.
