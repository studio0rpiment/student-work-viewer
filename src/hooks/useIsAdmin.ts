import { useSession } from './useSession'

/** True once the visitor is signed in at /edit and the database confirms they are an admin. */
export function useIsAdmin(): boolean {
  return useSession().session?.admin ?? false
}
