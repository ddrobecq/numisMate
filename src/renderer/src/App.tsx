import { useState } from 'react'
import { AppBar, Box, Tab, Tabs, Toolbar, Typography } from '@mui/material'
import BanknotesPage from './pages/BanknotesPage'
import CountriesPage from './pages/CountriesPage'
import CurrenciesPage from './pages/CurrenciesPage'

/** Top-level navigation. Owned by agent B (layout); pages are filled by agents B and C. */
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
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ mr: 4 }}>
            numisMate
          </Typography>
          <Tabs value={page} onChange={(_e, value: PageKey) => setPage(value)} textColor="inherit" indicatorColor="secondary">
            {PAGES.map((p) => (
              <Tab key={p.key} value={p.key} label={p.label} />
            ))}
          </Tabs>
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ flex: 1, overflow: 'auto', p: 3 }}>
        <current.Component />
      </Box>
    </Box>
  )
}
