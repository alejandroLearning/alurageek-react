import { Route, Routes } from 'react-router-dom'
import { AdminProductsPage, AdminUsersPage } from '@/features/admin'
import {
  AccountPage,
  GuestOnly,
  LoginPage,
  RegisterPage,
  RequireAuth,
  RequireRole,
  VerifyEmailPage,
} from '@/features/auth'
import { CartPage } from '@/features/cart'
import { OrderPage, OrdersPage } from '@/features/orders'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import PreferencesPage from '@/pages/PreferencesPage'
import MainLayout from '@/shared/components/layout/MainLayout'

/**
 * Mapa de rutas de la app.
 *
 * `/login` y `/register` son solo para invitados; `/cuenta` exige sesión;
 * `/admin` y `/admin/usuarios` exigen rol administrativo.
 */
export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="preferencias" element={<PreferencesPage />} />
        <Route path="verificar-email" element={<VerifyEmailPage />} />

        <Route element={<GuestOnly />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="cuenta" element={<AccountPage />} />
          <Route path="carrito" element={<CartPage />} />
          <Route path="pedidos" element={<OrdersPage />} />
          <Route path="pedido/:id" element={<OrderPage />} />
        </Route>

        <Route element={<RequireRole allow={['admin', 'superadmin']} />}>
          <Route path="admin" element={<AdminProductsPage />} />
        </Route>

        <Route element={<RequireRole allow={['superadmin']} />}>
          <Route path="admin/usuarios" element={<AdminUsersPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
