import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/test/renderWithProviders'
import RadioPlayer from './RadioPlayer'

const radio = vi.hoisted(() => ({
  toggle: vi.fn(),
  setVolume: vi.fn(),
  state: {
    status: 'idle' as 'idle' | 'loading' | 'playing' | 'error',
    volume: 0.6,
    station: {
      id: 'k-dst',
      name: 'K-DST',
      subtitle: 'GTA San Andreas',
      streamUrl: 'https://stream.zeno.fm/tk2wnlyanpstv',
      sourceUrl: 'https://zeno.fm/radio/k-dst-gta-san-andreas/',
    },
  },
}))

vi.mock('@/shared/radio/useRadio', () => ({
  useRadio: () => ({
    ...radio.state,
    play: vi.fn(),
    pause: vi.fn(),
    toggle: radio.toggle,
    setVolume: radio.setVolume,
  }),
}))

beforeEach(() => {
  radio.state.status = 'idle'
  radio.state.volume = 0.6
  radio.toggle.mockClear()
  radio.setVolume.mockClear()
})

describe('RadioPlayer', () => {
  it('empieza en pausa y reproduce al pulsar el botón', async () => {
    const userEventApi = userEvent.setup()
    renderWithProviders(<RadioPlayer />)

    const play = screen.getByRole('button', { name: 'Reproducir K-DST' })
    expect(play).toBeInTheDocument()

    await userEventApi.click(play)

    expect(radio.toggle).toHaveBeenCalledTimes(1)
  })

  it('cuando suena ofrece pausar', async () => {
    radio.state.status = 'playing'
    const userEventApi = userEvent.setup()
    renderWithProviders(<RadioPlayer />)

    await userEventApi.click(
      screen.getByRole('button', { name: 'Pausar K-DST' }),
    )

    expect(radio.toggle).toHaveBeenCalledTimes(1)
  })

  it('abre el panel con la emisora, el estado y el enlace a Zeno', async () => {
    radio.state.status = 'playing'
    radio.state.volume = 0.3
    const userEventApi = userEvent.setup()
    renderWithProviders(<RadioPlayer />)

    expect(screen.queryByRole('group')).not.toBeInTheDocument()

    await userEventApi.click(
      screen.getByRole('button', { name: 'Ajustes de la radio K-DST' }),
    )

    expect(screen.getByRole('group', { name: 'Radio K-DST' })).toBeInTheDocument()
    expect(screen.getByText('GTA San Andreas')).toBeInTheDocument()
    expect(screen.getByText('En directo')).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'Volumen' })).toHaveValue('30')
    expect(
      screen.getByRole('link', { name: 'Ver la emisora en Zeno.FM' }),
    ).toHaveAttribute('href', 'https://zeno.fm/radio/k-dst-gta-san-andreas/')
  })

  it('cambia el volumen desde el panel', async () => {
    const userEventApi = userEvent.setup()
    renderWithProviders(<RadioPlayer />)

    await userEventApi.click(
      screen.getByRole('button', { name: 'Ajustes de la radio K-DST' }),
    )
    fireEvent.change(screen.getByRole('slider', { name: 'Volumen' }), {
      target: { value: '30' },
    })

    expect(radio.setVolume).toHaveBeenCalledWith(0.3)
  })

  it('muestra el error y permite reintentar', async () => {
    radio.state.status = 'error'
    const userEventApi = userEvent.setup()
    renderWithProviders(<RadioPlayer />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo conectar con la emisora',
    )

    await userEventApi.click(
      screen.getByRole('button', { name: 'Ajustes de la radio K-DST' }),
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(radio.toggle).toHaveBeenCalledTimes(1)
  })

  it('cierra el panel con Escape y devuelve el foco', async () => {
    const userEventApi = userEvent.setup()
    renderWithProviders(<RadioPlayer />)

    const trigger = screen.getByRole('button', {
      name: 'Ajustes de la radio K-DST',
    })
    await userEventApi.click(trigger)
    expect(screen.getByRole('group')).toBeInTheDocument()

    await userEventApi.keyboard('{Escape}')

    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('cierra el panel al hacer clic fuera', async () => {
    const userEventApi = userEvent.setup()
    renderWithProviders(<RadioPlayer />)

    await userEventApi.click(
      screen.getByRole('button', { name: 'Ajustes de la radio K-DST' }),
    )
    expect(screen.getByRole('group')).toBeInTheDocument()

    await userEventApi.click(document.body)

    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })
})
