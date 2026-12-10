import type { AdminUserListResponse, AdminUserResponse } from '@shared/admin'
import type { AuthUserDto, UserRole } from '@shared/auth'
import { API_URL } from '@/shared/config'
import { requestJson } from '@/shared/lib/http'

/** GET /api/admin/users */
export async function fetchUsers(): Promise<AuthUserDto[]> {
  const data = await requestJson<AdminUserListResponse>(API_URL, '/admin/users')
  return data.users
}

/** PATCH /api/admin/users/:id/role */
export async function updateUserRole(
  id: string,
  role: UserRole,
): Promise<AuthUserDto> {
  const data = await requestJson<AdminUserResponse>(
    API_URL,
    `/admin/users/${id}/role`,
    {
      method: 'PATCH',
      body: { role },
    },
  )

  return data.user
}
