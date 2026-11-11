import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { toAuthError } from '../../auth/types'
import { track } from '../../analytics'
import { emailError } from '../../auth/validation'
import { ROUTES } from '../../config/routes'
import { SITE } from '../../config/site'
import AuthLayout from '../components/AuthLayout'
import { Field, FormAlert, PasswordField, SubmitButton } from '../components/Field'

export default function Login() {
  const { signIn } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const errors = {
    email: emailError(email),
    password: password ? null : 'Enter your password.',
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    setError('')
    if (errors.email || errors.password) return
    setBusy(true)
    try {
      await signIn({ email, password })
      track('signed_in')
      // <RedirectIfAuthed> sends the user on as soon as the session is live.
    } catch (err) {
      setError(toAuthError(err).message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      pageTitle={`Sign in · ${SITE.name}`}
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <>
          New to {SITE.shortName}?{' '}
          <Link to={ROUTES.register} state={location.state}>
            Create an account
          </Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormAlert>{error}</FormAlert>
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoFocus
          placeholder="you@studio.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={touched ? errors.email : null}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={touched ? errors.password : null}
        />
        <SubmitButton busy={busy}>{busy ? 'Signing in…' : 'Sign in'}</SubmitButton>
      </form>
    </AuthLayout>
  )
}
