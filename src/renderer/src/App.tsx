import { useState } from 'react'
import { AppBar, Box, Container, Tab, Tabs, Toolbar, Typography } from '@mui/material'
import LocalAtmIcon from '@mui/icons-material/LocalAtm'
import BanknotesPage from './pages/BanknotesPage'
import CountriesPage from './pages/CountriesPage'
import CurrenciesPage from './pages/CurrenciesPage'

/** Top-level navigation by tabs (no router). Pages are filled by agents B and C. */
const PAGES = [
  { key: 'banknotes', label: 'Billets', Component: BanknotesPage },
  { key: 'countries', label: 'Pays', Component: CountriesPage },
  { key: 'currencies', label: 'Monnaies', Component: CurrenciesPage }
] as const

type PageKey = (typeof PAGES)[number]['key']

export default function App() {
  const [page, setPage] = useState<PageKey>('banknotes')
  const current = PAGES.find((p) => p.key === page) ?? PAGES[0]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <AppBar position="static" elevation={0}>
        <Toolbar sx={{ gap: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocalAtmIcon sx={{ color: 'secondary.light' }} />
            <Typography variant="h6" component="div" sx={{ fontWeight: 600, letterSpacing: 0.3 }}>
              numisMate
            </Typography>
          </Box>
          <Tabs
            value={page}
            onChange={(_e, value: PageKey) => setPage(value)}
            textColor="inherit"
            aria-label="Navigation principale"
            sx={{
              alignSelf: 'stretch',
              '& .MuiTabs-flexContainer': { height: '100%' },
              '& .MuiTabs-indicator': { backgroundColor: 'secondary.light', height: 3 }
            }}
          >
            {PAGES.map((p) => (
              <Tab
                key={p.key}
                value={p.key}
                label={p.label}
                id={`tab-${p.key}`}
                aria-controls="main-content"
                sx={{ fontSize: '0.95rem', minHeight: 64 }}
              />
            ))}
          </Tabs>
        </Toolbar>
      </AppBar>
      <Box
        component="main"
        id="main-content"
        role="tabpanel"
        aria-labelledby={`tab-${current.key}`}
        sx={{ flex: 1, overflow: 'auto', bgcolor: 'background.default' }}
      >
        <Container maxWidth="lg" sx={{ py: 3 }}>
          <current.Component />
        </Container>
      </Box>
    </Box>
  )
}
