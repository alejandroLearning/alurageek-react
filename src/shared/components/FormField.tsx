import { useState } from 'react'
import LordIcon from './LordIcon'

interface FormFieldProps {
  iconSrc: string
  name: string
  placeholder: string
  label: string
  value: string
  onChange: (value: string) => void
  isValid: boolean
  errorMessage: string
  inputMode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'
}

/**
 * Un campo del formulario con su icono animado y su mensaje de error.
 * Se reutiliza para nombre, precio y URL (antes eran 3 bloques casi idénticos en el HTML).
 *
 * El error aparece solo si el campo tiene texto y ese texto NO es válido
 * (misma regla de tu updateErrorMessages original).
 */
export default function FormField({
  iconSrc,
  name,
  placeholder,
  label,
  value,
  onChange,
  isValid,
  errorMessage,
  inputMode,
}: FormFieldProps) {
  const [isFocused, setIsFocused] = useState(false)
  const showError = value !== '' && !isValid

  return (
    <div className="input-container">
      {/* El icono "gira" mientras el campo tiene el foco */}
      <LordIcon
        src={iconSrc}
        trigger={isFocused ? 'loop' : 'hover'}
        colors="primary:#1b1091,secondary:#848484"
      />
      <input
        type="text"
        name={name}
        placeholder={placeholder}
        className="product-form__input"
        aria-label={label}
        aria-invalid={showError}
        inputMode={inputMode}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
      <div className={`error ${showError ? 'show' : ''}`} aria-live="polite">
        <i className="fa-normal fa-asterisk"></i> {errorMessage}
      </div>
    </div>
  )
}
