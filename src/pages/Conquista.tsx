import { useCallback, useEffect, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import MapaEspana from '../components/MapaEspana'
import Pregunta from '../components/Pregunta'
import { num } from '../constants'
import { useJugador } from '../context/jugador'
import { POR_ID } from '../datos/mapa'
import { db, marcarVistos, registrarPartida, vecesVisto } from '../db/db'
import {
  atacables, clasificacion, continuar, decidirCpu, esValida, NIVELES, nuevaConquista, pasar, preguntar, reforzables, responder,
  respuestaCpu, sacarPregunta, type Accion, type EstadoC, type NivelCpu,
} from '../juegos/conquista'
import '../styles/Conquista.css'

const NOMBRES_CPU = ['Viriato', 'Isabel', 'Almanzor']
const RONDAS = [6, 10, 15]

function Preparar({ alEmpezar }: { alEmpezar: (e: EstadoC) => void }) {
  const jugador = useJugador()
  const guardada = useLiveQuery(() => db.guardadas.get(jugador.id), [jugador.id])
  const [nombre, setNombre] = useState(jugador.nombre)
  const [rivales, setRivales] = useState<{ nombre: string; tipo: 'cpu' | 'humano' }[]>([{ nombre: NOMBRES_CPU[0], tipo: 'cpu' }, { nombre: NOMBRES_CPU[1], tipo: 'cpu' }])
  const [nivel, setNivel] = useState<NivelCpu>('normal')
  const [rondas, setRondas] = useState(10)
  const cambiar = (i: number, c: Partial<(typeof rivales)[number]>) => setRivales(rivales.map((r, j) => (j === i ? { ...r, ...c } : r)))
  const numero = (n: number) => setRivales(Array.from({ length: n }, (_, i) => rivales[i] ?? { nombre: NOMBRES_CPU[i], tipo: 'cpu' }))

  return (
    <section className="pagina preparar">
      <h1>Conquista España</h1>
      <ul className="reglas">
        <li>En tu turno tienes 3 acciones: atacar una comunidad vecina o reforzar una tuya.</li>
        <li>Cada acción es una pregunta de cultura general de España, con 20 segundos para responder.</li>
        <li>Si aciertas, quitas un escudo al rival y, si era el último, la comunidad es tuya. Si fallas, pierdes el turno.</li>
        <li>Gana quien conquiste todo el mapa o tenga más comunidades en la última ronda.</li>
      </ul>
      {guardada && <div className="guardada">
        <p>Tienes una partida a medias en la ronda {guardada.estado.ronda} de {guardada.estado.maxRondas}.</p>
        <button className="btn" onClick={() => alEmpezar(guardada.estado)}>Continuar partida</button>
      </div>}
      <form onSubmit={(ev) => {
        ev.preventDefault()
        alEmpezar(nuevaConquista(crypto.randomUUID(), [
          { nombre: nombre.trim() || 'Jugador', tipo: 'humano' },
          ...rivales.map((r, i) => ({ ...r, nombre: r.nombre.trim() || `Rival ${i + 1}` })),
        ], nivel, rondas))
      }}>
        <label className="campo">Tu nombre<input value={nombre} maxLength={16} onChange={(ev) => setNombre(ev.target.value)} /></label>
        <fieldset className="opciones"><legend>Rivales</legend>
          {[1, 2, 3].map((n) => <label key={n} className="opcion"><input type="radio" name="n" checked={rivales.length === n} onChange={() => numero(n)} /><span><strong>{n}</strong></span></label>)}
        </fieldset>
        {rivales.map((r, i) => (
          <div key={i} className="rival">
            <label className="campo">Rival {i + 1}<input value={r.nombre} maxLength={16} onChange={(ev) => cambiar(i, { nombre: ev.target.value })} /></label>
            <label className="campo">Juega<select value={r.tipo} onChange={(ev) => cambiar(i, { tipo: ev.target.value as 'cpu' | 'humano' })}>
              <option value="cpu">La máquina</option><option value="humano">Una persona aquí</option>
            </select></label>
          </div>
        ))}
        <fieldset className="opciones"><legend>Nivel de la máquina</legend>
          {(Object.keys(NIVELES) as NivelCpu[]).map((n) => <label key={n} className="opcion"><input type="radio" name="nivel" checked={nivel === n} onChange={() => setNivel(n)} />
            <span><strong>{NIVELES[n].nombre}</strong><small>+{NIVELES[n].bonus} pts si ganas</small></span></label>)}
        </fieldset>
        <fieldset className="opciones"><legend>Rondas</legend>
          {RONDAS.map((n) => <label key={n} className="opcion"><input type="radio" name="rondas" checked={rondas === n} onChange={() => setRondas(n)} /><span><strong>{n}</strong></span></label>)}
        </fieldset>
        <button className={`btn ${guardada ? 'btn-sec' : ''}`}>{guardada ? 'Empezar otra y borrar la guardada' : 'Empezar'}</button>
      </form>
    </section>
  )
}

function Partida({ inicial, alSalir }: { inicial: EstadoC; alSalir: () => void }) {
  const { id: perfilId } = useJugador()
  const [e, setE] = useState(inicial)
  const [sel, setSel] = useState<string | null>(null)
  const [rapida, setRapida] = useState(false)
  const vistas = useRef<Record<number, number>>({})
  useEffect(() => { window.scrollTo(0, 0) }, [])
  useEffect(() => { void vecesVisto(perfilId, 'pregunta').then((v) => { vistas.current = v }) }, [perfilId])

  const actuar = useCallback((estado: EstadoC, a: Accion) => {
    const p = sacarPregunta(estado, vistas.current)
    void marcarVistos(perfilId, [`pregunta:${p.pregunta}`])
    setSel(null)
    setE(preguntar(estado, a, p))
  }, [perfilId])

  const actual = e.jugadores[e.turno]
  const esCpu = actual.tipo === 'cpu'

  useEffect(() => {
    if (!esCpu || e.fase === 'fin') return
    const t = setTimeout(() => {
      if (e.fase === 'elegir') actuar(e, decidirCpu(e))
      else if (e.fase === 'pregunta') setE(responder(e, respuestaCpu(e)))
      else setE(continuar(e))
    }, (e.fase === 'elegir' ? 900 : 1800) / (rapida ? 4 : 1))
    return () => clearTimeout(t)
  }, [e, esCpu, rapida, actuar])

  useEffect(() => {
    void (e.fase === 'fin' ? db.guardadas.delete(perfilId) : db.guardadas.put({ perfilId, estado: e }))
    const yo = e.jugadores[0]
    if (!yo.puntos) return
    const puesto = e.fase !== 'fin' ? 'Sin terminar' : e.ganador === 0 ? 'Victoria' : e.ganador === null ? 'Empate' : 'Derrota'
    const comunidades = clasificacion(e).find((c) => c.i === 0)!.comunidades
    void registrarPartida({ id: e.id, perfilId, juego: 'conquista', puntos: yo.puntos, detalle: `${puesto} · ${comunidades} comunidades` })
  }, [e, perfilId])

  const turnoHumano = !esCpu && e.fase === 'elegir'
  const ataques = turnoHumano ? atacables(e) : []
  const refuerzos = turnoHumano ? reforzables(e) : []
  const accion: Accion | null = sel ? { tipo: ataques.includes(sel) ? 'atacar' : 'reforzar', objetivo: sel } : null
  const valida = accion && esValida(e, accion)

  const pregunta = e.enCurso && <Pregunta key={`${e.id}-${e.enCurso.pregunta}-${e.turno}`} estado={e} activa={!esCpu}
    alResponder={(o) => setE((p) => responder(p, o))} alContinuar={() => setE((p) => continuar(p))} />

  return (
    <section className="pagina ancha">
      <h1 className="titulo-juego">Conquista España</h1>
      <div className="conquista">
        <MapaEspana estado={e} activos={[...ataques, ...refuerzos]} ataques={ataques} seleccion={e.enCurso?.objetivo ?? sel} alElegir={setSel} />
        <aside className="panel">
          <ol className="jugadores">
            {e.jugadores.map((j, i) => {
              const c = clasificacion(e).find((x) => x.i === i)!
              return <li key={i} className={`j${i} ${i === e.turno && e.fase !== 'fin' ? 'activo' : ''} ${c.comunidades ? '' : 'fuera'}`}>
                <i className="ficha" /><strong>{j.nombre}</strong><span>{c.comunidades ? `${c.comunidades} com.` : 'Eliminado'}</span><span>{num(j.puntos)} pts</span>
              </li>
            })}
          </ol>
          {e.fase === 'fin' ? <div className="final" role="status">
            <h2>{e.ganador === null ? '¡Empate!' : `¡Gana ${e.jugadores[e.ganador].nombre}!`}</h2>
            <p>{e.jugadores[0].nombre} suma {num(e.jugadores[0].puntos)} puntos a su saldo, con {e.jugadores[0].aciertos} aciertos y {e.jugadores[0].fallos} fallos.</p>
            <div className="fila izq"><button className="btn" onClick={alSalir}>Nueva partida</button><Link className="btn btn-sec" to="/pixel-art">Canjear puntos</Link></div>
          </div> : <>
            <p className="ronda" aria-live="polite">Ronda {e.ronda} de {e.maxRondas} · Turno de <strong>{actual.nombre}</strong>{e.fase === 'elegir' && <> · {e.acciones} {e.acciones === 1 ? 'acción' : 'acciones'}</>}</p>
            {turnoHumano && <div className="acciones">
              {accion && valida ? <>
                <p>{accion.tipo === 'atacar'
                  ? <>{POR_ID[sel!].nombre} es de {e.jugadores[e.territorios[sel!].dueno].nombre} y tiene {e.territorios[sel!].escudos} {e.territorios[sel!].escudos === 1 ? 'escudo' : 'escudos'}.</>
                  : <>{POR_ID[sel!].nombre} es tuya y tiene {e.territorios[sel!].escudos} de 3 escudos.</>}</p>
                <div className="fila izq">
                  <button className="btn" onClick={() => actuar(e, accion)}>{accion.tipo === 'atacar' ? 'Atacar' : 'Reforzar'} {POR_ID[sel!].nombre}</button>
                  <button className="btn btn-sec" onClick={() => setSel(null)}>Cancelar</button>
                </div>
              </> : <>
                <p>Elige en el mapa o aquí a quién atacar:</p>
                <div className="chips">{ataques.map((id) => <button key={id} className={`chip j${e.territorios[id].dueno}`} onClick={() => setSel(id)}><i className="ficha" />{POR_ID[id].nombre}</button>)}</div>
                <p>También puedes tocar una comunidad tuya para reforzarla.</p>
                <button className="btn btn-sec" onClick={() => { setSel(null); setE(pasar(e)) }}>Pasar turno</button>
              </>}
            </div>}
            {esCpu && <>
              <label className="casilla"><input type="checkbox" checked={rapida} onChange={(ev) => setRapida(ev.target.checked)} /> Acelerar a la máquina</label>
              {pregunta ?? <p>{actual.nombre} está pensando…</p>}
            </>}
          </>}
          {e.historial.length > 0 && <div className="historial"><h2>Últimos movimientos</h2><ul>{e.historial.slice(0, 5).map((h, i) => <li key={e.historial.length - i}>{h}</li>)}</ul></div>}
          {e.fase !== 'fin' && <button className="enlace" onClick={alSalir}>Salir (la partida queda guardada)</button>}
        </aside>
      </div>
      <Dialog.Root open={!esCpu && !!e.enCurso}>
        <Dialog.Portal>
          <Dialog.Overlay className="MobileNavSheet-overlay" />
          <Dialog.Content className="modal" aria-describedby={undefined} onEscapeKeyDown={(ev) => ev.preventDefault()}>
            <Dialog.Title className="modal-titulo">{e.enCurso && `${e.enCurso.tipo === 'atacar' ? 'Ataque a' : 'Refuerzo de'} ${POR_ID[e.enCurso.objetivo].nombre}`}</Dialog.Title>
            {pregunta}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  )
}

export default function Conquista() {
  const [partida, setPartida] = useState<EstadoC | null>(null)
  return partida ? <Partida key={partida.id} inicial={partida} alSalir={() => setPartida(null)} /> : <Preparar alEmpezar={setPartida} />
}
