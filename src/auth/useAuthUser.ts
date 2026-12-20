import { useSyncExternalStore } from 'react'
import { getCurrentUser, subscribeToUser } from './userManager.ts'

/** The logged-in user, or null once they are logged out (e.g. the token renewal failed). */
export function useAuthUser() {
  return useSyncExternalStore(subscribeToUser, getCurrentUser)
}
