// ALERTAS (SweetAlert2)
// Todos los mensajes emergentes están aquí, con el mismo texto que tenía tu app original.
// Así los componentes no se llenan de configuración de SweetAlert.

import Swal from 'sweetalert2'
import type { SweetAlertOptions } from 'sweetalert2'

/** Textos traducidos que puede pasar la capa que conoce el idioma. */
export interface AlertLabels {
  title: string
  accept: string
}

export interface ConfirmLabels {
  title: string
  text: string
  confirm: string
  cancel: string
}

export function showSuccess(text: string, options: SweetAlertOptions = {}) {
  return Swal.fire({
    title: '¡Éxito!',
    text,
    icon: 'success',
    confirmButtonText: 'Aceptar',
    ...options,
  })
}

export function showError(text: string, labels?: AlertLabels) {
  return Swal.fire({
    title: labels?.title ?? '¡Error!',
    text,
    icon: 'error',
    confirmButtonText: labels?.accept ?? 'Aceptar',
  })
}

export function showDeleted(
  labels?: AlertLabels,
  text = 'El producto ha sido eliminado con éxito.',
) {
  return Swal.fire({
    title: labels?.title ?? '¡Eliminado!',
    text,
    icon: 'success',
    confirmButtonText: labels?.accept ?? 'Aceptar',
  })
}

/** Pregunta si de verdad quiere borrar. Devuelve true (sí) o false (cancelar). */
export async function confirmDelete(labels?: ConfirmLabels): Promise<boolean> {
  const result = await Swal.fire({
    title: labels?.title ?? '¿Estás seguro?',
    text: labels?.text ?? '¡No podrás revertir esta acción!',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: labels?.confirm ?? 'Sí, eliminar',
    cancelButtonText: labels?.cancel ?? 'Cancelar',
    reverseButtons: true,
  })
  return result.isConfirmed
}

/** Confirma que se pueden perder los cambios sin guardar del formulario. */
export async function confirmDiscard(labels: ConfirmLabels): Promise<boolean> {
  const result = await Swal.fire({
    title: labels.title,
    text: labels.text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: labels.confirm,
    cancelButtonText: labels.cancel,
    reverseButtons: true,
  })
  return result.isConfirmed
}
