import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Estilos globales, en el mismo orden en que estaban en tu index.html original.
import './styles/reset.css'
import './styles/title.css'
import './styles/sheetStyles.css'
import './styles/modal.css'
import './styles/speaker.css'
import './styles/app.css'

import App from './App.jsx'

// Busca el <div id="root"> de index.html y dibuja ahí toda la aplicación React.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
