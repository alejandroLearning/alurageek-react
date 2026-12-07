// ALERTAS (SweetAlert2)
// Todos los mensajes emergentes están aquí, con el mismo texto que tenía tu app original.
// Así los componentes no se llenan de configuración de SweetAlert.

import Swal from 'sweetalert2'
import type { SweetAlertOptions } from 'sweetalert2'

export function showSuccess(text: string, options: SweetAlertOptions = {}) {
  return Swal.fire({ title: '¡Éxito!', text, icon: 'success', confirmButtonText: 'Aceptar', ...options })
}

export function showError(text: string) {
  return Swal.fire({ title: '¡Error!', text, icon: 'error', confirmButtonText: 'Aceptar' })
}

export function showDeleted() {
  return Swal.fire('¡Eliminado!', 'El producto ha sido eliminado con éxito.', 'success')
}

/** Pregunta si de verdad quiere borrar. Devuelve true (sí) o false (cancelar). */
export async function confirmDelete(): Promise<boolean> {
  const result = await Swal.fire({
    title: '¿Estás seguro?',
    text: '¡No podrás revertir esta acción!',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
  })
  return result.isConfirmed
}
