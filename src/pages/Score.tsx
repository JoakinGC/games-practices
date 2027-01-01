import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db, type Juego } from '../db/db'
import { useJugador, usePerfil } from '../context/jugador'
import { num } from '../constants'
import '../styles/Score.css'

const NOMBRES: Record<Juego, string> = { 'hidden-words': 'Hidden Words', conquista: 'Conquista España' }

const Score = () => {
  const { id } = useJugador()
  const perfil = usePerfil()
  const partidas = useLiveQuery(() => db.partidas.where('perfilId').equals(id).toArray(), [id])
  if (!perfil || !partidas) return null
  const mejor = (j: Juego) => Math.max(0, ...partidas.filter((p) => p.juego === j).map((p) => p.puntos))
  const ultimas = [...partidas].sort((a, b) => b.fecha - a.fecha).slice(0, 20)
  return (
    <section className="pagina">
      <h1>Tus puntos</h1>
      <dl className="resumen">
        <div><dt>Para gastar</dt><dd>{num(perfil.saldo)}</dd></div>
        <div><dt>Ganados en total</dt><dd>{num(perfil.total)}</dd></div>
        <div><dt>Récord en Hidden Words</dt><dd>{num(mejor('hidden-words'))}</dd></div>
        <div><dt>Récord en Conquista</dt><dd>{num(mejor('conquista'))}</dd></div>
      </dl>
      {ultimas.length === 0
        ? <p className="centrado">Aún no has puntuado. <Link to="/hidden-words">Juega tu primera partida</Link>.</p>
        : <div className="tabla"><table>
            <caption>Últimas partidas</caption>
            <thead><tr><th>Juego</th><th>Resultado</th><th>Fecha</th><th className="der">Puntos</th></tr></thead>
            <tbody>{ultimas.map((p) => (
              <tr key={p.id}><td>{NOMBRES[p.juego]}</td><td>{p.detalle}</td>
                <td>{new Date(p.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</td><td className="der">{num(p.puntos)}</td></tr>
            ))}</tbody>
          </table></div>}
      <p className="nota">Los puntos se guardan solo en este navegador. Si borras sus datos, se pierden.</p>
    </section>
  )
}

export default Score
