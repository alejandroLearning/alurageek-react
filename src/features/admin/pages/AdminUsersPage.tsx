import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AuthUserDto, UserRole } from '@shared/auth'
import { useSession } from '@/features/auth'
import PageLoader from '@/shared/components/PageLoader'
import { useI18n } from '@/shared/i18n'
import type { TranslationKey } from '@/shared/i18n'
import { fetchUsers, updateUserRole } from '../api/adminApi'

const USERS_KEY = ['admin', 'users'] as const

const ROLE_KEYS: Record<UserRole, TranslationKey> = {
  user: 'roles.user',
  admin: 'roles.admin',
  superadmin: 'roles.superadmin',
}

const ROLE_ORDER: ReadonlyArray<UserRole> = ['user', 'admin', 'superadmin']

/**
 * Gestión de cuentas para superadmins.
 * La API impide degradar al último superadmin, aunque la UI falle.
 */
export default function AdminUsersPage() {
  const queryClient = useQueryClient()
  const { data: currentUser } = useSession()
  const { t } = useI18n()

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
          {t('adminUsers.title')}
        </h2>
        <p className="admin-text">{t('adminUsers.text')}</p>
      </header>

      {usersQuery.isPending && <PageLoader label={t('adminUsers.loading')} />}

      {usersQuery.isError && (
        <p className="admin-error" role="alert">
          {t('adminUsers.loadError')}
        </p>
      )}

      {usersQuery.data && (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">{t('common.email')}</th>
                <th scope="col">{t('common.role')}</th>
                <th scope="col">{t('common.memberSince')}</th>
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
  const { t, locale } = useI18n()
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
        {isSelf && <span className="admin-badge">{t('adminUsers.you')}</span>}
      </td>

      <td>
        <form className="admin-role-form" onSubmit={handleSubmit}>
          <select
            className="admin-role-select"
            aria-label={t('adminUsers.roleAria', { email: user.email })}
            value={role}
            onChange={(event) => {
              setDraft(event.target.value as UserRole)
              setStatus('idle')
            }}
            disabled={isSelf || isSaving}
          >
            {ROLE_ORDER.map((value) => (
              <option key={value} value={value}>
                {t(ROLE_KEYS[value])}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="admin-save-button"
            disabled={!canSave}
          >
            {isSaving ? t('adminUsers.saving') : t('adminUsers.save')}
          </button>

          {status === 'saved' && (
            <span className="admin-status admin-status--ok">
              {t('adminUsers.saved')}
            </span>
          )}
          {status === 'error' && (
            <span className="admin-status admin-status--error">
              {t('adminUsers.saveError')}
            </span>
          )}
        </form>
      </td>

      <td>
        {new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
          new Date(user.createdAt),
        )}
      </td>
    </tr>
  )
}
