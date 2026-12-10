import { Types } from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { Session } from '../src/models/session'
import { User } from '../src/models/user'
import {
  authenticatedAgent,
  registerAgent,
} from './helpers/auth'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

const app = createApp()
let db: TestDatabase

type Agent = Awaited<ReturnType<typeof authenticatedAgent>>

beforeAll(async () => {
  db = await startTestDatabase()
  await Promise.all([User.init(), Session.init()])
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Session.deleteMany({})])
})

async function userId(agent: Agent): Promise<string> {
  const response = await agent.get('/api/auth/me')
  return response.body.user.id as string
}

describe('GET /api/admin/users', () => {
  it('exige sesión: 401 sin cookie', async () => {
    const response = await request(app).get('/api/admin/users')

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'unauthorized' })
  })

  it('rechaza a un cliente con 403', async () => {
    const agent = await authenticatedAgent(app, 'cliente@example.com', 'user')

    const response = await agent.get('/api/admin/users')

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'forbidden' })
  })

  it('un admin ve la lista sin hashes de contraseña', async () => {
    const agent = await authenticatedAgent(app, 'admin@example.com', 'admin')
    await registerAgent(app, 'ana@example.com')

    const response = await agent.get('/api/admin/users')

    expect(response.status).toBe(200)
    expect(response.body.users).toHaveLength(2)
    expect(response.body.users[0]).not.toHaveProperty('passwordHash')
    expect(
      response.body.users.map((user: { email: string }) => user.email),
    ).toEqual(expect.arrayContaining(['admin@example.com', 'ana@example.com']))
  })
})

describe('PATCH /api/admin/users/:id/role', () => {
  it('un admin normal no puede cambiar roles', async () => {
    const agent = await authenticatedAgent(app, 'admin@example.com', 'admin')
    const targetId = await userId(agent)

    const response = await agent
      .patch(`/api/admin/users/${targetId}/role`)
      .send({ role: 'superadmin' })

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'forbidden' })
  })

  it('un superadmin cambia el rol de otra cuenta', async () => {
    const root = await authenticatedAgent(app, 'root@example.com', 'superadmin')
    const target = await registerAgent(app, 'ana@example.com')
    const targetId = await userId(target)

    const response = await root
      .patch(`/api/admin/users/${targetId}/role`)
      .send({ role: 'admin' })

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      id: targetId,
      email: 'ana@example.com',
      role: 'admin',
    })

    const updated = await User.findById(targetId)
    expect(updated?.role).toBe('admin')
  })

  it('puede degradarse a sí mismo si queda otro superadmin', async () => {
    const root = await authenticatedAgent(app, 'root@example.com', 'superadmin')
    await registerAgent(app, 'root2@example.com')
    await User.updateOne(
      { email: 'root2@example.com' },
      { $set: { role: 'superadmin' } },
    )
    const rootId = await userId(root)

    const response = await root
      .patch(`/api/admin/users/${rootId}/role`)
      .send({ role: 'admin' })

    expect(response.status).toBe(200)
    expect(response.body.user.role).toBe('admin')
  })

  it('no deja la tienda sin superadmins', async () => {
    const root = await authenticatedAgent(app, 'root@example.com', 'superadmin')
    const rootId = await userId(root)

    const response = await root
      .patch(`/api/admin/users/${rootId}/role`)
      .send({ role: 'admin' })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'last_superadmin' })
  })

  it('valida el rol y el id', async () => {
    const root = await authenticatedAgent(app, 'root@example.com', 'superadmin')
    const target = await registerAgent(app, 'ana@example.com')
    const targetId = await userId(target)

    const invalidRole = await root
      .patch(`/api/admin/users/${targetId}/role`)
      .send({ role: 'root' })

    expect(invalidRole.status).toBe(400)
    expect(invalidRole.body.error).toBe('invalid_body')

    const invalidId = await root
      .patch('/api/admin/users/123/role')
      .send({ role: 'admin' })

    expect(invalidId.status).toBe(400)
    expect(invalidId.body).toEqual({ error: 'invalid_id' })
  })

  it('devuelve 404 si la cuenta no existe', async () => {
    const root = await authenticatedAgent(app, 'root@example.com', 'superadmin')

    const response = await root
      .patch(`/api/admin/users/${new Types.ObjectId().toString()}/role`)
      .send({ role: 'admin' })

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })
})
