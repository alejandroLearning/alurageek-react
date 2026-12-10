import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AuthUserDto, UserRole } from '@shared/auth'
import { useSession } from '@/features/auth'
import PageLoader from '@/shared/components/PageLoader'
import { fetchUsers, updateUserRole } from '../api/adminApi'

const USERS_KEY = ['admin', 'users'] as const

const ROLE_OPTIONS: ReadonlyArray<{ value: UserRole; label: string }> = [
  { value: 'user', label: 'Cliente' },
  { value: 'admin', label: 'Administrador' },
  { value: 'superadmin', label: 'Superusuario' },
]

function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(
    new Date(isoDate),
  )
}

/**
 * Gestión de cuentas para superadmins.
 * La API impide degradar al último superadmin, aunque la UI falle.
 */
export default function AdminUsersPage() {
  const queryClient = useQueryClient()
  const { data: currentUser } = useSession()

  const usersQuery = useQuery({
    queryKey: USERS_KEY,
    queryFn: fetchUsers,
  })

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) =>
      updateUserRole(id, role),
    onSuccess: (updated) => {
      queryClient.setQueryData<AuthUserDto[]>(USERS_KEY, (users) =>
        users?.map((user) => (user.id === updated.id ? updated : user)),
      )
    },
  })

  async function saveRole(id: string, role: UserRole): Promise<boolean> {
    try {
      await roleMutation.mutateAsync({ id, role })
      return true
    } catch {
      return false
    }
  }

  return (
    <section className="admin-page" aria-labelledby="admin-users-title">
      <header className="admin-header">
        <h2 id="admin-users-title" className="admin-title">
          Usuarios
        </h2>
        <p className="admin-text">
          Cambia el rol de cada cuenta. La tienda siempre conserva al menos un
          superusuario.
        </p>
      </header>

      {usersQuery.isPending && <PageLoader label="Cargando usuarios…" />}

      {usersQuery.isError && (
        <p className="admin-error" role="alert">
          No se pudieron cargar los usuarios. Inténtalo de nuevo.
        </p>
      )}

      {usersQuery.data && (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Rol</th>
                <th scope="col">Miembro desde</th>
              </tr>
            </thead>
            <tbody>
              {usersQuery.data.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentUser?.id}
                  onSave={saveRole}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

interface UserRowProps {
  user: AuthUserDto
  isSelf: boolean
  onSave: (id: string, role: UserRole) => Promise<boolean>
}

type RowStatus = 'idle' | 'saving' | 'saved' | 'error'

function UserRow({ user, isSelf, onSave }: UserRowProps) {
  const [draft, setDraft] = useState<UserRole | null>(null)
  const [status, setStatus] = useState<RowStatus>('idle')

  // Mientras no se toque el selector, la fila sigue el rol del servidor.
  const role = draft ?? user.role
  const isSaving = status === 'saving'
  const canSave = !isSelf && !isSaving && draft !== null && draft !== user.role

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canSave) return

    setStatus('saving')
    const saved = await onSave(user.id, role)

    if (saved) setDraft(null)
    setStatus(saved ? 'saved' : 'error')
  }

  return (
    <tr>
      <td className="admin-table__email">
        {user.email}
        {isSelf && <span className="admin-badge">Tú</span>}
      </td>

      <td>
        <form className="admin-role-form" onSubmit={handleSubmit}>
          <select
            className="admin-role-select"
            aria-label={`Rol de ${user.email}`}
            value={role}
            onChange={(event) => {
              setDraft(event.target.value as UserRole)
              setStatus('idle')
            }}
            disabled={isSelf || isSaving}
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="admin-save-button"
            disabled={!canSave}
          >
            {isSaving ? 'Guardando…' : 'Guardar'}
          </button>

          {status === 'saved' && (
            <span className="admin-status admin-status--ok">Guardado</span>
          )}
          {status === 'error' && (
            <span className="admin-status admin-status--error">
              No se pudo guardar
            </span>
          )}
        </form>
      </td>

      <td>{formatDate(user.createdAt)}</td>
    </tr>
  )
}
