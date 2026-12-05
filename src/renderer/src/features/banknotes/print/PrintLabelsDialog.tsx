import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, GlobalStyles } from '@mui/material'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import { parseApiError, type Banknote, type BanknoteSummary, type Country, type Currency } from '@shared/api'
import BanknoteLabel, { LABEL_WIDTH_MM } from './BanknoteLabel'
import { buildLabelRows, type LabelRow } from './labelContent'

export interface PrintLabelsDialogProps {
  /** Ids to print, in display order; null closes the dialog. */
  ids: number[] | null
  countries: Country[]
  currencies: Currency[]
  /** List rows, used for names while reference lists are still loading. */
  summaries: BanknoteSummary[]
  onClose: () => void
}

const SHEET_CLASS = 'numis-print-sheet'
const COLUMN_GAP_MM = 5

/**
 * Print rules: only the label sheet is printed (the app and dialogs are hidden),
 * on A4 with two columns of labels.
 */
const printStyles = (
  <GlobalStyles
    styles={{
      [`.${SHEET_CLASS}`]: { display: 'none' },
      '@media print': {
        '@page': { size: 'A4', margin: '10mm' },
        [`body > *:not(.${SHEET_CLASS})`]: { display: 'none !important' },
        [`.${SHEET_CLASS}`]: { display: 'block !important' }
      }
    }}
  />
)

function LabelGrid({ labels }: { labels: { id: number; rows: LabelRow[] }[] }) {
  return (
    <Box
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(2, ${LABEL_WIDTH_MM}mm)`,
        columnGap: `${COLUMN_GAP_MM}mm`,
        rowGap: `${COLUMN_GAP_MM}mm`,
        alignItems: 'start'
      }}
    >
      {labels.map((label) => (
        <BanknoteLabel key={label.id} rows={label.rows} />
      ))}
    </Box>
  )
}

export default function PrintLabelsDialog({ ids, onClose, ...rest }: PrintLabelsDialogProps) {
  return (
    <Dialog open={ids !== null} onClose={onClose} maxWidth="md" fullWidth aria-labelledby="print-labels-title">
      {ids !== null && <PrintContent ids={ids} onClose={onClose} {...rest} />}
    </Dialog>
  )
}

function PrintContent({ ids, countries, currencies, summaries, onClose }: PrintLabelsDialogProps & { ids: number[] }) {
  const [banknotes, setBanknotes] = useState<Banknote[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all(ids.map((id) => window.api.banknotes.get(id))).then(
      (loaded) => {
        if (active) setBanknotes(loaded.filter((b): b is Banknote => b !== null))
      },
      (e: unknown) => {
        if (active) setError(parseApiError(e).message)
      }
    )
    return () => {
      active = false
    }
  }, [ids])

  const labels = (banknotes ?? []).map((banknote) => {
    const summary = summaries.find((s) => s.id === banknote.id)
    const currency = currencies.find((c) => c.id === banknote.currencyId)
    return {
      id: banknote.id,
      rows: buildLabelRows(banknote, {
        countryName: countries.find((c) => c.id === banknote.countryId)?.name ?? summary?.countryName ?? null,
        currencyName: currency?.name ?? summary?.currencyName ?? null,
        currencyIsoCode: currency ? currency.isoCode : (summary?.currencyIsoCode ?? null)
      })
    }
  })

  return (
    <>
      <DialogTitle id="print-labels-title">Aperçu des cartouches</DialogTitle>
      <DialogContent dividers sx={{ bgcolor: 'grey.100' }}>
        {error ? (
          <Alert severity="error">Impossible de préparer les cartouches : {error}</Alert>
        ) : banknotes === null ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress aria-label="Préparation des cartouches" />
          </Box>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <LabelGrid labels={labels} />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fermer</Button>
        <Button
          variant="contained"
          startIcon={<PrintOutlined />}
          disabled={banknotes === null || labels.length === 0}
          onClick={() => window.print()}
        >
          Imprimer
        </Button>
      </DialogActions>
      {printStyles}
      {banknotes !== null &&
        createPortal(
          <div className={SHEET_CLASS}>
            <LabelGrid labels={labels} />
          </div>,
          document.body
        )}
    </>
  )
}
