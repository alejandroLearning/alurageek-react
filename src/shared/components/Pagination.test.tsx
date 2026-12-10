import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Pagination from './Pagination'

describe('Pagination', () => {
  it('dibuja una página por cada bloque de items y marca la actual', () => {
    render(<Pagination totalItems={13} itemsPerPage={6} currentPage={1} onPageChange={vi.fn()} />)

    expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: '2' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: '3' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '4' })).not.toBeInTheDocument()
  })

  it('avisa la página elegida', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<Pagination totalItems={13} itemsPerPage={6} currentPage={1} onPageChange={onPageChange} />)

    await user.click(screen.getByRole('link', { name: '2' }))

    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('no permite retroceder antes de la primera página ni avanzar de la última', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    const { rerender } = render(
      <Pagination totalItems={13} itemsPerPage={6} currentPage={1} onPageChange={onPageChange} />,
    )
    await user.click(screen.getByRole('link', { name: 'Página anterior' }))
    expect(onPageChange).not.toHaveBeenCalled()

    rerender(<Pagination totalItems={13} itemsPerPage={6} currentPage={3} onPageChange={onPageChange} />)
    await user.click(screen.getByRole('link', { name: 'Página siguiente' }))
    expect(onPageChange).not.toHaveBeenCalled()
  })
})
