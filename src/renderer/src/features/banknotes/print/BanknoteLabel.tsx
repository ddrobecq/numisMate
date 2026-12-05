import { Box } from '@mui/material'
import type { LabelRow } from './labelContent'

/** Printed width, border included: must never exceed 8 cm. */
export const LABEL_WIDTH_MM = 80

const LABEL_COLOR = '#5b7f3a'
const COUNTRY_COLOR = '#6aa84f'

/**
 * Collection label at real print size. Sizes are in millimetres / points and set inline
 * (not through the theme) so that the printed width is exactly LABEL_WIDTH_MM.
 */
export default function BanknoteLabel({ rows }: { rows: LabelRow[] }) {
  return (
    <Box
      className="numis-label"
      data-testid="banknote-label"
      style={{
        width: `${LABEL_WIDTH_MM}mm`,
        maxWidth: `${LABEL_WIDTH_MM}mm`,
        boxSizing: 'border-box',
        border: '0.2mm dashed #9e9e9e',
        padding: '3mm',
        display: 'grid',
        gridTemplateColumns: '23mm minmax(0, 1fr)',
        columnGap: '2mm',
        rowGap: '0.6mm',
        alignItems: 'baseline',
        backgroundColor: '#ffffff',
        color: '#000000',
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
        printColorAdjust: 'exact',
        WebkitPrintColorAdjust: 'exact'
      }}
    >
      {rows.map((row) => (
        <Box key={row.label} sx={{ display: 'contents' }}>
          <Box
            component="span"
            style={{ fontFamily: '"Segoe Print", "Ink Free", cursive', fontSize: '7.5pt', color: LABEL_COLOR, lineHeight: 1.3 }}
          >
            {row.label}
          </Box>
          <Box
            component="span"
            style={
              row.emphasis
                ? { fontFamily: '"Cooper Black", "Arial Black", serif', fontWeight: 700, fontSize: '11pt', color: COUNTRY_COLOR, lineHeight: 1.2 }
                : { fontFamily: 'Calibri, "Segoe UI", sans-serif', fontSize: '9pt', lineHeight: 1.3, overflowWrap: 'anywhere' }
            }
          >
            {row.value}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
