import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { toAuthError } from '../../auth/types'
import { track } from '../../analytics'
import { emailError, nameError, passwordError, passwordScore, PASSWORD_MIN, SCORE_LABEL } from '../../auth/validation'
import { ROUTES } from '../../config/routes'
import { SITE } from '../../config/site'
import AuthLayout from '../components/AuthLayout'
import { Field, FormAlert, PasswordField, SubmitButton } from '../components/Field'

export default function Register() {
  const { signUp } = useAuth()
  const location = useLocation()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const errors = {
    name: nameError(name),
    email: emailError(email),
    password: passwordError(password),
    agree: agree ? null : 'Please accept the terms to continue.',
  }
  const score = passwordScore(password)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    setError('')
    if (Object.values(errors).some(Boolean)) return
    setBusy(true)
    try {
      await signUp({ name, email, password })
      track('signed_up')
      // <RedirectIfAuthed> sends the user on as soon as the session is live.
    } catch (err) {
      setError(toAuthError(err).message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      pageTitle={`Create account · ${SITE.name}`}
      title="Create your studio"
      subtitle="Save your designs and open them on any device. Free."
      footer={
        <>
          Already have an account?{' '}
          <Link to={ROUTES.login} state={location.state}>
            Sign in
          </Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormAlert>{error}</FormAlert>
        <Field
          label="Name"
          autoComplete="name"
          autoFocus
          placeholder="Ada Weaver"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={touched ? errors.name : null}
        />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@studio.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={touched ? errors.email : null}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          placeholder={`At least ${PASSWORD_MIN} characters`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={touched ? errors.password : null}
          below={
            password ? (
              <div className={'strength s' + score} aria-live="polite">
                <span className="strength-bars" aria-hidden="true">
                  {[1, 2, 3, 4].map((n) => (
                    <i key={n} className={n <= score ? 'on' : ''} />
                  ))}
                </span>
                <span className="strength-label">{SCORE_LABEL[score]}</span>
              </div>
            ) : null
          }
        />
        <label className={'check' + (touched && errors.agree ? ' has-error' : '')}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span className="check-box" aria-hidden="true" />
          <span>
            I agree to the{' '}
            <Link to={ROUTES.privacy + '#terms'} target="_blank">
              Terms
            </Link>{' '}
            and{' '}
            <Link to={ROUTES.privacy} target="_blank">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <SubmitButton busy={busy}>{busy ? 'Creating your studio…' : 'Create account'}</SubmitButton>
      </form>
    </AuthLayout>
  )
}
