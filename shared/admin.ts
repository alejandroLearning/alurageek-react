import { z } from 'zod'
import { userRoles, type AuthUserDto } from './auth'

/** Cuerpo de PATCH /api/admin/users/:id/role. */
export const updateUserRoleSchema = z.object({
  role: z.enum(userRoles, { message: 'Rol inválido' }),
})

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>

/** GET /api/admin/users: cuentas visibles para administradores. */
export interface AdminUserListResponse {
  users: AuthUserDto[]
}

/** PATCH /api/admin/users/:id/role. */
export interface AdminUserResponse {
  user: AuthUserDto
}
