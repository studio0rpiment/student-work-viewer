import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSession } from './useSession'

/** True once the visitor is signed in at /edit and the database confirms they are an admin. */
export function useIsAdmin(): boolean {
  const { session } = useSession()
  const [isAdmin, setIsAdmin] = useState(false)
  const user = session?.user.id

  useEffect(() => {
    setIsAdmin(false)
    if (!supabase || !user) return
    let live = true
    supabase.rpc('is_admin').then(({ data }) => {
      if (live) setIsAdmin(data === true)
    })
    return () => {
      live = false
    }
  }, [user])

  return isAdmin
}
