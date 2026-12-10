import { userRoles, type UserRole } from '../../../shared/auth'
import { connectToDatabase, disconnectFromDatabase } from '../db/mongo'
import { User } from '../models/user'

/**
 * Asigna un rol a una cuenta existente. Es la vía de bootstrap del primer
 * superadmin: no hay ningún endpoint público que lo haga.
 *
 * Uso:
 *   npm run role:set -- --email tu@email.com --role superadmin
 *
 * Contra producción, ejecútalo con MONGODB_URI apuntando a Atlas.
 */
function readArg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag)
  return index >= 0 ? process.argv[index + 1] : undefined
}

async function main(): Promise<void> {
  const email = readArg('--email')?.trim().toLowerCase()
  const roleArg = readArg('--role')

  if (!email) {
    throw new Error('Falta --email. Ejemplo: --email tu@email.com')
  }

  if (!roleArg || !userRoles.includes(roleArg as UserRole)) {
    throw new Error(
      `--role inválido. Valores permitidos: ${userRoles.join(', ')}.`,
    )
  }

  const role = roleArg as UserRole

  await connectToDatabase()

  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role } },
    { returnDocument: 'after', runValidators: true },
  )

  if (!user) {
    throw new Error(`No existe ninguna cuenta con el email ${email}.`)
  }

  console.log(`[role:set] ${user.email} ahora tiene el rol "${user.role}".`)
}

main()
  .catch((error: unknown) => {
    console.error(
      '[role:set] error:',
      error instanceof Error ? error.message : error,
    )
    process.exitCode = 1
  })
  .finally(() => disconnectFromDatabase())
