import { useState, type DragEvent } from 'react'
import { Box, Button, Typography } from '@mui/material'
import DeleteOutline from '@mui/icons-material/DeleteOutlined'
import UploadFile from '@mui/icons-material/UploadFile'
import BanknoteImage from './BanknoteImage'
import { ACCEPTED_IMAGE_ATTRIBUTE, isAcceptedImage } from './images'

export interface ImageDropZoneProps {
  /** "Recto" or "Verso". */
  label: string
  /** Image currently shown (new file preview or stored image), null when empty. */
  previewSrc: string | null
  onSelect: (file: File) => void
  onRemove: () => void
  disabled?: boolean
}

const FORMAT_ERROR = 'Format non pris en charge : choisissez une image JPEG ou PNG.'

/** Photo picker with drag and drop, a "Choisir…" button, a preview and a "Retirer" button. */
export default function ImageDropZone({ label, previewSrc, onSelect, onRemove, disabled }: ImageDropZoneProps) {
  const [dragOver, setDragOver] = useState(false)
  const [formatError, setFormatError] = useState<string | null>(null)

  const accept = (file: File | undefined) => {
    if (!file) return
    if (!isAcceptedImage(file)) {
      setFormatError(FORMAT_ERROR)
      return
    }
    setFormatError(null)
    onSelect(file)
  }

  const handleDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragOver(false)
    if (!disabled) accept(event.dataTransfer.files[0])
  }

  const lowerLabel = label.toLowerCase()

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        Photo {lowerLabel}
      </Typography>
      <Box
        data-testid={`dropzone-${lowerLabel}`}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        sx={{
          border: 2,
          borderStyle: 'dashed',
          borderColor: dragOver ? 'primary.main' : formatError ? 'error.main' : 'divider',
          bgcolor: dragOver ? 'action.hover' : 'transparent',
          borderRadius: 1,
          p: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1
        }}
      >
        {previewSrc ? (
          <BanknoteImage
            src={previewSrc}
            alt={`Aperçu ${lowerLabel}`}
            sx={{ width: '100%', aspectRatio: '2 / 1', bgcolor: 'grey.100' }}
          />
        ) : (
          <Box
            sx={{
              width: '100%',
              aspectRatio: '2 / 1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'text.secondary',
              textAlign: 'center',
              px: 2
            }}
          >
            <Typography variant="body2">Glissez une image JPEG ou PNG ici</Typography>
          </Box>
        )}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button component="label" size="small" startIcon={<UploadFile />} disabled={disabled}>
            Choisir…
            <input
              type="file"
              hidden
              accept={ACCEPTED_IMAGE_ATTRIBUTE}
              aria-label={`Choisir la photo ${lowerLabel}`}
              onChange={(event) => {
                accept(event.currentTarget.files?.[0])
                event.currentTarget.value = ''
              }}
            />
          </Button>
          <Button
            size="small"
            color="error"
            startIcon={<DeleteOutline />}
            onClick={() => {
              setFormatError(null)
              onRemove()
            }}
            disabled={disabled || !previewSrc}
            aria-label={`Retirer la photo ${lowerLabel}`}
          >
            Retirer
          </Button>
        </Box>
      </Box>
      {formatError && (
        <Typography variant="caption" color="error" role="alert">
          {formatError}
        </Typography>
      )}
    </Box>
  )
}
