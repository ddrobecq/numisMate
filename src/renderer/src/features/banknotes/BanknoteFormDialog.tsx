import { useState, type FormEvent } from 'react'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material'
import {
  banknoteImageUrl,
  parseApiError,
  type Banknote,
  type BanknoteSide,
  type Country,
  type Currency
} from '@shared/api'
import ConditionSelect from './ConditionSelect'
import ImageDropZone from './ImageDropZone'
import ReferenceAutocomplete from './ReferenceAutocomplete'
import { EMPTY_FORM, formFromBanknote, formToInput, hasErrors, validateForm, type BanknoteFormState } from './form'
import { buildImagesInput, UNCHANGED_SLOTS, type ImageSlot, type ImageSlots } from './images'
import { useObjectUrls } from './useObjectUrls'

export interface BanknoteFormDialogProps {
  /** Banknote to edit, or null to create a new one. Mount a fresh instance for each opening. */
  banknote: Banknote | null
  countries: Country[]
  currencies: Currency[]
  referenceLoading?: boolean
  onClose: () => void
  onSaved: (banknote: Banknote) => void
}

const SIDE_LABELS: Record<BanknoteSide, string> = { front: 'Recto', back: 'Verso' }

export default function BanknoteFormDialog({
  banknote,
  countries,
  currencies,
  referenceLoading,
  onClose,
  onSaved
}: BanknoteFormDialogProps) {
  const [form, setForm] = useState<BanknoteFormState>(() => (banknote ? formFromBanknote(banknote) : EMPTY_FORM))
  const [slots, setSlots] = useState<ImageSlots>(UNCHANGED_SLOTS)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const objectUrls = useObjectUrls()

  const errors = submitted ? validateForm(form) : {}

  const set = <K extends keyof BanknoteFormState>(key: K, value: BanknoteFormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const replaceSlot = (side: BanknoteSide, next: ImageSlot) => {
    const previous = slots[side]
    if (previous.kind === 'new') objectUrls.revoke(previous.previewUrl)
    setSlots({ ...slots, [side]: next })
  }

  const hasStoredImage = (side: BanknoteSide) =>
    banknote !== null && (side === 'front' ? banknote.hasFrontImage : banknote.hasBackImage)

  const previewSrc = (side: BanknoteSide): string | null => {
    const slot = slots[side]
    if (slot.kind === 'new') return slot.previewUrl
    if (slot.kind === 'unchanged' && banknote && hasStoredImage(side)) {
      return banknoteImageUrl(banknote.id, side, 'thumb', banknote.updatedAt)
    }
    return null
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (hasErrors(validateForm(form))) return
    setSaving(true)
    setServerError(null)
    try {
      const input = formToInput(form)
      const images = await buildImagesInput(slots, { front: hasStoredImage('front'), back: hasStoredImage('back') })
      const saved = banknote
        ? await window.api.banknotes.update(banknote.id, input, images)
        : await window.api.banknotes.create(input, images)
      onSaved(saved)
    } catch (e) {
      setServerError(parseApiError(e).message)
      setSaving(false)
    }
  }

  const textField = (key: 'frontDescription' | 'backDescription' | 'watermarkDescription' | 'notes', label: string) => (
    <TextField
      label={label}
      value={form[key]}
      onChange={(event) => set(key, event.target.value)}
      multiline
      minRows={2}
      fullWidth
    />
  )

  const numberField = (key: 'faceValue' | 'issueYear' | 'widthMm' | 'lengthMm', label: string, required = false) => (
    <TextField
      label={label}
      value={form[key]}
      onChange={(event) => set(key, event.target.value)}
      required={required}
      error={Boolean(errors[key])}
      helperText={errors[key]}
      fullWidth
      slotProps={{ htmlInput: { inputMode: key === 'issueYear' ? 'numeric' : 'decimal' } }}
    />
  )

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="md" fullWidth aria-labelledby="banknote-form-title">
      <Box component="form" noValidate onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle id="banknote-form-title">{banknote ? 'Modifier le billet' : 'Ajouter un billet'}</DialogTitle>
        <DialogContent dividers>
          {serverError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {serverError}
            </Alert>
          )}
          {submitted && hasErrors(errors) && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Corrigez les champs signalés avant d’enregistrer.
            </Alert>
          )}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <ReferenceAutocomplete
              label="Pays"
              items={countries}
              valueId={form.countryId}
              onChange={(id) => set('countryId', id)}
              loading={referenceLoading}
              required
              error={errors.countryId}
            />
            <ReferenceAutocomplete
              label="Monnaie"
              items={currencies}
              valueId={form.currencyId}
              onChange={(id) => set('currencyId', id)}
              loading={referenceLoading}
              required
              error={errors.currencyId}
            />
            {numberField('faceValue', 'Valeur faciale', true)}
            {numberField('issueYear', 'Année d’émission')}
            {numberField('lengthMm', 'Longueur (mm)')}
            {numberField('widthMm', 'Largeur (mm)')}
            <ConditionSelect
              label="État"
              value={form.condition}
              onChange={(condition) => set('condition', condition)}
              emptyLabel="Non renseigné"
              fullWidth
              sx={{ gridColumn: { sm: '1 / -1' } }}
            />
            {(['front', 'back'] as const).map((side) => (
              <ImageDropZone
                key={side}
                label={SIDE_LABELS[side]}
                previewSrc={previewSrc(side)}
                disabled={saving}
                onSelect={(file) => replaceSlot(side, { kind: 'new', file, previewUrl: objectUrls.create(file) })}
                onRemove={() => replaceSlot(side, { kind: 'removed' })}
              />
            ))}
            <Box sx={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {textField('frontDescription', 'Description du recto')}
              {textField('backDescription', 'Description du verso')}
              {textField('watermarkDescription', 'Description du filigrane')}
              {textField('notes', 'Notes')}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
