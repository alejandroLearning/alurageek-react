import { useState } from 'react'
import type { ChangeEvent } from 'react'
import LordIcon from '@/shared/components/LordIcon'
import { useI18n } from '@/shared/i18n'

interface ProductSearchProps {
  value: string
  onChange: (value: string) => void
}

/**
 * Caja de búsqueda. Solo muestra el texto y avisa cada vez que cambia (onChange);
 * el filtrado real ocurre en useProducts (con debounce).
 */
export default function ProductSearch({ value, onChange }: ProductSearchProps) {
  const { t } = useI18n()
  // El icono gira mientras se escribe y vuelve a "hover" al salir del campo (como en tu app original).
  const [isTyping, setIsTyping] = useState(false)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setIsTyping(true)
    onChange(event.target.value)
  }

  return (
    <div className="input-container input-search">
      <LordIcon
        src="https://cdn.lordicon.com/wjyqkiew.json"
        trigger={isTyping ? 'loop' : 'hover'}
        colors="primary:#121331,secondary:#3080e8"
      />
      <input
        type="search"
        name="product-filter"
        placeholder={t('catalog.searchPlaceholder')}
        className="input-filter"
        aria-label={t('catalog.searchAria')}
        autoComplete="off"
        value={value}
        onChange={handleChange}
        onBlur={() => setIsTyping(false)}
      />
    </div>
  )
}
