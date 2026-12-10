import Swal from 'sweetalert2'

interface ErrorLabels {
  title: string
  accept: string
}

interface ConfirmLabels {
  title: string
  text: string
  confirm: string
  cancel: string
}

/** Aviso breve arriba a la derecha, sin bloquear la navegación. */
export function showCartToast(text: string) {
  return Swal.fire({
    toast: true,
    position: 'bottom-end',
    icon: 'success',
    title: text,
    showConfirmButton: false,
    timer: 1800,
    timerProgressBar: true,
  })
}

export function showCartError(text: string, labels: ErrorLabels) {
  return Swal.fire({
    title: labels.title,
    text,
    icon: 'error',
    confirmButtonText: labels.accept,
  })
}

export async function confirmClearCart(
  labels: ConfirmLabels,
): Promise<boolean> {
  const result = await Swal.fire({
    title: labels.title,
    text: labels.text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#b3244d',
    cancelButtonColor: '#6b7280',
    confirmButtonText: labels.confirm,
    cancelButtonText: labels.cancel,
  })

  return result.isConfirmed
}
