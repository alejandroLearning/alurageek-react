import type { Express } from 'express'
import request from 'supertest'
import type { UserRole } from '../../../shared/auth'
import { User } from '../../src/models/user'

export const TEST_PASSWORD = 'correct horse battery staple'

/** Registra una cuenta y devuelve un agente que conserva su cookie de sesión. */
export async function registerAgent(app: Express, email: string) {
  const agent = request.agent(app)
  const response = await agent
    .post('/api/auth/register')
    .send({ email, password: TEST_PASSWORD })

  if (response.status !== 202) {
    throw new Error(`No se pudo registrar ${email}: ${response.status}`)
  }

  return agent
}

/** Cambia el rol directamente en la base; la sesión ya existente lo refleja. */
export async function grantRole(email: string, role: UserRole): Promise<void> {
  await User.updateOne({ email: email.toLowerCase() }, { $set: { role } })
}

/** Agente autenticado con el rol pedido. */
export async function authenticatedAgent(
  app: Express,
  email: string,
  role: UserRole,
) {
  const agent = await registerAgent(app, email)
  await grantRole(email, role)
  return agent
}
