import { useState } from 'react'
import { Box, Typography, type SxProps, type Theme } from '@mui/material'
import ImageNotSupportedOutlined from '@mui/icons-material/ImageNotSupportedOutlined'

export interface BanknoteImageProps {
  /** Image URL, or null when the banknote has no image for this side. */
  src: string | null
  alt: string
  /** Shown under the icon of the placeholder; hidden when omitted. */
  placeholderLabel?: string
  sx?: SxProps<Theme>
  onClick?: () => void
}

/** <img> with a placeholder when there is no image or when it fails to load. */
export default function BanknoteImage({ src, alt, placeholderLabel, sx, onClick }: BanknoteImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = src !== null && failedSrc !== src

  if (showImage) {
    return (
      <Box
        component="img"
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        onClick={onClick}
        sx={[{ display: 'block', objectFit: 'contain', cursor: onClick ? 'zoom-in' : undefined }, ...(Array.isArray(sx) ? sx : [sx])]}
      />
    )
  }

  return (
    <Box
      role="img"
      aria-label={`${alt} (image indisponible)`}
      sx={[
        {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.5,
          bgcolor: 'action.hover',
          color: 'text.disabled'
        },
        ...(Array.isArray(sx) ? sx : [sx])
      ]}
    >
      <ImageNotSupportedOutlined fontSize="small" />
      {placeholderLabel && <Typography variant="caption">{placeholderLabel}</Typography>}
    </Box>
  )
}
