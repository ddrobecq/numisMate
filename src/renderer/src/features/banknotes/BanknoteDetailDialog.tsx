import { useState, type ReactNode } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography
} from '@mui/material'
import Close from '@mui/icons-material/Close'
import DeleteOutline from '@mui/icons-material/DeleteOutlined'
import Edit from '@mui/icons-material/Edit'
import { banknoteImageUrl, parseApiError, type Banknote, type BanknoteSide, type BanknoteSummary, type Country, type Currency } from '@shared/api'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useNotify } from '../../components/notification-context'
import BanknoteImage from './BanknoteImage'
import { formatCondition, formatDimensions, formatFaceValue } from './format'
import { useBanknote } from './useBanknotes'

export interface BanknoteDetailDialogProps {
  /** Banknote to show; null closes the dialog. */
  banknoteId: number | null
  /** Increment to reload the banknote after an update. */
  version: number
  countries: Country[]
  currencies: Currency[]
  /** Row of the list, used for names while reference lists are still loading. */
  summary?: BanknoteSummary
  onClose: () => void
  onEdit: (banknote: Banknote) => void
  onDeleted: () => void
}

const SIDE_LABELS: Record<BanknoteSide, string> = { front: 'Recto', back: 'Verso' }

export default function BanknoteDetailDialog({ banknoteId, onClose, ...rest }: BanknoteDetailDialogProps) {
  return (
    <Dialog open={banknoteId !== null} onClose={onClose} maxWidth="lg" fullWidth aria-labelledby="banknote-detail-title">
      {banknoteId !== null && <DetailContent key={banknoteId} banknoteId={banknoteId} onClose={onClose} {...rest} />}
    </Dialog>
  )
}

function DetailContent({
  banknoteId,
  version,
  countries,
  currencies,
  summary,
  onClose,
  onEdit,
  onDeleted
}: BanknoteDetailDialogProps & { banknoteId: number }) {
  const notify = useNotify()
  const { banknote, loading, error } = useBanknote(banknoteId, version)
  const [zoomed, setZoomed] = useState<BanknoteSide | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const countryName = countries.find((c) => c.id === banknote?.countryId)?.name ?? summary?.countryName
  const currency = currencies.find((c) => c.id === banknote?.currencyId)
  const currencyName = currency?.name ?? summary?.currencyName ?? ''
  const currencyIsoCode = currency ? currency.isoCode : (summary?.currencyIsoCode ?? null)
  const faceValue = banknote ? formatFaceValue(banknote.faceValue, currencyName, currencyIsoCode).trim() : ''
  const title = banknote ? `${countryName ?? 'Pays inconnu'} — ${faceValue}${banknote.issueYear ? ` (${banknote.issueYear})` : ''}` : 'Billet'

  const imageSrc = (side: BanknoteSide) => {
    if (!banknote) return null
    const has = side === 'front' ? banknote.hasFrontImage : banknote.hasBackImage
    return has ? banknoteImageUrl(banknote.id, side, 'full', banknote.updatedAt) : null
  }

  const handleDelete = async () => {
    setConfirmOpen(false)
    setDeleting(true)
    setDeleteError(null)
    try {
      await window.api.banknotes.delete(banknoteId)
      notify('Billet supprimé')
      onDeleted()
    } catch (e) {
      setDeleteError(parseApiError(e).message)
      setDeleting(false)
    }
  }

  return (
    <>
      <DialogTitle id="banknote-detail-title" sx={{ pr: 6 }}>
        {title}
        <IconButton aria-label="Fermer" onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8 }}>
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress aria-label="Chargement du billet" />
          </Box>
        )}
        {error && <Alert severity="error">{error}</Alert>}
        {deleteError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {deleteError}
          </Alert>
        )}
        {banknote && (
          <>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 3 }}>
              {(['front', 'back'] as const).map((side) => {
                const src = imageSrc(side)
                return (
                  <Box key={side}>
                    <Typography variant="overline" color="text.secondary">
                      {SIDE_LABELS[side]}
                    </Typography>
                    <BanknoteImage
                      src={src}
                      alt={`${SIDE_LABELS[side]} du billet`}
                      placeholderLabel="Pas de photo"
                      onClick={src ? () => setZoomed(side) : undefined}
                      sx={{ width: '100%', aspectRatio: '2 / 1', bgcolor: 'grey.100', borderRadius: 1 }}
                    />
                  </Box>
                )
              })}
            </Box>
            <Box
              component="dl"
              sx={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', columnGap: 3, rowGap: 1, m: 0 }}
            >
              <Field label="Pays">{countryName}</Field>
              <Field label="Valeur faciale">{faceValue}</Field>
              <Field label="Année d’émission">{banknote.issueYear}</Field>
              <Field label="État">{formatCondition(banknote.condition)}</Field>
              <Field label="Dimensions">{formatDimensions(banknote.lengthMm, banknote.widthMm)}</Field>
              <Field label="Description du recto">{banknote.frontDescription}</Field>
              <Field label="Description du verso">{banknote.backDescription}</Field>
              <Field label="Filigrane">{banknote.watermarkDescription}</Field>
              <Field label="Notes">{banknote.notes}</Field>
            </Box>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button
          color="error"
          startIcon={<DeleteOutline />}
          disabled={!banknote || deleting}
          onClick={() => setConfirmOpen(true)}
        >
          Supprimer
        </Button>
        <Box sx={{ flex: 1 }} />
        <Button onClick={onClose}>Fermer</Button>
        <Button variant="contained" startIcon={<Edit />} disabled={!banknote || deleting} onClick={() => banknote && onEdit(banknote)}>
          Modifier
        </Button>
      </DialogActions>

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer ce billet ?"
        message="Le billet et ses photos seront définitivement supprimés."
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmOpen(false)}
      />

      <Dialog open={zoomed !== null} onClose={() => setZoomed(null)} maxWidth={false}>
        {zoomed && (
          <Box onClick={() => setZoomed(null)} sx={{ cursor: 'zoom-out' }}>
            <BanknoteImage
              src={imageSrc(zoomed)}
              alt={`${SIDE_LABELS[zoomed]} du billet, agrandi`}
              placeholderLabel="Image indisponible"
              sx={{ maxWidth: '95vw', maxHeight: '90vh', minWidth: 320, minHeight: 200 }}
            />
          </Box>
        )}
      </Dialog>
    </>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  const empty = children === null || children === undefined || children === ''
  return (
    <>
      <Typography component="dt" variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0, whiteSpace: 'pre-wrap' }} color={empty ? 'text.disabled' : undefined}>
        {empty ? 'Non renseigné' : children}
      </Typography>
    </>
  )
}
