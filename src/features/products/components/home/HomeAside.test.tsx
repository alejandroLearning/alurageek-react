import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/test/renderWithProviders'
import type { Product } from '../../types'
import HomeAside from './HomeAside'

const product: Product = {
  id: '1',
  name: 'Robot explorador',
  priceCents: 2599,
  imageUrl: 'https://example.com/robot.png',
  stock: 4,
}

describe('HomeAside', () => {
  it('recomienda un producto y lo añade al carrito', async () => {
    const onAdd = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(
      <HomeAside products={[product]} seed={0} onAdd={onAdd} />,
    )

    expect(screen.getByText('Robot explorador')).toBeInTheDocument()
    expect(screen.getByText('Pago seguro con Stripe')).toBeInTheDocument()
    expect(screen.getByText('Pedidos con seguimiento')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Añadir Robot explorador al carrito' }),
    )

    expect(onAdd).toHaveBeenCalledWith(product)
  })

  it('sin productos solo muestra las ventajas de compra', () => {
    renderWithProviders(<HomeAside products={[]} seed={0} onAdd={vi.fn()} />)

    expect(
      screen.queryByRole('heading', { name: 'Producto sorpresa' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Envíos y compras' }),
    ).toBeInTheDocument()
  })
})
