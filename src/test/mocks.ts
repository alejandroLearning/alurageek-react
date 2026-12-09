import { vi } from 'vitest'

/** Respuesta JSON falsa compatible con lo que usa `requestJson`. */
export function jsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  } as unknown as Response
}

/** Respuesta sin cuerpo (204) falsa. */
export function emptyResponse(status = 204): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockRejectedValue(new Error('sin cuerpo')),
  } as unknown as Response
}
