import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ProductForm from './ProductForm'

type User = ReturnType<typeof userEvent.setup>

async function fillValidForm(user: User) {
  await user.type(screen.getByLabelText('Nombre del producto'), 'Robot')
  await user.type(screen.getByLabelText('Precio del producto'), '25')
  await user.type(screen.getByLabelText('Cantidad en stock'), '7')
  await user.type(screen.getByLabelText('URL de la imagen'), 'https://example.com/a.png')
}

describe('ProductForm', () => {
  it('mantiene deshabilitado el botón hasta que el formulario es válido', async () => {
    const user = userEvent.setup()
    render(<ProductForm onSubmit={vi.fn()} playSound={vi.fn()} />)

    const submit = screen.getByRole('button', { name: 'Enviar producto' })
    expect(submit).toBeDisabled()

    await fillValidForm(user)

    expect(submit).toBeEnabled()
  })

  it('exige indicar cuántas unidades se agregan', async () => {
    const user = userEvent.setup()
    render(<ProductForm onSubmit={vi.fn()} playSound={vi.fn()} />)

    await user.type(screen.getByLabelText('Nombre del producto'), 'Robot')
    await user.type(screen.getByLabelText('Precio del producto'), '25')
    await user.type(screen.getByLabelText('URL de la imagen'), 'https://example.com/a.png')

    expect(
      screen.getByRole('button', { name: 'Enviar producto' }),
    ).toBeDisabled()

    await user.type(screen.getByLabelText('Cantidad en stock'), '4')

    expect(
      screen.getByRole('button', { name: 'Enviar producto' }),
    ).toBeEnabled()
  })

  it('mantiene deshabilitado Limpiar y no suena si no hay datos', async () => {
    const user = userEvent.setup()
    const playSound = vi.fn()
    render(<ProductForm onSubmit={vi.fn()} playSound={playSound} />)

    const clean = screen.getByRole('button', { name: 'Limpiar formulario' })
    expect(clean).toBeDisabled()

    await user.click(clean)
    expect(playSound).not.toHaveBeenCalled()
  })

  it('habilita Limpiar en cuanto se escribe un carácter', async () => {
    const user = userEvent.setup()
    render(<ProductForm onSubmit={vi.fn()} playSound={vi.fn()} />)

    const clean = screen.getByRole('button', { name: 'Limpiar formulario' })
    expect(clean).toBeDisabled()

    await user.type(screen.getByLabelText('Nombre del producto'), 'R')

    expect(clean).toBeEnabled()
  })

  it('marca el campo como inválido mientras el texto no cumple la regla', async () => {
    const user = userEvent.setup()
    render(<ProductForm onSubmit={vi.fn()} playSound={vi.fn()} />)

    const nameInput = screen.getByLabelText('Nombre del producto')
    await user.type(nameInput, 'ab')

    expect(nameInput).toHaveAttribute('aria-invalid', 'true')
  })

  it('envía los datos transformados y limpia el formulario si se guarda', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(true)
    render(<ProductForm onSubmit={onSubmit} playSound={vi.fn()} />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Enviar producto' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'Robot',
        priceCents: 2500,
        imageUrl: 'https://example.com/a.png',
        stock: 7,
      }),
    )

    await waitFor(() => expect(screen.getByLabelText('Nombre del producto')).toHaveValue(''))
    expect(screen.getByLabelText('Precio del producto')).toHaveValue('')
    expect(screen.getByLabelText('Cantidad en stock')).toHaveValue('')
    expect(screen.getByLabelText('URL de la imagen')).toHaveValue('')
  })

  it('no limpia el formulario si el guardado falla', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(false)
    render(<ProductForm onSubmit={onSubmit} playSound={vi.fn()} />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Enviar producto' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(screen.getByLabelText('Nombre del producto')).toHaveValue('Robot')
  })

  it('el botón Limpiar vacía los campos y reproduce el sonido', async () => {
    const user = userEvent.setup()
    const playSound = vi.fn()
    render(<ProductForm onSubmit={vi.fn()} playSound={playSound} />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: 'Limpiar formulario' }))

    expect(playSound).toHaveBeenCalledWith('clean')
    expect(screen.getByLabelText('Nombre del producto')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Limpiar formulario' })).toBeDisabled()
  })
})
