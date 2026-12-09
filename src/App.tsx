import { Route, Routes } from 'react-router-dom'
import {
  AccountPage,
  GuestOnly,
  LoginPage,
  RegisterPage,
  RequireAuth,
} from '@/features/auth'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import MainLayout from '@/shared/components/layout/MainLayout'

/**
 * Mapa de rutas de la app.
 *
 * `/login` y `/register` son solo para invitados; `/cuenta` exige sesión.
 */
export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />

        <Route element={<GuestOnly />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="cuenta" element={<AccountPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
