import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import NotificationProvider from '../components/NotificationProvider'
import BanknotesPage from './BanknotesPage'
import { mockApi, SUMMARIES } from '../features/banknotes/testUtils'
import { VIEW_MODE_STORAGE_KEY } from '../features/banknotes/viewMode'

function renderPage() {
  return render(
    <NotificationProvider>
      <BanknotesPage />
    </NotificationProvider>
  )
}

describe('BanknotesPage', () => {
  let api: ReturnType<typeof mockApi>

  beforeEach(() => {
    api = mockApi()
    localStorage.clear()
  })

  it('lists banknotes with formatted face values and the result count', async () => {
    renderPage()
    const table = await screen.findByRole('table', { name: 'Liste des billets' })
    expect(within(table).getByText('10 000 Francs CFA (XOF)')).toBeDefined()
    expect(within(table).getByText('0,5 Euro (EUR)')).toBeDefined()
    expect(within(table).getByText('Très très beau (VF)')).toBeDefined()
    expect(screen.getByTestId('result-count').textContent).toBe('2 billets')
    expect(api.banknotes.list).toHaveBeenCalledWith({})
  })

  it('shows API errors such as NOT_IMPLEMENTED', async () => {
    api.banknotes.list.mockRejectedValue(new Error('[NOT_IMPLEMENTED] Fonction pas encore disponible'))
    renderPage()
    expect(await screen.findByText(/Fonction pas encore disponible/)).toBeDefined()
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeDefined()
  })

  it('debounces the text search and resets the filters', async () => {
    renderPage()
    await screen.findByRole('table')
    fireEvent.change(screen.getByRole('textbox', { name: 'Rechercher' }), { target: { value: 'lion' } })
    expect(api.banknotes.list).not.toHaveBeenCalledWith({ text: 'lion' })
    await waitFor(() => expect(api.banknotes.list).toHaveBeenCalledWith({ text: 'lion' }))

    fireEvent.change(screen.getByRole('textbox', { name: 'Année de' }), { target: { value: '1990' } })
    await waitFor(() => expect(api.banknotes.list).toHaveBeenLastCalledWith({ text: 'lion', yearFrom: 1990 }))

    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))
    await waitFor(() => expect(api.banknotes.list).toHaveBeenLastCalledWith({}))
  })

  it('switches to the gallery and remembers the choice', async () => {
    renderPage()
    await screen.findByRole('table')
    fireEvent.click(screen.getByRole('button', { name: 'Galerie' }))
    const gallery = screen.getByRole('list', { name: 'Galerie des billets' })
    expect(within(gallery).getAllByRole('listitem')).toHaveLength(SUMMARIES.length)
    // No front image for the second banknote: placeholder instead of <img>.
    expect(within(gallery).getByText('Pas de photo')).toBeDefined()
    expect(localStorage.getItem(VIEW_MODE_STORAGE_KEY)).toBe('gallery')
  })

  it('opens the detail and deletes after confirmation', async () => {
    renderPage()
    fireEvent.click(await screen.findByText('10 000 Francs CFA (XOF)'))

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Portrait de femme')).toBeDefined()
    expect(within(dialog).getByText('155 × 77 mm')).toBeDefined()
    expect(api.banknotes.get).toHaveBeenCalledWith(100)

    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
    const confirm = await screen.findByRole('dialog', { name: 'Supprimer ce billet ?' })
    fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' }))

    await waitFor(() => expect(api.banknotes.delete).toHaveBeenCalledWith(100))
    expect(await screen.findByText('Billet supprimé')).toBeDefined()
    await waitFor(() => expect(api.banknotes.list).toHaveBeenCalledTimes(2))
  })

  it('opens the creation form', async () => {
    renderPage()
    await screen.findByRole('table')
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un billet' }))
    expect(await screen.findByRole('heading', { name: 'Ajouter un billet' })).toBeDefined()
  })

  it('selects banknotes and prints their labels', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    renderPage()
    await screen.findByRole('table')
    expect(screen.queryByText(/sélectionné/)).toBeNull()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Sélectionner Sénégal 10 000 Francs CFA (XOF)' }))
    expect(screen.getByText('1 billet sélectionné')).toBeDefined()
    // The checkbox does not open the detail dialog.
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Imprimer les cartouches' }))
    const dialog = await screen.findByRole('dialog', { name: 'Aperçu des cartouches' })
    await waitFor(() => expect(within(dialog).getByText('Sénégal')).toBeDefined())
    expect(api.banknotes.get).toHaveBeenCalledWith(100)
    expect(within(dialog).getByText('Francs CFA (XOF)')).toBeDefined()
    expect(within(dialog).getByText('155 x 77')).toBeDefined()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Imprimer' }))
    expect(print).toHaveBeenCalledOnce()
    print.mockRestore()
  })

  it('selects and deselects all displayed banknotes', async () => {
    renderPage()
    await screen.findByRole('table')
    const all = screen.getByRole('checkbox', { name: 'Sélectionner tous les billets affichés' })
    fireEvent.click(all)
    expect(screen.getByText('2 billets sélectionnés')).toBeDefined()
    fireEvent.click(all)
    expect(screen.queryByText(/sélectionnés?$/)).toBeNull()
  })

  it('keeps the selection in the gallery', async () => {
    renderPage()
    await screen.findByRole('table')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sélectionner France 0,5 Euro (EUR)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Galerie' }))
    const gallery = screen.getByRole('list', { name: 'Galerie des billets' })
    expect((within(gallery).getByRole('checkbox', { name: 'Sélectionner France 0,5 Euro (EUR)' }) as HTMLInputElement).checked).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Désélectionner' }))
    expect(screen.queryByText(/sélectionné/)).toBeNull()
  })
})
