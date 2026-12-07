/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_API_PROVIDER?: 'json-server' | 'mockapi'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
