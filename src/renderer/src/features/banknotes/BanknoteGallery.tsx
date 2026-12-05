import { Box, Card, CardActionArea, CardContent, Checkbox, Typography } from '@mui/material'
import { banknoteImageUrl, type BanknoteSummary } from '@shared/api'
import BanknoteImage from './BanknoteImage'
import { formatSummaryFaceValue } from './format'

export interface BanknoteGalleryProps {
  items: BanknoteSummary[]
  onOpen: (id: number) => void
  selected: ReadonlySet<number>
  onToggle: (id: number) => void
}

export default function BanknoteGallery({ items, onOpen, selected, onToggle }: BanknoteGalleryProps) {
  return (
    <Box
      component="ul"
      aria-label="Galerie des billets"
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))'
      }}
    >
      {items.map((item) => {
        const faceValue = formatSummaryFaceValue(item)
        const isSelected = selected.has(item.id)
        return (
          <Box component="li" key={item.id}>
            <Card
              variant="outlined"
              sx={{ height: '100%', position: 'relative', borderColor: isSelected ? 'primary.main' : undefined, borderWidth: isSelected ? 2 : 1 }}
            >
              <Checkbox
                checked={isSelected}
                onChange={() => onToggle(item.id)}
                slotProps={{ input: { 'aria-label': `Sélectionner ${item.countryName} ${faceValue}` } }}
                sx={{ position: 'absolute', top: 4, left: 4, zIndex: 1, bgcolor: 'rgba(255,255,255,0.85)', '&:hover': { bgcolor: 'rgba(255,255,255,0.95)' } }}
              />
              <CardActionArea onClick={() => onOpen(item.id)} sx={{ height: '100%' }}>
                <BanknoteImage
                  src={item.hasFrontImage ? banknoteImageUrl(item.id, 'front', 'thumb', item.updatedAt) : null}
                  alt={`Recto ${item.countryName} ${faceValue}`}
                  placeholderLabel="Pas de photo"
                  sx={{ width: '100%', aspectRatio: '2 / 1', bgcolor: 'grey.100' }}
                />
                <CardContent sx={{ py: 1.5 }}>
                  <Typography variant="subtitle2" noWrap>
                    {item.countryName}
                  </Typography>
                  <Typography variant="body2" noWrap title={faceValue}>
                    {faceValue}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {item.issueYear ?? 'Année inconnue'}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Box>
        )
      })}
    </Box>
  )
}
