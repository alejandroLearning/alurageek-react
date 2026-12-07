import { publicAsset } from '@/shared/config'

export default function Header() {
  return (
    <header>
      <div className="header header__content">
        <img
          className="product-header__img"
          src={publicAsset('img/hearts.svg')}
          alt="Three hearts icon representing customer satisfaction"
          loading="lazy"
        />
        {/* El texto "ALURA_GEEK" lo escribe la animación de title.css, por eso el h1 está vacío.
            aria-label permite que los lectores de pantalla sí lo lean. */}
        <h1 className="product-header__title" id="myTitle" aria-label="ALURA_GEEK"></h1>
      </div>
    </header>
  )
}
