import { useMemo, useState } from 'react'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import type { Banknote } from '@shared/api'
import { useNotify } from '../components/notification-context'
import { useCountries, useCurrencies } from '../features/reference/useReferenceData'
import BanknoteDetailDialog from '../features/banknotes/BanknoteDetailDialog'
import BanknoteFormDialog from '../features/banknotes/BanknoteFormDialog'
import BanknoteGallery from '../features/banknotes/BanknoteGallery'
import BanknotesToolbar from '../features/banknotes/BanknotesToolbar'
import BanknoteTable from '../features/banknotes/BanknoteTable'
import { EMPTY_FILTERS, isFilterEmpty, toBanknoteFilter, type FilterState } from '../features/banknotes/filters'
import { useBanknotes } from '../features/banknotes/useBanknotes'
import { useDebouncedValue } from '../features/banknotes/useDebouncedValue'
import { loadViewMode, saveViewMode, type ViewMode } from '../features/banknotes/viewMode'
import PrintLabelsDialog from '../features/banknotes/print/PrintLabelsDialog'
import SelectionBar from '../features/banknotes/SelectionBar'
import { toggleAll, toggleSelection, withoutId } from '../features/banknotes/selection'

export const SEARCH_DEBOUNCE_MS = 300

/** Form currently open: a new banknote, or one being edited (`formKey` remounts the dialog). */
type FormTarget = { banknote: Banknote | null; formKey: number }

export default function BanknotesPage() {
  const notify = useNotify()
  const countries = useCountries()
  const currencies = useCurrencies()

  const [viewMode, setViewMode] = useState<ViewMode>(() => loadViewMode())
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const debouncedText = useDebouncedValue(filters.text, SEARCH_DEBOUNCE_MS)
  // Clearing the search applies immediately; typing is debounced.
  const searchText = filters.text.trim() === '' ? '' : debouncedText
  const apiFilter = useMemo(() => toBanknoteFilter({ ...filters, text: searchText }), [filters, searchText])
  // Based on the filters actually sent, so the empty message does not change while typing is debounced.
  const noFilterApplied = isFilterEmpty({ ...filters, text: searchText })
  const { items, loading, error, reload } = useBanknotes(apiFilter)

  const [detailId, setDetailId] = useState<number | null>(null)
  const [detailVersion, setDetailVersion] = useState(0)
  const [formTarget, setFormTarget] = useState<FormTarget | null>(null)
  // Kept across filter changes so a selection can be built from several searches.
  const [selected, setSelected] = useState<ReadonlySet<number>>(() => new Set())
  const [printIds, setPrintIds] = useState<number[] | null>(null)

  const visibleIds = items.map((item) => item.id)
  const toggle = (id: number) => setSelected((s) => toggleSelection(s, id))
  const openPrint = () => {
    // Visible banknotes first, in list order, then those selected from other searches.
    const visible = items.filter((item) => selected.has(item.id)).map((item) => item.id)
    setPrintIds([...visible, ...[...selected].filter((id) => !visible.includes(id))])
  }

  const openForm = (banknote: Banknote | null) => setFormTarget((t) => ({ banknote, formKey: (t?.formKey ?? 0) + 1 }))

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode)
    saveViewMode(mode)
  }

  const handleSaved = (saved: Banknote) => {
    const editing = formTarget?.banknote !== null
    setFormTarget(null)
    notify(editing ? 'Billet modifié' : 'Billet ajouté')
    reload()
    if (editing) {
      setDetailVersion((v) => v + 1)
      setDetailId(saved.id)
    }
  }

  const referenceLoading = countries.loading || currencies.loading
  const referenceError = countries.error ?? currencies.error
  const firstLoad = loading && items.length === 0 && !error

  return (
    <Box>
      <BanknotesToolbar
        filters={filters}
        onFiltersChange={setFilters}
        onReset={() => setFilters(EMPTY_FILTERS)}
        countries={countries.items}
        currencies={currencies.items}
        referenceLoading={referenceLoading}
        viewMode={viewMode}
        onViewModeChange={changeViewMode}
        onAdd={() => openForm(null)}
        resultCount={firstLoad || error ? null : items.length}
      />

      <SelectionBar count={selected.size} onPrint={openPrint} onClear={() => setSelected(new Set())} />

      <Box sx={{ height: 4, mb: 1 }}>{loading && <LinearProgress aria-label="Chargement des billets" />}</Box>

      {referenceError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Listes des pays et monnaies indisponibles : {referenceError}
        </Alert>
      )}

      {error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={reload}>
              Réessayer
            </Button>
          }
        >
          Impossible de charger les billets : {error}
        </Alert>
      ) : !firstLoad && items.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
          <Typography>
            {noFilterApplied ? 'Aucun billet dans la collection pour le moment.' : 'Aucun billet ne correspond aux filtres.'}
          </Typography>
          {noFilterApplied ? (
            <Button sx={{ mt: 2 }} variant="outlined" onClick={() => openForm(null)}>
              Ajouter un premier billet
            </Button>
          ) : (
            <Button sx={{ mt: 2 }} onClick={() => setFilters(EMPTY_FILTERS)}>
              Réinitialiser les filtres
            </Button>
          )}
        </Box>
      ) : viewMode === 'list' ? (
        <BanknoteTable
          items={items}
          onOpen={setDetailId}
          selected={selected}
          onToggle={toggle}
          onToggleAll={() => setSelected((s) => toggleAll(s, visibleIds))}
        />
      ) : (
        <BanknoteGallery items={items} onOpen={setDetailId} selected={selected} onToggle={toggle} />
      )}

      <BanknoteDetailDialog
        banknoteId={detailId}
        version={detailVersion}
        countries={countries.items}
        currencies={currencies.items}
        summary={items.find((item) => item.id === detailId)}
        onClose={() => setDetailId(null)}
        onEdit={(banknote) => {
          setDetailId(null)
          openForm(banknote)
        }}
        onDeleted={() => {
          if (detailId !== null) setSelected((s) => withoutId(s, detailId))
          setDetailId(null)
          reload()
        }}
      />

      <PrintLabelsDialog
        ids={printIds}
        countries={countries.items}
        currencies={currencies.items}
        summaries={items}
        onClose={() => setPrintIds(null)}
      />

      {formTarget && (
        <BanknoteFormDialog
          key={formTarget.formKey}
          banknote={formTarget.banknote}
          countries={countries.items}
          currencies={currencies.items}
          referenceLoading={referenceLoading}
          onClose={() => setFormTarget(null)}
          onSaved={handleSaved}
        />
      )}
    </Box>
  )
}
