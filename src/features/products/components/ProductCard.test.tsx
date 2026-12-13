import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ProductCard from './ProductCard'

const PRODUCT = {
  id: '1',
  name: 'Robot',
  priceCents: 2500,
  imageUrl: 'https://example.com/robot.png',
  stock: 4,
}

describe('ProductCard', () => {
  it('muestra la imagen, el nombre y el precio', () => {
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={vi.fn()} />)

    expect(screen.getByAltText('Robot')).toHaveAttribute('src', PRODUCT.imageUrl)
    expect(screen.getByText('Robot')).toHaveAttribute('title', 'Robot')
    // Intl usa un espacio duro entre el número y la moneda en español.
    expect(screen.getByText(/25,00\s*US\$/)).toBeInTheDocument()
  })

  it('avisa con el producto al editar', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(<ProductCard product={PRODUCT} onEdit={onEdit} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Editar' }))

    expect(onEdit).toHaveBeenCalledWith(PRODUCT)
  })

  it('avisa con el id al eliminar', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={onDelete} />)

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(onDelete).toHaveBeenCalledWith('1')
  })

  it('abre la imagen ampliada al hacer clic en la imagen', async () => {
    const user = userEvent.setup()
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Ampliar imagen de Robot' }))

    const dialog = screen.getByRole('dialog', { name: 'Imagen de Robot' })
    expect(within(dialog).getByAltText('Robot')).toHaveAttribute('src', PRODUCT.imageUrl)
    expect(screen.getByRole('button', { name: 'Cerrar imagen ampliada' })).toBeInTheDocument()
  })

  it('cierra la imagen ampliada con el botón de cerrar y restaura el scroll', async () => {
    const user = userEvent.setup()
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Ampliar imagen de Robot' }))
    expect(document.body.style.overflow).toBe('hidden')

    await user.click(screen.getByRole('button', { name: 'Cerrar imagen ampliada' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })

  it('cierra la imagen ampliada con Escape', async () => {
    const user = userEvent.setup()
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Ampliar imagen de Robot' }))
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('avisa con el producto al añadirlo al carrito', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<ProductCard product={PRODUCT} onAdd={onAdd} />)

    await user.click(
      screen.getByRole('button', { name: 'Añadir Robot al carrito' }),
    )

    expect(onAdd).toHaveBeenCalledWith(PRODUCT)
  })

  it('muestra el stock y lo resalta cuando quedan pocas unidades', () => {
    const { rerender } = render(
      <ProductCard product={{ ...PRODUCT, stock: 3 }} />,
    )

    expect(screen.getByText('En stock: 3')).toHaveClass(
      'product-stock__value--low',
    )

    rerender(<ProductCard product={{ ...PRODUCT, stock: 8 }} />)

    expect(screen.getByText('En stock: 8')).not.toHaveClass(
      'product-stock__value--low',
    )
  })

  it('oculta el stock cuando el rol no puede verlo', () => {
    render(<ProductCard product={PRODUCT} showStock={false} />)

    expect(screen.queryByText('En stock: 4')).not.toBeInTheDocument()
  })

  it('avisa del cambio de stock con los botones + y -', async () => {
    const user = userEvent.setup()
    const onStockChange = vi.fn()
    render(
      <ProductCard product={PRODUCT} onStockChange={onStockChange} />,
    )

    await user.click(
      screen.getByRole('button', { name: 'Reducir el stock de Robot' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Aumentar el stock de Robot' }),
    )

    expect(onStockChange).toHaveBeenNthCalledWith(1, PRODUCT, -1)
    expect(onStockChange).toHaveBeenNthCalledWith(2, PRODUCT, 1)
  })

  it('deshabilita el botón de restar cuando no hay stock', () => {
    render(
      <ProductCard
        product={{ ...PRODUCT, stock: 0 }}
        onStockChange={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Reducir el stock de Robot' }),
    ).toBeDisabled()
  })

  it('deshabilita los botones mientras se guarda el stock', async () => {
    const user = userEvent.setup()
    let resolveRequest: (() => void) | undefined
    const onStockChange = vi.fn(
      () => new Promise<void>((resolve) => {
        resolveRequest = resolve
      }),
    )
    render(
      <ProductCard product={PRODUCT} onStockChange={onStockChange} />,
    )

    const increase = screen.getByRole('button', {
      name: 'Aumentar el stock de Robot',
    })
    await user.click(increase)

    expect(increase).toBeDisabled()

    resolveRequest?.()
    await waitFor(() => expect(increase).toBeEnabled())
  })

  it('cierra la imagen ampliada al hacer clic en el fondo', async () => {
    const user = userEvent.setup()
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Ampliar imagen de Robot' }))

    fireEvent.click(screen.getByRole('dialog'))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
