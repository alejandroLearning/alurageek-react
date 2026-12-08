import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Estilos globales, en el mismo orden en que estaban en tu index.html original.
import './styles/reset.css'
import './styles/title.css'
import './styles/sheetStyles.css'
import './styles/modal.css'
import './styles/lightbox.css'
import './styles/speaker.css'
import './styles/app.css'

import App from './App'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('No se encontró el elemento #root')

// Dibuja toda la aplicación React dentro del <div id="root"> de index.html.
createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
