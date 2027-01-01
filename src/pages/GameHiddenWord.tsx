import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PALABRAS } from '../datos/palabras'
import { marcarVistos, registrarPartida, vecesVisto } from '../db/db'
import { elegirMenosVistos } from '../lib/azar'
import { useJugador } from '../context/jugador'
import { num } from '../constants'
import {
  DIFICULTADES, empezarAJugar, nuevaPartidaHW, numCartas, segundosMemoria, siguienteRonda, taparFallo, tocarCarta,
  type Dificultad, type EstadoHW,
} from '../juegos/hiddenWords'
import '../styles/GameHideWords.css'

function CuentaAtras({ segundos, alAcabar }: { segundos: number; alAcabar: () => void }) {
  const [quedan, setQuedan] = useState(segundos)
  useEffect(() => {
    if (quedan <= 0) { alAcabar(); return }
    const t = setTimeout(() => setQuedan(quedan - 1), 1000)
    return () => clearTimeout(t)
  }, [quedan, alAcabar])
  return <p className="objetivo">Memoriza las cartas: <strong>{quedan}</strong></p>
}

function GameHiddenWord() {
  const jugador = useJugador()
  const [dificultad, setDificultad] = useState<Dificultad>('normal')
  const [e, setE] = useState<EstadoHW | null>(null)
  const [empezar] = useState(() => () => setE((p) => p && empezarAJugar(p)))

  const sacarPalabras = async (n: number) => {
    const vistas = await vecesVisto(jugador.id, 'palabra')
    const palabras = elegirMenosVistos(PALABRAS, n, (p) => vistas[p] ?? 0)
    await marcarVistos(jugador.id, palabras.map((p) => `palabra:${p}`))
    return palabras
  }
  const nueva = async () => {
    const palabras = await sacarPalabras(numCartas(1))
    setE(nuevaPartidaHW(crypto.randomUUID(), dificultad, palabras))
  }
  const seguir = async () => {
    if (!e) return
    const palabras = await sacarPalabras(numCartas(e.ronda + 1))
    setE((p) => p && siguienteRonda(p, palabras))
  }

  const fallo = e?.fallo ?? null
  useEffect(() => {
    if (fallo === null) return
    const t = setTimeout(() => setE((p) => p && taparFallo(p)), 1100)
    return () => clearTimeout(t)
  }, [fallo])

  // Se guarda con cada acierto: aunque cierres la pestaña, los puntos ya son tuyos.
  const { id, puntos = 0, ronda = 1, dificultad: dif } = e ?? {}
  useEffect(() => {
    if (!id || !dif || !puntos) return
    void registrarPartida({ id, perfilId: jugador.id, juego: 'hidden-words', puntos, detalle: `Ronda ${ronda} · ${DIFICULTADES[dif].nombre}` })
  }, [id, puntos, ronda, dif, jugador.id])

  if (!e) return (
    <section className="pagina hw-inicio">
      <h1>Hidden Words</h1>
      <p>Mira bien las cartas antes de que se tapen. Después te pediremos las palabras de una en una: toca la carta donde estaba. Las rachas sin fallos dan más puntos.</p>
      <fieldset className="opciones">
        <legend>Dificultad</legend>
        {(Object.keys(DIFICULTADES) as Dificultad[]).map((d) => (
          <label key={d} className="opcion">
            <input type="radio" name="dificultad" checked={d === dificultad} onChange={() => setDificultad(d)} />
            <span><strong>{DIFICULTADES[d].nombre}</strong><small>{DIFICULTADES[d].vidas} vidas · puntos ×{num(DIFICULTADES[d].mult)}</small></span>
          </label>
        ))}
      </fieldset>
      <button className="btn" onClick={nueva}>Empezar</button>
    </section>
  )

  const vidasMax = DIFICULTADES[e.dificultad].vidas
  return (
    <section className="pagina">
      <h1 className="titulo-juego">Hidden Words</h1>
      <div className="marcador">
        <span>Ronda <strong>{e.ronda}</strong></span>
        <span role="img" aria-label={`${e.vidas} vidas`} className="vidas">{'♥'.repeat(e.vidas)}<i>{'♥'.repeat(vidasMax - e.vidas)}</i></span>
        <span>Racha <strong>{e.racha}</strong></span>
        <span>Puntos <strong>{num(e.puntos)}</strong></span>
      </div>
      <div className="aviso" aria-live="polite">
        {e.fase === 'memorizar' && <CuentaAtras key={`${e.id}-${e.ronda}`} segundos={segundosMemoria(e.dificultad, e.ronda)} alAcabar={empezar} />}
        {e.fase === 'jugar' && <p className="objetivo">¿Dónde está <strong>{e.cartas[e.orden[e.paso]].palabra}</strong>?</p>}
        {e.fase === 'rondaSuperada' && <>
          <p className="objetivo">¡Ronda {e.ronda} superada!</p>
          <button className="btn" autoFocus onClick={seguir}>Siguiente ronda</button>
        </>}
        {e.fase === 'fin' && <>
          <p className="objetivo">Fin de la partida: <strong>{num(e.puntos)} puntos</strong></p>
          <p>Llegaste a la ronda {e.ronda} con una racha máxima de {e.mejorRacha}. Los puntos ya están en tu saldo.</p>
          <div className="fila">
            <button className="btn" autoFocus onClick={nueva}>Jugar otra vez</button>
            <button className="btn btn-sec" onClick={() => setE(null)}>Cambiar dificultad</button>
            <Link className="btn btn-sec" to="/pixel-art">Canjear puntos</Link>
          </div>
        </>}
      </div>
      <div className={`cartas n${e.cartas.length}`}>
        {e.cartas.map((c, i) => {
          const visible = e.fase === 'memorizar' || e.fase === 'fin' || c.acertada || e.fallo === i
          const clase = c.acertada ? 'bien' : e.fallo === i ? 'mal' : visible ? 'vista' : ''
          return (
            <button key={`${e.ronda}-${i}`} className={`carta ${clase}`} aria-disabled={e.fase !== 'jugar' || c.acertada}
              aria-label={visible ? c.palabra : `Carta ${i + 1}, tapada`} onClick={() => setE(tocarCarta(e, i))}>
              {visible ? c.palabra : <span aria-hidden="true">?</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default GameHiddenWord
