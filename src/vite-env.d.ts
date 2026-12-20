// The app's settings (see config.ts). Optional here: config.ts checks they are set.
interface ImportMetaEnv {
  readonly VITE_GATEKEEPER_URL?: string
  readonly VITE_CLIENT_ID?: string
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
