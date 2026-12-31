import { useSyncExternalStore } from 'react'
import { getState, signOut, subscribe } from '../lib/session'

/** Who is signed in at /edit, if anyone; updates on sign-in and sign-out. */
export function useSession() {
  return { ...useSyncExternalStore(subscribe, getState), signOut }
}
