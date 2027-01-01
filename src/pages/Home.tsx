import { Link } from 'react-router-dom'
import { ALTO, ANCHO, COMUNIDADES } from '../datos/mapa'
import '../styles/Home.css'

const icono = (n: string) => `${import.meta.env.BASE_URL}icons/${n}`

const Home = () => (
  <div className="pagina inicio">
    <h1>Juega, gana puntos y conviértelos en pixel art</h1>
    <div className="juegos">
      <Link to="/hidden-words" className="juego">
        <span className="juego-icono claro"><img src={icono('hide-word.png')} alt="" /></span>
        <h2>Hidden Words</h2>
        <p>Memoriza dónde está cada palabra y encuéntralas en el orden que te pidan. Cada ronda tiene más cartas y menos tiempo.</p>
        <span className="btn">Jugar</span>
      </Link>
      <Link to="/conquista" className="juego">
        <span className="juego-icono"><svg viewBox={`0 0 ${ANCHO} ${ALTO}`} aria-hidden="true">
          {COMUNIDADES.map((c, i) => <path key={c.id} d={c.d} fill={`var(--j${i % 3})`} stroke="var(--c-bg)" strokeWidth="3" />)}
        </svg></span>
        <h2>Conquista España</h2>
        <p>Por turnos, ataca comunidades vecinas respondiendo preguntas de cultura general. Contra la máquina o con amigos.</p>
        <span className="btn">Jugar</span>
      </Link>
      <Link to="/pixel-art" className="juego">
        <span className="juego-icono"><i className="pixeles" aria-hidden="true" /></span>
        <h2>Pixel art</h2>
        <p>Canjea tus puntos por una versión pixelada de tu foto de perfil. Elige tamaño y colores, descárgala o úsala de avatar.</p>
        <span className="btn btn-sec">Ver la tienda</span>
      </Link>
    </div>
  </div>
)

export default Home
