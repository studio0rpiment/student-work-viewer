import { useEffect, useState } from 'react'
import { listPrivateCourses, type PrivateCourse } from '../lib/privateCourses'

/** The owner's private courses: null while loading, empty for everyone else (nothing is asked when signed out). */
export function usePrivateCourses(isAdmin: boolean): PrivateCourse[] | null {
  const [courses, setCourses] = useState<PrivateCourse[] | null>(null)

  useEffect(() => {
    setCourses(null)
    if (!isAdmin) return
    let live = true
    listPrivateCourses()
      .catch(() => [])
      .then((c) => live && setCourses(c))
    return () => {
      live = false
    }
  }, [isAdmin])

  return isAdmin ? courses : []
}
