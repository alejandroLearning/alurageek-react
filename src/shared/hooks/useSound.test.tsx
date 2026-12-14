import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useSound } from './useSound'

const play = vi.fn(async () => {})

afterEach(() => {
  vi.unstubAllGlobals()
  play.mockClear()
})

describe('useSound', () => {
  it('reproduce el mp3 de public/sound con el nombre indicado', () => {
    const created: string[] = []

    class FakeAudio {
      constructor(public src: string) {
        created.push(src)
      }

      play = play
    }

    vi.stubGlobal('Audio', FakeAudio)

    const { result } = renderHook(() => useSound())

    act(() => result.current.playSound('clean'))

    expect(created).toEqual(['/sound/clean.mp3'])
    expect(play).toHaveBeenCalledTimes(1)
  })
})
