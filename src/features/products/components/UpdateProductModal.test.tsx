import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '@/shared/i18n'
import type { Product } from '../types'
import UpdateProductModal from './UpdateProductModal'
import { confirmDiscard } from '../lib/alerts'

vi.mock('../lib/alerts', () => ({
  showError: vi.fn(),
  confirmDiscard: vi.fn(),
}))

const PRODUCT: Product = {
  id: '1',
  name: 'Robot explorador',
  priceCents: 2599,
  imageUrl: 'https://example.com/robot.png',
  stock: 4,
}

function renderModal(overrides: Partial<Parameters<typeof UpdateProductModal>[0]> = {}) {
  const onClose = vi.fn()
  const onSubmit = vi.fn(async () => true)

  render(
    <I18nProvider>
      <UpdateProductModal
        product={PRODUCT}
        onClose={onClose}
        onSubmit={onSubmit}
        {...overrides}
      />
    </I18nProvider>,
  )

  return { onClose, onSubmit }
}

beforeEach(() => {
  vi.mocked(confirmDiscard).mockReset()
})

describe('UpdateProductModal', () => {
  it('abre con los datos del producto y su vista previa', () => {
    renderModal()

    expect(
      screen.getByRole('dialog', { name: 'ACTUALIZAR PRODUCTO' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre del producto:')).toHaveValue(
      'Robot explorador',
    )
    expect(screen.getByLabelText('Precio:')).toHaveValue(25.99)
    expect(screen.getByLabelText('URL de la imagen:')).toHaveValue(
      PRODUCT.imageUrl,
    )
    // Intl usa un espacio duro entre el número y la moneda en español.
    expect(screen.getByText(/25,99\s*US\$/)).toBeInTheDocument()
  })

  it('cierra directo cuando no hay cambios', async () => {
    const user = userEvent.setup()
    const { onClose } = renderModal()

    await user.click(screen.getByRole('button', { name: 'Cerrar' }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(confirmDiscard).not.toHaveBeenCalled()
  })

  it('pide confirmación antes de descartar cambios', async () => {
    const user = userEvent.setup()
    const { onClose } = renderModal()
    vi.mocked(confirmDiscard).mockResolvedValueOnce(false)

    await user.type(screen.getByLabelText('Nombre del producto:'), ' X')
    await user.keyboard('{Escape}')

    await waitFor(() => expect(confirmDiscard).toHaveBeenCalledTimes(1))
    expect(onClose).not.toHaveBeenCalled()

    vi.mocked(confirmDiscard).mockResolvedValueOnce(true)
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  it('envía los valores recortados y cierra si se guardó', async () => {
    const user = userEvent.setup()
    const { onClose, onSubmit } = renderModal()

    const nameInput = screen.getByLabelText('Nombre del producto:')
    await user.clear(nameInput)
    await user.type(nameInput, '  Robot nuevo  ')

    const priceInput = screen.getByLabelText('Precio:')
    await user.clear(priceInput)
    await user.type(priceInput, '30.5')

    await user.click(screen.getByRole('button', { name: 'Actualizar' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith('1', {
        name: 'Robot nuevo',
        priceCents: 3050,
        imageUrl: PRODUCT.imageUrl,
      }),
    )
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
