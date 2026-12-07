// Los enlaces están en una lista de datos y se dibujan con .map():
// si quieres agregar otra red social, solo añades una línea al arreglo.
const LINKS = [
  { label: 'GitHub', href: 'https://github.com/', icon: 'fa-brands fa-github-alt' },
  { label: 'Instagram', href: 'https://www.instagram.com/?hl=es', icon: 'fa-brands fa-instagram' },
  { label: 'LinkedIn', href: 'https://cr.linkedin.com/', icon: 'fa-brands fa-linkedin' },
]

export default function Footer() {
  return (
    <footer className="footer-content">
      <p>Desarrollado por Alejandro Corrales M.</p>
      <nav>
        <ul className="footer-link">
          {LINKS.map(({ label, href, icon }) => (
            <li key={label} className="footer-link__item">
              <a href={href} target="_blank" rel="noopener noreferrer">
                <i className={icon}></i>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}
