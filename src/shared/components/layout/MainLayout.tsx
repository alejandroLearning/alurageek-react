import { Outlet } from 'react-router-dom'
import { CartSessionSync } from '@/features/cart'
import Footer from './Footer'
import Header from './Header'

/** Estructura común: header arriba, contenido en medio y footer abajo. */
export default function MainLayout() {
  return (
    <>
      <CartSessionSync />
      <Header />
      <main className="main">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
