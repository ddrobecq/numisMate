import { createTheme } from '@mui/material/styles'
import { frFR } from '@mui/material/locale'

export const theme = createTheme(
  {
    palette: {
      primary: { main: '#2e5e4e' },
      secondary: { main: '#b08d57' }
    },
    typography: {
      fontFamily: '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif'
    }
  },
  frFR
)
