import { Button, Paper, Stack, Typography } from '@mui/material'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import { formatSelectionCount } from './selection'

export interface SelectionBarProps {
  count: number
  onPrint: () => void
  onClear: () => void
}

/** Shown while banknotes are selected: count and actions on the selection. */
export default function SelectionBar({ count, onPrint, onClear }: SelectionBarProps) {
  if (count === 0) return null
  return (
    <Paper variant="outlined" sx={{ px: 2, py: 1, mb: 2, bgcolor: 'action.selected', borderColor: 'primary.light' }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Typography sx={{ flex: 1, fontWeight: 600 }}>{formatSelectionCount(count)}</Typography>
        <Button onClick={onClear}>Désélectionner</Button>
        <Button variant="contained" startIcon={<PrintOutlined />} onClick={onPrint}>
          Imprimer les cartouches
        </Button>
      </Stack>
    </Paper>
  )
}
