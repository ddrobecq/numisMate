import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { formatApiError, type Country, type NumisApi } from '@shared/api'
import { ThemeProvider } from '@mui/material'
import { theme } from '../../theme'
import NotificationProvider from '../../components/NotificationProvider'
import CountriesPage from '../../pages/CountriesPage'
import CurrenciesPage from '../../pages/CurrenciesPage'

const crud = () => ({ list: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() })
let api: { countries: ReturnType<typeof crud>; currencies: ReturnType<typeof crud> }

const COUNTRIES: Country[] = [
  { id: 1, name: 'France', isoCode: 'FR' },
  { id: 2, name: 'Égypte', isoCode: 'EG' },
  { id: 3, name: 'URSS', isoCode: null }
]

beforeEach(() => {
  api = { countries: crud(), currencies: crud() }
  api.countries.list.mockResolvedValue(COUNTRIES)
  window.api = api as unknown as NumisApi
})

const renderPage = (Page = CountriesPage) =>
  render(
    <ThemeProvider theme={theme}>
      <NotificationProvider>
        <Page />
      </NotificationProvider>
    </ThemeProvider>
  )

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

describe('ReferenceTable', () => {
  it('lists the rows and filters them without accents', async () => {
    renderPage()
    expect(await screen.findByText('France')).toBeDefined()
    expect(bodyRows()).toHaveLength(3)

    fireEvent.change(screen.getByRole('textbox', { name: 'Rechercher' }), { target: { value: 'egy' } })
    expect(bodyRows()).toHaveLength(1)
    expect(screen.getByText('Égypte')).toBeDefined()

    fireEvent.change(screen.getByRole('textbox', { name: 'Rechercher' }), { target: { value: 'zzz' } })
    expect(screen.getByText('Aucun pays ne correspond à « zzz ».')).toBeDefined()
  })

  it('sorts by clicking the column headers', async () => {
    renderPage()
    await screen.findByText('France')
    const firstCells = () => bodyRows().map((r) => within(r).getAllByRole('cell')[0]?.textContent)

    expect(firstCells()).toEqual(['Égypte', 'France', 'URSS'])
    fireEvent.click(screen.getByRole('button', { name: 'Nom' }))
    expect(firstCells()).toEqual(['URSS', 'France', 'Égypte'])
    fireEvent.click(screen.getByRole('button', { name: 'Code ISO' }))
    expect(firstCells()).toEqual(['Égypte', 'France', 'URSS'])
  })

  it('paginates 25 rows per page by default', async () => {
    api.countries.list.mockResolvedValue(
      Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `Pays ${i + 1}`, isoCode: null }))
    )
    renderPage()
    await screen.findByText('Pays 1')
    expect(bodyRows()).toHaveLength(25)
    expect(screen.getByText('1–25 sur 30')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: /page suivante/i }))
    expect(bodyRows()).toHaveLength(5)
  })

  it('creates a row with an uppercase code, notifies and reloads', async () => {
    api.countries.create.mockResolvedValue({ id: 4, name: 'Zaïre', isoCode: 'ZR' })
    renderPage()
    await screen.findByText('France')

    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Nom/ }), { target: { value: ' Zaïre ' } })
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Code ISO/ }), { target: { value: 'zr' } })
    expect((within(dialog).getByRole('textbox', { name: /Code ISO/ }) as HTMLInputElement).value).toBe('ZR')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => expect(api.countries.create).toHaveBeenCalledWith({ name: 'Zaïre', isoCode: 'ZR' }))
    expect(await screen.findByText('Pays ajouté.')).toBeDefined()
    expect(api.countries.list).toHaveBeenCalledTimes(2)
  })

  it('validates live and blocks a duplicate name', async () => {
    renderPage()
    await screen.findByText('France')
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
    const dialog = await screen.findByRole('dialog')

    fireEvent.change(within(dialog).getByRole('textbox', { name: /Nom/ }), { target: { value: 'france' } })
    expect(within(dialog).getByText('Ce nom existe déjà.')).toBeDefined()
    expect((within(dialog).getByRole('button', { name: 'Enregistrer' }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.change(within(dialog).getByRole('textbox', { name: /Nom/ }), { target: { value: '' } })
    expect(within(dialog).getByText('Le nom est obligatoire.')).toBeDefined()
  })

  it('edits a row from a prefilled dialog and shows VALIDATION errors in it', async () => {
    api.countries.update.mockRejectedValue(new Error(formatApiError('VALIDATION', 'Nom invalide côté base.')))
    renderPage()
    await screen.findByText('France')

    fireEvent.click(screen.getByRole('button', { name: 'Modifier France' }))
    const dialog = await screen.findByRole('dialog')
    const name = within(dialog).getByRole('textbox', { name: /Nom/ }) as HTMLInputElement
    expect(name.value).toBe('France')
    fireEvent.change(name, { target: { value: 'République française' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))

    expect(await within(dialog).findByText('Nom invalide côté base.')).toBeDefined()
    expect(api.countries.update).toHaveBeenCalledWith(1, { name: 'République française', isoCode: 'FR' })
    expect(screen.getByRole('dialog')).toBeDefined()
  })

  it('deletes after confirmation and reports IN_USE errors', async () => {
    api.countries.delete.mockRejectedValue(new Error(formatApiError('IN_USE', 'Ce pays est utilisé par 3 billets.')))
    renderPage()
    await screen.findByText('France')

    fireEvent.click(screen.getByRole('button', { name: 'Supprimer France' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Le pays « France » sera définitivement supprimé.')).toBeDefined()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))

    await waitFor(() => expect(api.countries.delete).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Ce pays est utilisé par 3 billets.')).toBeDefined()
    expect(api.countries.list).toHaveBeenCalledTimes(1)
  })

  it('shows a French error without crashing when the API is not implemented', async () => {
    api.currencies.list.mockRejectedValue(new Error(formatApiError('NOT_IMPLEMENTED', 'Canal currencies:list non implémenté')))
    renderPage(CurrenciesPage)

    expect(await screen.findByText(/Canal currencies:list non implémenté/)).toBeDefined()
    expect(screen.getByText('Aucune monnaie.')).toBeDefined()

    api.currencies.list.mockResolvedValue([{ id: 1, name: 'Euro', isoCode: 'EUR' }])
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByText('Euro')).toBeDefined()
  })
})
