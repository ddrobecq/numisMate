import { Autocomplete, TextField } from '@mui/material'

interface ReferenceItem {
  id: number
  name: string
  isoCode: string | null
}

export interface ReferenceAutocompleteProps<T extends ReferenceItem> {
  label: string
  items: T[]
  valueId: number | null
  onChange: (id: number | null) => void
  loading?: boolean
  required?: boolean
  error?: string
  size?: 'small' | 'medium'
  sx?: object
}

function optionLabel(item: ReferenceItem): string {
  return item.isoCode ? `${item.name} (${item.isoCode})` : item.name
}

/** Autocomplete over countries or currencies, bound by id. */
export default function ReferenceAutocomplete<T extends ReferenceItem>({
  label,
  items,
  valueId,
  onChange,
  loading,
  required,
  error,
  size,
  sx
}: ReferenceAutocompleteProps<T>) {
  const value = items.find((item) => item.id === valueId) ?? null
  return (
    <Autocomplete
      options={items}
      value={value}
      onChange={(_event, item) => onChange(item?.id ?? null)}
      getOptionLabel={optionLabel}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      loading={loading}
      loadingText="Chargement…"
      noOptionsText="Aucun résultat"
      openText="Ouvrir"
      closeText="Fermer"
      clearText="Effacer"
      size={size}
      sx={sx}
      renderInput={(params) => (
        <TextField {...params} label={label} required={required} error={Boolean(error)} helperText={error} />
      )}
    />
  )
}
