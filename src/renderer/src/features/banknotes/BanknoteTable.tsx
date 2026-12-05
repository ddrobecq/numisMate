import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material'
import { banknoteImageUrl, type BanknoteSummary } from '@shared/api'
import BanknoteImage from './BanknoteImage'
import { formatCondition, formatSummaryFaceValue } from './format'

export interface BanknoteTableProps {
  items: BanknoteSummary[]
  onOpen: (id: number) => void
}

export default function BanknoteTable({ items, onOpen }: BanknoteTableProps) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small" aria-label="Liste des billets">
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 96 }}>Recto</TableCell>
            <TableCell>Pays</TableCell>
            <TableCell>Valeur faciale</TableCell>
            <TableCell sx={{ width: 90 }}>Année</TableCell>
            <TableCell sx={{ width: 190 }}>État</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => {
            const faceValue = formatSummaryFaceValue(item)
            return (
              <TableRow
                key={item.id}
                hover
                tabIndex={0}
                onClick={() => onOpen(item.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onOpen(item.id)
                  }
                }}
                sx={{ cursor: 'pointer' }}
              >
                <TableCell>
                  <BanknoteImage
                    src={item.hasFrontImage ? banknoteImageUrl(item.id, 'front', 'thumb', item.updatedAt) : null}
                    alt={`Recto ${item.countryName} ${faceValue}`}
                    sx={{ width: 80, height: 40, borderRadius: 0.5 }}
                  />
                </TableCell>
                <TableCell>{item.countryName}</TableCell>
                <TableCell>{faceValue}</TableCell>
                <TableCell>{item.issueYear ?? '—'}</TableCell>
                <TableCell>{item.condition ? formatCondition(item.condition) : '—'}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
