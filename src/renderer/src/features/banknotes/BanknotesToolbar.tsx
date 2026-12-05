import { Box, Button, InputAdornment, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import Add from '@mui/icons-material/Add'
import FilterAltOff from '@mui/icons-material/FilterAltOff'
import GridView from '@mui/icons-material/GridView'
import Search from '@mui/icons-material/Search'
import ViewList from '@mui/icons-material/ViewList'
import type { Country, Currency } from '@shared/api'
import ConditionSelect from './ConditionSelect'
import ReferenceAutocomplete from './ReferenceAutocomplete'
import { isFilterEmpty, isInvalidYear, type FilterState } from './filters'
import { formatResultCount } from './format'
import type { ViewMode } from './viewMode'

export interface BanknotesToolbarProps {
  filters: FilterState
  onFiltersChange: (filters: FilterState) => void
  onReset: () => void
  countries: Country[]
  currencies: Currency[]
  referenceLoading: boolean
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  onAdd: () => void
  /** null while the first load is in progress. */
  resultCount: number | null
}

export default function BanknotesToolbar({
  filters,
  onFiltersChange,
  onReset,
  countries,
  currencies,
  referenceLoading,
  viewMode,
  onViewModeChange,
  onAdd,
  resultCount
}: BanknotesToolbarProps) {
  const set = <K extends keyof FilterState>(key: K, value: FilterState[K]) => onFiltersChange({ ...filters, [key]: value })

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography variant="h5" component="h1">
          Billets
        </Typography>
        <Typography variant="body2" color="text.secondary" aria-live="polite" data-testid="result-count">
          {resultCount === null ? 'Chargement…' : formatResultCount(resultCount)}
        </Typography>
        <Box sx={{ flex: 1 }} />
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          size="small"
          onChange={(_event, mode: ViewMode | null) => {
            if (mode) onViewModeChange(mode)
          }}
          aria-label="Affichage"
        >
          <ToggleButton value="list" aria-label="Liste">
            <Tooltip title="Liste">
              <ViewList fontSize="small" />
            </Tooltip>
          </ToggleButton>
          <ToggleButton value="gallery" aria-label="Galerie">
            <Tooltip title="Galerie">
              <GridView fontSize="small" />
            </Tooltip>
          </ToggleButton>
        </ToggleButtonGroup>
        <Button variant="contained" startIcon={<Add />} onClick={onAdd}>
          Ajouter un billet
        </Button>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 1.5 }}>
        <TextField
          size="small"
          label="Rechercher"
          placeholder="Descriptions, filigrane, notes…"
          value={filters.text}
          onChange={(event) => set('text', event.target.value)}
          sx={{ minWidth: 240, flex: '1 1 240px' }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              )
            }
          }}
        />
        <ReferenceAutocomplete
          label="Pays"
          size="small"
          items={countries}
          valueId={filters.countryId}
          onChange={(id) => set('countryId', id)}
          loading={referenceLoading}
          sx={{ width: 220 }}
        />
        <ReferenceAutocomplete
          label="Monnaie"
          size="small"
          items={currencies}
          valueId={filters.currencyId}
          onChange={(id) => set('currencyId', id)}
          loading={referenceLoading}
          sx={{ width: 220 }}
        />
        <TextField
          size="small"
          label="Année de"
          value={filters.yearFrom}
          onChange={(event) => set('yearFrom', event.target.value)}
          error={isInvalidYear(filters.yearFrom)}
          sx={{ width: 110 }}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
        <TextField
          size="small"
          label="à"
          value={filters.yearTo}
          onChange={(event) => set('yearTo', event.target.value)}
          error={isInvalidYear(filters.yearTo)}
          sx={{ width: 110 }}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
        <ConditionSelect
          label="État"
          size="small"
          value={filters.condition}
          onChange={(condition) => set('condition', condition)}
          emptyLabel="Tous les états"
          sx={{ width: 200 }}
        />
        <Button startIcon={<FilterAltOff />} onClick={onReset} disabled={isFilterEmpty(filters)} sx={{ height: 40 }}>
          Réinitialiser
        </Button>
      </Box>
    </Box>
  )
}
