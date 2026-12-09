import type { InputHTMLAttributes } from 'react'

interface AuthFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: InputHTMLAttributes<HTMLInputElement>['type']
  autoComplete?: string
  disabled?: boolean
  error?: string
  hint?: string
}

/**
 * Campo de los formularios de auth. A diferencia del formulario de productos,
 * aquí no hay iconos animados: el foco está en leer bien el error.
 */
export default function AuthField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  disabled,
  error,
  hint,
}: AuthFieldProps) {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={error ? 'auth-input auth-input--error' : 'auth-input'}
      />
      {hint && (
        <span id={`${id}-hint`} className="auth-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="auth-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
