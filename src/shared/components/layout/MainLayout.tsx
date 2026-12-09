import { Outlet } from 'react-router-dom'
import Footer from './Footer'
import Header from './Header'

/** Estructura común: header arriba, contenido en medio y footer abajo. */
export default function MainLayout() {
  return (
    <>
      <Header />
      <main className="main">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
