import { createTheme } from '@mui/material/styles'
import { frFR } from '@mui/material/locale'

export const theme = createTheme(
  {
    palette: {
      primary: { main: '#2e5e4e' },
      secondary: { main: '#b08d57' },
      background: { default: '#f6f5f1', paper: '#ffffff' }
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif',
      button: { textTransform: 'none', fontWeight: 600 }
    },
    components: {
      MuiTab: {
        styleOverrides: { root: { fontSize: '0.95rem', minHeight: 64 } }
      },
      MuiTableCell: {
        styleOverrides: {
          head: ({ theme }) => ({
            fontWeight: 600,
            backgroundColor: theme.palette.grey[50],
            color: theme.palette.text.secondary
          })
        }
      },
      MuiDialogActions: {
        styleOverrides: { root: { padding: '8px 24px 16px' } }
      }
    }
  },
  frFR
)
