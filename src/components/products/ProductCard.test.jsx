import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ProductCard from './ProductCard'

const PRODUCT = {
  id: '1',
  productName: 'Robot',
  productPrice: 25,
  productUrl: 'https://example.com/robot.png',
}

describe('ProductCard', () => {
  it('muestra la imagen, el nombre y el precio', () => {
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={vi.fn()} />)

    expect(screen.getByAltText('Robot')).toHaveAttribute('src', PRODUCT.productUrl)
    expect(screen.getByText('Robot')).toBeInTheDocument()
    expect(screen.getByText('$25')).toBeInTheDocument()
  })

  it('avisa con el producto al editar', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(<ProductCard product={PRODUCT} onEdit={onEdit} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Update' }))

    expect(onEdit).toHaveBeenCalledWith(PRODUCT)
  })

  it('avisa con el id al eliminar', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(<ProductCard product={PRODUCT} onEdit={vi.fn()} onDelete={onDelete} />)

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(onDelete).toHaveBeenCalledWith('1')
  })
})
