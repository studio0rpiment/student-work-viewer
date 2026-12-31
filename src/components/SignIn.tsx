import { useEffect, useState, type FormEvent } from 'react'
import Label from './Label'
import { openLink, sendLink, signIn } from '../lib/session'

/** The one account allowed to sign in. */
const ADMIN_EMAIL = 'kevin@orpiment.studio'

/**
 * Sign in for the single admin with a fixed code, set with `npm run set-code`
 * (see README). Backup: a one-time link emailed to ADMIN_EMAIL, which returns to
 * this page as /edit?link=….
 */
export default function SignIn() {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  /** On success the session changes and the page shows itself instead of this form. */
  const run = async (fn: () => Promise<unknown>, done = '') => {
    setBusy(true)
    setMessage('')
    try {
      await fn()
      setMessage(done)
    } catch (e) {
      setMessage((e as Error).message)
    }
    setBusy(false)
  }

  useEffect(() => {
    const url = new URL(location.href)
    const token = url.searchParams.get('link')
    if (!token) return
    url.searchParams.delete('link')
    history.replaceState(null, '', url)
    run(() => openLink(token))
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (code.trim()) run(() => signIn(code.trim()))
  }

  return (
    <main className="notice">
      <form className="signin" onSubmit={submit}>
        <Label className="label--student">sign in</Label>
        <Label className="label--muted">{ADMIN_EMAIL}</Label>
        <input
          type="password"
          value={code}
          placeholder="code"
          autoFocus
          autoComplete="current-password"
          onChange={(e) => setCode(e.target.value)}
        />
        <button type="submit" className="text-button" disabled={busy || !code.trim()}>
          sign in
        </button>
        <button type="button" className="label label--link text-button" disabled={busy} onClick={() => run(sendLink, 'check your email and open the sign-in link')}>
          or email me a sign-in link
        </button>
        {message && <Label className="label--muted">{message}</Label>}
      </form>
    </main>
  )
}
