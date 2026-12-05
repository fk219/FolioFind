import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AuthFrame from '../components/AuthFrame'
import { forgotPassword, resendVerification, resetPassword, verifyEmail } from '../api/auth'

const Notice = ({ children, tone = 'neutral' }) => (
  <p
    className={`border px-4 py-3 text-sm ${
      tone === 'error'
        ? 'border-oxblood/30 bg-oxblood/5 text-oxblood'
        : 'border-brass/30 bg-brass/5 text-ink'
    }`}
    role={tone === 'error' ? 'alert' : 'status'}
  >
    {children}
  </p>
)

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await forgotPassword(email.trim())
      setSent(true)
    } catch (err) {
      setError(err.message || 'The reset request could not be sent.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthFrame
      eyebrow="Account recovery"
      title="Find your way back."
      description="Enter the email on your account. If it belongs to a reader, a reset link is on its way."
    >
      {sent ? (
        <div className="mt-8 max-w-md space-y-5">
          <Notice>If that email belongs to an account, a reset link is on its way. The link expires soon.</Notice>
          <Link to="/login" className="btn-primary inline-flex">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 max-w-md space-y-5">
          <div>
            <label htmlFor="recovery-email" className="field-label">Email address</label>
            <input
              id="recovery-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="input-field mt-2"
              placeholder="you@example.com"
              required
              disabled={busy}
            />
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          <button type="submit" className="btn-primary w-full disabled:opacity-50" disabled={busy || !email.trim()}>
            {busy ? 'Sending the link…' : 'Send reset link'}
          </button>
          <p className="text-sm text-muted">
            Remembered it? <Link to="/login" className="link-line">Return to sign in</Link>.
          </p>
        </form>
      )}
    </AuthFrame>
  )
}

export function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.password.length < 8) {
      setError('Use at least 8 characters for the password.')
      return
    }
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await resetPassword(token, form.password)
      setDone(true)
    } catch (err) {
      setError(err.message || 'The reset link is invalid or has expired.')
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <AuthFrame eyebrow="Reset password" title="This link is incomplete." description="The reset token is missing from the address.">
        <div className="mt-8 max-w-md space-y-5">
          <Notice tone="error">Request a new reset email to continue.</Notice>
          <Link to="/forgot-password" className="btn-primary inline-flex">Request a new link</Link>
        </div>
      </AuthFrame>
    )
  }

  return (
    <AuthFrame
      eyebrow="Reset password"
      title={done ? 'The room is yours again.' : 'Choose a new password.'}
      description={done ? 'Your old sessions have been signed out.' : 'Use at least 8 characters. The link works once.'}
    >
      {done ? (
        <div className="mt-8 max-w-md space-y-5">
          <Notice>Your password is updated. Sign in with the new one.</Notice>
          <Link to="/login" className="btn-primary inline-flex">Sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 max-w-md space-y-5">
          <div>
            <label htmlFor="new-password" className="field-label">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              className="input-field mt-2"
              required
              minLength={8}
              maxLength={128}
              disabled={busy}
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="field-label">Confirm password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => setForm((current) => ({ ...current, confirm: event.target.value }))}
              className="input-field mt-2"
              required
              minLength={8}
              maxLength={128}
              disabled={busy}
            />
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          <button type="submit" className="btn-primary w-full disabled:opacity-50" disabled={busy}>
            {busy ? 'Saving…' : 'Set new password'}
          </button>
        </form>
      )}
    </AuthFrame>
  )
}

export function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const email = params.get('email') || ''
  const sent = params.get('sent') === '1'
  const [status, setStatus] = useState(token ? 'checking' : sent ? 'sent' : 'missing')
  const [message, setMessage] = useState('')
  const [resending, setResending] = useState(false)
  const checkStarted = useRef(false)

  useEffect(() => {
    if (!token || checkStarted.current) return undefined
    // The link is single-use, so a StrictMode double-effect must not spend
    // the token twice. The first request owns the result; a late setState
    // after navigation is ignored by React.
    checkStarted.current = true
    verifyEmail(token)
      .then(() => {
        setStatus('verified')
      })
      .catch((err) => {
        setStatus('error')
        setMessage(err.message || 'This verification link is invalid or has expired.')
      })
    return undefined
  }, [token])

  const resend = async () => {
    if (!email) return
    setResending(true)
    setMessage('')
    try {
      await resendVerification(email)
      setMessage('A new verification link is on its way.')
    } catch (err) {
      setMessage(err.message || 'The link could not be resent.')
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthFrame
      eyebrow="Email verification"
      title={
        status === 'verified'
          ? 'Email verified.'
          : status === 'checking'
            ? 'Checking the link.'
            : 'One more step.'
      }
      description="Verification keeps the reading room tied to an address you can recover."
    >
      <div className="mt-8 max-w-md space-y-5">
        {status === 'checking' && <Notice>Hold on while the shelf checks the link.</Notice>}
        {status === 'verified' && <Notice>The address on your account is confirmed. You can sign in.</Notice>}
        {status === 'missing' && <Notice tone="error">This link is missing its token.</Notice>}
        {status === 'error' && <Notice tone="error">{message}</Notice>}
        {status === 'sent' && (
          <>
            <Notice>
              {email
                ? `Check ${email} for the verification link.`
                : 'Check your inbox for the verification link.'}
            </Notice>
            {email && (
              <button type="button" onClick={resend} disabled={resending} className="btn-outline w-full disabled:opacity-50">
                {resending ? 'Resending…' : 'Resend verification email'}
              </button>
            )}
            {message && <p className="text-sm text-muted">{message}</p>}
          </>
        )}
        <Link to="/login" className="btn-primary inline-flex">Back to sign in</Link>
      </div>
    </AuthFrame>
  )
}
