import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string | null
  hint?: ReactNode
  /** Something to the right of the label, e.g. "Forgot password?". */
  aside?: ReactNode
  /** Rendered under the input, e.g. a strength meter. */
  below?: ReactNode
}

/** A labelled input with an inline error. */
export function Field({ label, error, hint, aside, below, className, ...input }: FieldProps) {
  const id = useId()
  const msgId = id + '-msg'
  return (
    <div className={'field' + (error ? ' has-error' : '') + (className ? ' ' + className : '')}>
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <input id={id} aria-invalid={!!error} aria-describedby={error || hint ? msgId : undefined} {...input} />
      {below}
      {(error || hint) && (
        <p id={msgId} className={error ? 'field-error' : 'field-hint'}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

/** A password input with a show / hide toggle. */
export function PasswordField(props: Omit<FieldProps, 'type'>) {
  const [show, setShow] = useState(false)
  return (
    <div className="password-wrap">
      <Field {...props} type={show ? 'text' : 'password'} />
      <button
        type="button"
        className="reveal-btn"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button type="submit" className={'s-btn primary lg block' + (busy ? ' is-busy' : '')} disabled={busy} aria-busy={busy}>
      {busy ? <span className="spinner" aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  )
}

export function FormAlert({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <div className="form-alert" role="alert">
      <span aria-hidden="true">!</span>
      {children}
    </div>
  )
}
