export class ApiError extends Error {
  readonly status: number
  readonly payload: unknown

  constructor(message: string, status: number, payload?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
}

function errorMessage(
  payload: unknown,
  status: number,
  method: string,
  path: string,
): string {
  if (
    payload &&
    typeof payload === 'object' &&
    'error' in payload &&
    typeof payload.error === 'string'
  ) {
    return `${payload.error} (${status})`
  }

  return `Error ${status} en ${method} ${path}`
}

/** Petición JSON tipada contra una base de API. */
export async function requestJson<T>(
  baseUrl: string,
  path: string,
  { method = 'GET', body }: RequestOptions = {},
): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    // La sesión vive en una cookie httpOnly: hay que enviarla en cada petición.
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (!response.ok) {
    let payload: unknown
    try {
      payload = await response.json()
    } catch {
      payload = undefined
    }

    throw new ApiError(
      errorMessage(payload, response.status, method, path),
      response.status,
      payload,
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}
