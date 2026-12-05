# Organisation des agents (Claude Squad)

## Phases

| Phase | Qui | Contenu | Statut |
|---|---|---|---|
| 0 | un seul agent | Scaffold, schéma, migration initiale, seed, contrat IPC, squelette UI | ✅ fait (`phase0.md`) |
| 1 | 3 agents en parallèle | A backend · B UI pays & monnaies · C UI billets | à lancer |
| 2 | un seul agent | Intégration, tests manuels sous Windows, packaging NSIS | après fusion de la phase 1 |

## Lancer la phase 1

Depuis WSL, dans `~/src/numisMate` sur `main` à jour :

```bash
cs            # ouvre Claude Squad
# n → nouvelle session ; donner un nom, puis coller le prompt de démarrage
```

| Session | Nom de branche suggéré | Prompt de démarrage |
|---|---|---|
| A | `feat/backend` | `Lis CLAUDE.md puis docs/agents/agent-a-backend.md et réalise ce brief.` |
| B | `feat/ui-reference` | `Lis CLAUDE.md puis docs/agents/agent-b-ui-reference.md et réalise ce brief.` |
| C | `feat/ui-banknotes` | `Lis CLAUDE.md puis docs/agents/agent-c-ui-banknotes.md et réalise ce brief.` |

## Périmètres (pour éviter les conflits de fusion)

| Chemin | A | B | C |
|---|---|---|---|
| `src/main/**` | ✏️ | | |
| `src/preload/**` | (lecture) | | |
| `src/shared/**` | gelé | gelé | gelé |
| `src/renderer/src/App.tsx`, `theme.ts`, `main.tsx` | | ✏️ | |
| `src/renderer/src/components/**` | | ✏️ | lecture, ajout de fichiers nouveaux autorisé |
| `src/renderer/src/pages/CountriesPage.tsx`, `CurrenciesPage.tsx` | | ✏️ | |
| `src/renderer/src/features/reference/**` | | ✏️ | lecture (hooks `useCountries`, `useCurrencies`) |
| `src/renderer/src/pages/BanknotesPage.tsx` | | | ✏️ |
| `src/renderer/src/features/banknotes/**` | | | ✏️ |

Si un agent pense devoir sortir de son périmètre ou changer `src/shared/`, il s'arrête et le
signale dans sa session au lieu de modifier.

## Ordre de fusion recommandé

1. **A** (backend) : sans lui l'appli n'affiche aucune donnée réelle.
2. **B** : fournit `useCountries` / `useCurrencies` et les composants partagés.
3. **C** : se rebase sur `main` après B si besoin.

Avant chaque fusion : `npm run typecheck && npm run lint && npm test` sur la branche.

## Dépendances

Aucun agent n'ajoute de dépendance npm. `@testing-library/react` et `jsdom` sont disponibles
pour les tests de composants (`*.test.tsx`).
