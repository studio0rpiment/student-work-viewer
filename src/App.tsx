import ClassesPage from './pages/ClassesPage'
import HomePage from './pages/HomePage'
import GalleryPage from './pages/GalleryPage'
import AdminPage from './pages/AdminPage'
import EditPage from './pages/EditPage'
import NewPage from './pages/NewPage'
import ReleasePage from './pages/ReleasePage'
import ReleasesPage from './pages/ReleasesPage'
import { useRoute } from './hooks/useRoute'
import { useTheme } from './hooks/useTheme'
import { useIsAdmin } from './hooks/useIsAdmin'
import { findCourse } from './site'
import { findWriting } from './content'
import WritingPage from './pages/WritingPage'
import DocPage from './pages/DocPage'
import { findDoc } from './content/docs'

export default function App() {
  const { route, navigate } = useRoute()
  const { theme, toggle } = useTheme()
  const isAdmin = useIsAdmin()

  switch (route.page) {
    case 'admin':
      return <AdminPage navigate={navigate} />
    case 'edit':
      return <EditPage slug={route.slug} navigate={navigate} />
    case 'new':
      return <NewPage navigate={navigate} />
    case 'release':
      return <ReleasePage themeMode={theme.mode} onToggleTheme={toggle} />
    case 'releases':
      return <ReleasesPage navigate={navigate} />
    case 'gallery': {
      const doc = findDoc(route.slug)
      if (doc) return <DocPage doc={doc} navigate={navigate} themeMode={theme.mode} onToggleTheme={toggle} />
      const writing = findWriting(route.slug)
      if (writing) return <WritingPage writing={writing} navigate={navigate} themeMode={theme.mode} onToggleTheme={toggle} />
      return <GalleryPage slug={route.slug} navigate={navigate} themeMode={theme.mode} onToggleTheme={toggle} />
    }
    case 'course': {
      const course = findCourse(route.course)
      if (course && (!course.draft || isAdmin)) return <HomePage course={course} navigate={navigate} themeMode={theme.mode} onToggleTheme={toggle} />
      return <ClassesPage navigate={navigate} themeMode={theme.mode} onToggleTheme={toggle} />
    }
    default:
      return <ClassesPage navigate={navigate} themeMode={theme.mode} onToggleTheme={toggle} />
  }
}
