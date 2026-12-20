import { describe, expect, it } from 'vitest'
import { readConfig } from './config.ts'

const env = {
  VITE_GATEKEEPER_URL: 'http://localhost:8081',
  VITE_CLIENT_ID: 'mybudget-web',
  VITE_API_URL: 'http://localhost:8082',
}

describe('readConfig', () => {
  it('reads every setting', () => {
    expect(readConfig(env)).toEqual({
      gatekeeperUrl: 'http://localhost:8081',
      clientId: 'mybudget-web',
      apiUrl: 'http://localhost:8082',
    })
  })

  it('removes trailing slashes and spaces from the URLs', () => {
    const config = readConfig({
      ...env,
      VITE_GATEKEEPER_URL: ' https://gatekeeper.example.com// ',
      VITE_API_URL: 'https://budget-api.example.com/ ',
    })
    expect(config.gatekeeperUrl).toBe('https://gatekeeper.example.com')
    expect(config.apiUrl).toBe('https://budget-api.example.com')
  })

  it('fails when the gatekeeper URL is missing', () => {
    expect(() => readConfig({ ...env, VITE_GATEKEEPER_URL: undefined })).toThrow('VITE_GATEKEEPER_URL')
  })

  it('fails when the client id is blank', () => {
    expect(() => readConfig({ ...env, VITE_CLIENT_ID: '  ' })).toThrow('VITE_CLIENT_ID')
  })

  it('fails when the API URL is missing', () => {
    expect(() => readConfig({ ...env, VITE_API_URL: '' })).toThrow('VITE_API_URL')
  })
})
