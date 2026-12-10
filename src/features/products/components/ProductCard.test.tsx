import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ProductCard from './ProductCard'

const PRODUCT = {
  id: '1',
  name: 'Robot',
  priceCents: 2500,
  imageUrl: 'https://example.com/robot.png',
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

  it('cierra la imagen ampliada al hacer clic en el fondo', async () => {
    const user = userEvent.setup()
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Ampliar imagen de Robot' }))

    fireEvent.click(screen.getByRole('dialog'))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
