import { Router } from 'express'
import { updateUserRoleSchema } from '../../../shared/admin'
import { isValidId } from '../lib/objectId'
import { requireRole } from '../middleware/requireRole'
import { User, toAuthUserDto } from '../models/user'
import { sendInvalidBody } from './helpers'

/**
 * Gestión de cuentas. `app.ts` monta este router detrás de
 * `requireRole('admin')`; el cambio de rol exige además `superadmin`.
 */
export const adminUsersRouter = Router()

adminUsersRouter.get('/', async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1, _id: -1 })

  res.json({ users: users.map(toAuthUserDto) })
})

adminUsersRouter.patch('/:id/role', requireRole('superadmin'), async (req, res) => {
  const id = req.params.id

  if (typeof id !== 'string' || !isValidId(id)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const parsed = updateUserRoleSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const target = await User.findById(id)

  if (!target) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  const { role } = parsed.data

  // La tienda nunca puede quedarse sin superadmins. Cubre tanto degradarse a
  // uno mismo como degradar al último que queda.
  if (target.role === 'superadmin' && role !== 'superadmin') {
    const otherSuperadmins = await User.countDocuments({
      role: 'superadmin',
      _id: { $ne: target._id },
    })

    if (otherSuperadmins === 0) {
      res.status(409).json({ error: 'last_superadmin' })
      return
    }
  }

  target.role = role
  await target.save()

  res.json({ user: toAuthUserDto(target) })
})
