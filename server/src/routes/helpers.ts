import type { Response } from 'express'
import type { ZodError } from 'zod'

/** Respuesta 400 homogénea para cuerpos inválidos. */
export function sendInvalidBody(res: Response, error: ZodError): void {
  res.status(400).json({
    error: 'invalid_body',
    details: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })),
  })
}
