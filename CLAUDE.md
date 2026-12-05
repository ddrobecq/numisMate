# numisMate

Application de bureau Windows pour gérer une collection de billets de banque étrangers.
Mono-utilisateur, hors ligne, gratuite.

## Stack

| Couche | Choix |
|---|---|
| Runtime | Electron 45, TypeScript 6 (strict) |
| Build / dev | electron-vite 6 (Vite 8) |
| UI | React 19 + MUI 9 (`@mui/material`, `@mui/icons-material`), interface **en français uniquement** |
| Base | SQLite via `better-sqlite3` 13 + Drizzle ORM 0.45 (migrations `drizzle-kit`) |
| Tests | Vitest 5 : projet `node` (`*.test.ts`) et projet `dom` (`*.test.tsx`, jsdom + Testing Library) |
| Lint | ESLint 10 + typescript-eslint |
| Packaging | electron-builder 26, installeur NSIS Windows x64 |

`better-sqlite3` 13 embarque des binaires N-API précompilés (Linux, Windows, macOS) qui
fonctionnent à la fois sous Node (tests) et sous Electron : **aucune recompilation native**
(`npmRebuild: false`). Ne pas ajouter `electron-rebuild` ni de `postinstall`.
npm 11 ignorant `"gypfile": false`, `.npmrc` désactive les scripts d'installation
(`ignore-scripts=true`) : `npm run setup` télécharge Electron ; `dev` et `dist:win` le lancent
automatiquement (sans effet si Electron est déjà présent).

## Architecture

```
src/
  shared/      Contrat commun main ⇄ renderer (types, canaux IPC, erreurs, URL d'images)
    api.ts         ← SOURCE DE VÉRITÉ du contrat IPC
    condition.ts   ← échelle d'état de conservation
  main/        Processus principal (Node)
    index.ts       cycle de vie, fenêtre, ouverture BDD
    db/            schema.ts (Drizzle), client.ts (ouverture + migrations + seed), seed*.ts
    ipc/           register.ts (enregistrement et validation des appels IPC)
    services/      logique métier par entité (countries, currencies, banknotes)
    images/        protocole numis-image://, traitement des images (nativeImage)
  preload/     Expose `window.api` (type `NumisApi`) via contextBridge
  renderer/    React + MUI
    src/App.tsx    navigation par onglets (Billets / Pays / Monnaies)
    src/pages/     une page par onglet
    src/features/  composants et hooks par domaine (reference/, banknotes/)
    src/components/ composants génériques partagés (ConfirmDialog, NotificationProvider/useNotify)
drizzle/       Migrations SQL générées (copiées dans l'installeur via extraResources)
docs/          Modèle de données et briefs des agents
```

Règles :
- Le renderer n'accède **jamais** à Node ni à la base : uniquement `window.api.*` et les URL
  `numis-image://` construites avec `banknoteImageUrl()`.
- Sécurité de la fenêtre : `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`.
  Ne pas les assouplir.
- Les erreurs traversent l'IPC sous la forme `"[CODE] message"` : côté main, lever
  `ApiError(code, message)` (`src/main/ipc/register.ts`) ; côté renderer, `parseApiError()`.
  Messages d'erreur destinés à l'utilisateur **en français**.
- Les images ne transitent jamais dans les listes : `BanknoteSummary` ne contient pas d'octets.
  Les octets entrent par `create/update(…, images)` et sortent par le protocole `numis-image://`.
- Base : fichier `numismate.db` dans `app.getPath('userData')`, `foreign_keys = ON`, WAL.

## Commandes

```bash
npm ci               # installation (scripts npm désactivés par .npmrc)
npm run dev          # lance l'appli (Electron) avec rechargement à chaud
npm run typecheck    # tsc sur les projets node et web
npm run lint
npm test             # vitest run
npm run db:generate  # génère une migration après modification de src/main/db/schema.ts
npm run build        # typecheck + build electron-vite (out/)
npm run dist:win     # installeur NSIS dans dist/ — à lancer depuis Windows
```

Avant de considérer une tâche terminée : `npm run typecheck && npm run lint && npm test` doivent passer.

## Environnement

- Développement dans WSL (`~/src/numisMate`), Node 22 via nvm
  (`export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"` si `node` est introuvable).
- Electron ne démarre pas dans WSL tant que les bibliothèques système (libnss3, libnspr4…)
  ne sont pas installées : `npm run dev` se lance donc depuis Windows, sinon on s'appuie sur
  typecheck/lint/tests.
- Le build Windows (`npm run dist:win`) se fait depuis un clone côté Windows
  (`C:\Users\didie\Sources\numisMate`) avec `npm ci` exécuté sous Windows.
  Ne jamais partager un même `node_modules` entre WSL et Windows.

## Conventions

- Code, identifiants, commits en anglais ; textes d'interface et messages d'erreur en français.
- Commits au format Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`).
- Composants React : fonctions, un composant exporté par défaut par fichier `.tsx`, hooks
  préfixés `use`. Styles via `sx` et le thème MUI (`src/renderer/src/theme.ts`), pas de CSS global.
- Accès BDD uniquement via Drizzle (pas de SQL brut sauf besoin justifié en commentaire).
- Toute modification du schéma passe par `schema.ts` + `npm run db:generate` ; ne jamais
  éditer une migration déjà commitée.
- Tests unitaires à côté du code (`foo.ts` → `foo.test.ts`). Pour la base, utiliser
  `openDatabase({ filename: ':memory:', migrationsFolder: resolve('drizzle') })`.
- Tests de composants React : `Foo.tsx` → `Foo.test.tsx` (jsdom, `@testing-library/react`),
  en simulant `window.api` avec `vi.fn()`. Exemple : `components/ConfirmDialog.test.tsx`.
- Pas de `console.log` (lint en erreur) ; `console.warn` / `console.error` autorisés.
- Aucune nouvelle dépendance npm sans accord explicite de l'utilisateur.
- `npm audit` signale des vulnérabilités uniquement dans l'outillage de dev (electron-builder :
  `tar`, `minimatch`, `glob` ; drizzle-kit : vieux `esbuild`) ; `npm audit --omit=dev` doit rester à 0.
  Ne jamais lancer `npm audit fix --force` (il rétrograde electron-builder et drizzle-kit).
  Revérifier à chaque mise à jour de ces deux outils.

## Travail multi-agents (Claude Squad)

Les briefs sont dans `docs/agents/`. Chaque agent travaille dans son worktree et **ne modifie que
les fichiers de son périmètre**. `src/shared/api.ts` et `src/shared/condition.ts` sont gelés : si
un changement de contrat paraît nécessaire, s'arrêter et le signaler plutôt que de le faire.
Voir `docs/agents/README.md`.
