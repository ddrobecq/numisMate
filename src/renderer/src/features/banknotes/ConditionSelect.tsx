import { MenuItem, TextField } from '@mui/material'
import { CONDITION_LABELS, CONDITIONS, isCondition, type Condition } from '@shared/condition'

export interface ConditionSelectProps {
  label: string
  value: Condition | null
  onChange: (value: Condition | null) => void
  /** Label of the empty choice ("Tous les états", "Non renseigné"…). */
  emptyLabel: string
  size?: 'small' | 'medium'
  fullWidth?: boolean
  sx?: object
}

export default function ConditionSelect({ label, value, onChange, emptyLabel, size, fullWidth, sx }: ConditionSelectProps) {
  return (
    <TextField
      select
      label={label}
      value={value ?? ''}
      onChange={(event) => onChange(isCondition(event.target.value) ? event.target.value : null)}
      size={size}
      fullWidth={fullWidth}
      sx={sx}
    >
      <MenuItem value="">
        <em>{emptyLabel}</em>
      </MenuItem>
      {CONDITIONS.map((code) => (
        <MenuItem key={code} value={code}>
          {CONDITION_LABELS[code]}
        </MenuItem>
      ))}
    </TextField>
  )
}
