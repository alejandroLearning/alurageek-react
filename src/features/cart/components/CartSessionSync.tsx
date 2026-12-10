import { useEffect } from 'react'
import { useSession } from '@/features/auth/hooks/useAuth'
import { useCartStore } from '../store/cartStore'

/**
 * Mantiene el carrito sincronizado con la sesión: lo carga al entrar y lo
 * limpia al salir. Vive en el layout para que el contador del header esté
 * listo en cualquier ruta.
 */
export default function CartSessionSync() {
  const { data: user, isPending } = useSession()
  const load = useCartStore((state) => state.load)
  const reset = useCartStore((state) => state.reset)
  const userId = user?.id ?? null

  useEffect(() => {
    if (isPending) return

    if (userId) {
      void load()
    } else {
      reset()
    }
  }, [isPending, load, reset, userId])

  return null
}
