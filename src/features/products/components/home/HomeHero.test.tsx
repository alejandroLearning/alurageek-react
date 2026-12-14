import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/test/renderWithProviders'
import type { Product } from '../../types'
import HomeHero from './HomeHero'

const product: Product = {
  id: '1',
  name: 'Robot explorador',
  priceCents: 2599,
  imageUrl: 'https://example.com/robot.png',
  stock: 4,
}

describe('HomeHero', () => {
  it('muestra el destacado y añade al carrito', async () => {
    const onAdd = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<HomeHero product={product} onAdd={onAdd} />)

    expect(
      screen.getByRole('heading', { name: 'Robot explorador' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver catálogo' })).toHaveAttribute(
      'href',
      '#catalogo',
    )

    await user.click(
      screen.getByRole('button', { name: 'Añadir Robot explorador al carrito' }),
    )

    expect(onAdd).toHaveBeenCalledWith(product)
  })

  it('abre la imagen en el visor y la cierra con Escape', async () => {
    const user = userEvent.setup()
    renderWithProviders(<HomeHero product={product} onAdd={vi.fn()} />)

    await user.click(
      screen.getByRole('button', { name: 'Ampliar imagen de Robot explorador' }),
    )

    expect(
      screen.getByRole('dialog', { name: 'Imagen de Robot explorador' }),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
