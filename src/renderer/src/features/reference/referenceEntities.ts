import type { CrudApi } from '@shared/api'
import type { ReferenceInput, ReferenceItem } from './referenceLogic'

/** Everything that differs between the countries and currencies screens. */
export interface ReferenceEntityConfig {
  /** Page title. */
  title: string
  /** Exact length of the ISO code. */
  isoLength: number
  isoLabel: string
  isoHelper: string
  searchPlaceholder: string
  emptyLabel: string
  addTitle: string
  editTitle: string
  deleteTitle: string
  deleteMessage: (name: string) => string
  createdMessage: string
  updatedMessage: string
  deletedMessage: string
  /** Read lazily so that tests can install window.api after import. */
  api: () => CrudApi<ReferenceItem, ReferenceInput>
}

export const COUNTRY_CONFIG: ReferenceEntityConfig = {
  title: 'Pays',
  isoLength: 2,
  isoLabel: 'Code ISO',
  isoHelper: 'Facultatif : 2 lettres (ISO 3166-1), vide pour un pays disparu.',
  searchPlaceholder: 'Rechercher un pays ou un code',
  emptyLabel: 'Aucun pays',
  addTitle: 'Ajouter un pays',
  editTitle: 'Modifier le pays',
  deleteTitle: 'Supprimer ce pays ?',
  deleteMessage: (name) => `Le pays « ${name} » sera définitivement supprimé.`,
  createdMessage: 'Pays ajouté.',
  updatedMessage: 'Pays modifié.',
  deletedMessage: 'Pays supprimé.',
  api: () => window.api.countries
}

export const CURRENCY_CONFIG: ReferenceEntityConfig = {
  title: 'Monnaies',
  isoLength: 3,
  isoLabel: 'Code ISO',
  isoHelper: 'Facultatif : 3 lettres (ISO 4217), vide pour une monnaie historique.',
  searchPlaceholder: 'Rechercher une monnaie ou un code',
  emptyLabel: 'Aucune monnaie',
  addTitle: 'Ajouter une monnaie',
  editTitle: 'Modifier la monnaie',
  deleteTitle: 'Supprimer cette monnaie ?',
  deleteMessage: (name) => `La monnaie « ${name} » sera définitivement supprimée.`,
  createdMessage: 'Monnaie ajoutée.',
  updatedMessage: 'Monnaie modifiée.',
  deletedMessage: 'Monnaie supprimée.',
  api: () => window.api.currencies
}
