export type Config = {
  /** gatekeeper's issuer URL (the login). */
  gatekeeperUrl: string
  /** This app's OAuth2 client id, registered in gatekeeper. */
  clientId: string
  /** The mybudget backend's base URL (the API is under /api/v1). */
  apiUrl: string
}

type Env = {
  VITE_GATEKEEPER_URL?: string
  VITE_CLIENT_ID?: string
  VITE_API_URL?: string
}

/** Reads the settings and fails at once if one is missing (see README, Settings). */
export function readConfig(env: Env): Config {
  return {
    gatekeeperUrl: withoutTrailingSlash(required('VITE_GATEKEEPER_URL', env.VITE_GATEKEEPER_URL)),
    clientId: required('VITE_CLIENT_ID', env.VITE_CLIENT_ID),
    apiUrl: withoutTrailingSlash(required('VITE_API_URL', env.VITE_API_URL)),
  }
}

function required(name: string, value: string | undefined): string {
  const trimmed = value?.trim()
  if (!trimmed) {
    throw new Error(`Missing setting ${name}: set it in .env.development or at build time (see README).`)
  }
  return trimmed
}

function withoutTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '')
}

export const config = readConfig(import.meta.env)
