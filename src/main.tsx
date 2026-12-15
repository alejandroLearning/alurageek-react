import { StrictMode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

// Estilos globales, en el mismo orden en que estaban en tu index.html original.
import './styles/reset.css'
import './styles/title.css'
import './styles/sheetStyles.css'
import './styles/modal.css'
import './styles/lightbox.css'
import './styles/radio.css'
import './styles/app.css'
import './styles/auth.css'
import './styles/admin.css'
import './styles/preferences.css'
import './styles/home.css'
import './styles/cart.css'
import './styles/orders.css'
// Capa final: tokens, superficies y estados compartidos por todas las pantallas.
import './styles/polish.css'

import App from './App'
import { queryClient } from './shared/lib/queryClient'
import { I18nProvider } from './shared/i18n'
import { PreferencesProvider } from './shared/preferences'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('No se encontró el elemento #root')

// Dibuja toda la aplicación React dentro del <div id="root"> de index.html.
createRoot(rootElement).render(
  <StrictMode>
    <I18nProvider>
      <PreferencesProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </QueryClientProvider>
      </PreferencesProvider>
    </I18nProvider>
  </StrictMode>,
)
