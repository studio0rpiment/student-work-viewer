import { api, isUnconfigured } from './api'

export interface Session {
  email: string
  admin: boolean
}

/** What the whole page knows about the sign-in: asked once, shared by every component. */
export interface SessionState {
  session: Session | null
  ready: boolean
  /** The server has no database. */
  unconfigured: boolean
}

let state: SessionState = { session: null, ready: false, unconfigured: false }
let asked: Promise<void> | null = null
const listeners = new Set<() => void>()

const set = (next: SessionState) => {
  state = next
  listeners.forEach((l) => l())
}

export const getState = () => state

export function subscribe(listener: () => void) {
  listeners.add(listener)
  asked ??= refresh()
  return () => void listeners.delete(listener)
}

async function refresh() {
  try {
    const { session } = await api<{ session: Session | null }>('GET', 'session')
    set({ session, ready: true, unconfigured: false })
  } catch (e) {
    set({ session: null, ready: true, unconfigured: isUnconfigured(e) })
  }
}

export async function signIn(code: string) {
  await api('POST', 'session', { code })
  await refresh()
}

/** Finish signing in with the token from an emailed link. */
export async function openLink(token: string) {
  await api('POST', 'session/open-link', { token })
  await refresh()
}

export const sendLink = () => api('POST', 'session/send-link')

export async function signOut() {
  await api('DELETE', 'session')
  await refresh()
}
