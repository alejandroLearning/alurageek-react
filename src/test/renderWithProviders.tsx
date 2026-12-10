import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { MemoryRouterProps } from 'react-router-dom'
import { I18nProvider } from '@/shared/i18n'
import { PreferencesProvider } from '@/shared/preferences'

interface RenderOptions {
  initialEntries?: MemoryRouterProps['initialEntries']
}

/**
 * Renderiza con una caché de TanStack Query limpia y un router en memoria.
 * `ui` debe incluir sus propias <Routes> cuando la prueba navegue.
 */
export function renderWithProviders(
  ui: ReactElement,
  { initialEntries = ['/'] }: RenderOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <I18nProvider>
      <PreferencesProvider>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </QueryClientProvider>
      </PreferencesProvider>
    </I18nProvider>,
  )
}
