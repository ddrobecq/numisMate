import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import BanknoteFormDialog from './BanknoteFormDialog'
import { BANKNOTE, COUNTRIES, CURRENCIES, mockApi } from './testUtils'

function renderForm(props: Partial<Parameters<typeof BanknoteFormDialog>[0]> = {}) {
  const onSaved = vi.fn()
  const onClose = vi.fn()
  render(
    <BanknoteFormDialog
      banknote={null}
      countries={COUNTRIES}
      currencies={CURRENCIES}
      onClose={onClose}
      onSaved={onSaved}
      {...props}
    />
  )
  return { onSaved, onClose }
}

function pickOption(label: string, option: string) {
  const input = screen.getByRole('combobox', { name: label })
  fireEvent.mouseDown(input)
  fireEvent.change(input, { target: { value: option.slice(0, 3) } })
  fireEvent.click(screen.getByRole('option', { name: new RegExp(option) }))
}

describe('BanknoteFormDialog', () => {
  let api: ReturnType<typeof mockApi>

  beforeEach(() => {
    api = mockApi()
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => vi.restoreAllMocks())

  it('shows required field errors and does not call the API', async () => {
    renderForm()
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('Le pays est obligatoire')).toBeDefined()
    expect(screen.getByText('La monnaie est obligatoire')).toBeDefined()
    expect(screen.getByText('La valeur faciale est obligatoire')).toBeDefined()
    expect(api.banknotes.create).not.toHaveBeenCalled()
  })

  it('creates a banknote with parsed values and the chosen photo', async () => {
    const { onSaved } = renderForm()
    pickOption('Pays', 'Sénégal')
    pickOption('Monnaie', 'Francs CFA')
    fireEvent.change(screen.getByRole('textbox', { name: /Valeur faciale/ }), { target: { value: '10 000,5' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Année d’émission' }), { target: { value: '2003' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Notes' }), { target: { value: '  ' } })

    const file = new File([new Uint8Array([7, 8])], 'recto.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Choisir la photo recto'), { target: { files: [file] } })
    expect(screen.getByAltText('Aperçu recto').getAttribute('src')).toBe('blob:preview')

    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(BANKNOTE))
    const [input, images] = api.banknotes.create.mock.calls[0] ?? []
    expect(input).toMatchObject({ countryId: 2, currencyId: 10, faceValue: 10000.5, issueYear: 2003, notes: null })
    expect(Array.from(images.front as Uint8Array)).toEqual([7, 8])
    expect(images).not.toHaveProperty('back')
  })

  it('rejects non JPEG/PNG files', () => {
    renderForm()
    const file = new File(['x'], 'scan.gif', { type: 'image/gif' })
    fireEvent.change(screen.getByLabelText('Choisir la photo verso'), { target: { files: [file] } })
    expect(screen.getByRole('alert').textContent).toMatch(/JPEG ou PNG/)
  })

  it('updates an existing banknote, deletes a removed photo and shows server errors', async () => {
    api.banknotes.update.mockRejectedValueOnce(new Error('[VALIDATION] Pays introuvable'))
    const { onSaved } = renderForm({ banknote: BANKNOTE })

    expect(screen.getByRole('heading', { name: 'Modifier le billet' })).toBeDefined()
    expect((screen.getByRole('textbox', { name: /Valeur faciale/ }) as HTMLInputElement).value).toBe('10000')
    fireEvent.click(screen.getByRole('button', { name: 'Retirer la photo recto' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('Pays introuvable')).toBeDefined()
    expect(onSaved).not.toHaveBeenCalled()
    expect(api.banknotes.update).toHaveBeenCalledWith(100, expect.objectContaining({ faceValue: 10000 }), { front: null })

    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
  })

  it('cancels without saving', () => {
    const { onClose } = renderForm()
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Annuler' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
