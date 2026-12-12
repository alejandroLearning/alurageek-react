import { Outlet, useLocation } from 'react-router-dom'
import { CartSessionSync } from '@/features/cart'
import Footer from './Footer'
import Header from './Header'

/**
 * Estructura común: header arriba, contenido en medio y footer abajo.
 *
 * Solo `/admin` (productos) conserva el layout de dos columnas; el resto de
 * rutas usa el ancho completo. Antes esa regla vivía en `.main` y desplazaba
 * a la derecha el login, la portada y las demás páginas.
 */
export default function MainLayout() {
  const { pathname } = useLocation()
  const isAdminProducts = pathname === '/admin'

  return (
    <>
      <CartSessionSync />
      <Header />
      <main className={isAdminProducts ? 'main main--admin-products' : 'main'}>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
