import { isValidObjectId } from 'mongoose'

/** Valida un id de MongoDB antes de consultar, para responder 400 y no 500. */
export function isValidId(id: string): boolean {
  return isValidObjectId(id)
}
