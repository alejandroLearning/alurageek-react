import type { MouseEvent } from 'react'

interface PaginationProps {
  totalItems: number
  itemsPerPage: number
  currentPage: number
  onPageChange: (page: number) => void
}

/**
 * Paginación: « 1 2 3 »
 * No guarda estado propio: recibe la página actual y avisa con onPageChange
 * cuando el usuario hace clic. Quien decide es el componente padre.
 */
export default function Pagination({ totalItems, itemsPerPage, currentPage, onPageChange }: PaginationProps) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)

  // Un enlace "#" recargaría/saltaría la página; preventDefault lo evita.
  function go(event: MouseEvent<HTMLAnchorElement>, page: number) {
    event.preventDefault()
    if (page >= 1 && page <= totalPages && page !== currentPage) onPageChange(page)
  }

  // Array.from crea [1, 2, 3, ...] hasta totalPages.
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1)

  return (
    <nav className="paginacion" aria-label="Paginación de productos">
      <a href="#previous" className="prev" onClick={(e) => go(e, currentPage - 1)}>
        &laquo;
      </a>

      {pages.map((page) => (
        <a
          key={page}
          href={`#page${page}`}
          className={`page ${page === currentPage ? 'activo' : ''}`}
          aria-current={page === currentPage ? 'page' : undefined}
          onClick={(e) => go(e, page)}
        >
          {page}
        </a>
      ))}

      <a href="#next" className="next" onClick={(e) => go(e, currentPage + 1)}>
        &raquo;
      </a>
    </nav>
  )
}
