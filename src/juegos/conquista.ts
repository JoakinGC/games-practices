import { COMUNIDADES, POR_ID } from '../datos/mapa'
import { PREGUNTAS } from '../datos/preguntas'
import { azar, barajar, elegir, elegirMenosVistos, type Azar } from '../lib/azar'

export const MAX_ESCUDOS = 3
export const ACCIONES_POR_TURNO = 3
export const SEGUNDOS = 20
export type NivelCpu = 'facil' | 'normal' | 'dificil'
export const NIVELES: Record<NivelCpu, { nombre: string; acierto: number; bonus: number }> = {
  facil: { nombre: 'Fácil', acierto: 0.45, bonus: 50 },
  normal: { nombre: 'Normal', acierto: 0.6, bonus: 100 },
  dificil: { nombre: 'Difícil', acierto: 0.78, bonus: 150 },
}

export type Jugador = { nombre: string; tipo: 'humano' | 'cpu'; puntos: number; aciertos: number; fallos: number }
export type Territorio = { dueno: number; escudos: number }
export type Accion = { tipo: 'atacar' | 'reforzar'; objetivo: string }
export type PreguntaEnCurso = Accion & { pregunta: number; /** orden[posición en pantalla] = opción original; la 0 es la correcta */ orden: number[] }
export type Resultado = { elegida: number | null; correcta: boolean; conquista: boolean }
export type EstadoC = {
  id: string
  jugadores: Jugador[]
  nivel: NivelCpu
  territorios: Record<string, Territorio>
  turno: number
  ronda: number
  maxRondas: number
  acciones: number
  fase: 'elegir' | 'pregunta' | 'resultado' | 'fin'
  enCurso: PreguntaEnCurso | null
  resultado: Resultado | null
  usadas: number[]
  historial: string[]
  /** Índice del ganador, o null si hay empate o la partida sigue. */
  ganador: number | null
}

export function nuevaConquista(
  id: string, jugadores: Pick<Jugador, 'nombre' | 'tipo'>[], nivel: NivelCpu, maxRondas: number, r: Azar = azar,
): EstadoC {
  const n = jugadores.length
  const territorios: EstadoC['territorios'] = {}
  // Se reparte empezando por el último: si sobran comunidades, compensan jugar más tarde.
  barajar(COMUNIDADES, r).forEach((c, i) => { territorios[c.id] = { dueno: n - 1 - (i % n), escudos: 1 } })
  return {
    id, nivel, maxRondas, territorios, turno: 0, ronda: 1, acciones: ACCIONES_POR_TURNO, fase: 'elegir',
    jugadores: jugadores.map((j) => ({ ...j, puntos: 0, aciertos: 0, fallos: 0 })),
    enCurso: null, resultado: null, usadas: [], historial: [], ganador: null,
  }
}

export const propias = (e: EstadoC, j: number) => COMUNIDADES.filter((c) => e.territorios[c.id].dueno === j).map((c) => c.id)
export const atacables = (e: EstadoC, j = e.turno) =>
  COMUNIDADES.filter((c) => e.territorios[c.id].dueno !== j && c.vecinos.some((v) => e.territorios[v].dueno === j)).map((c) => c.id)
export const reforzables = (e: EstadoC, j = e.turno) => propias(e, j).filter((id) => e.territorios[id].escudos < MAX_ESCUDOS)
export const esValida = (e: EstadoC, a: Accion) =>
  e.fase === 'elegir' && (a.tipo === 'atacar' ? atacables(e) : reforzables(e)).includes(a.objetivo)

/** Pregunta al azar: no se repite en la partida y prioriza las menos vistas en partidas anteriores. */
export function sacarPregunta(e: EstadoC, vistas: Record<number, number> = {}, r: Azar = azar) {
  const ids = PREGUNTAS.map((_, i) => i)
  const libres = ids.filter((i) => !e.usadas.includes(i))
  const [pregunta] = elegirMenosVistos(libres.length ? libres : ids, 1, (i) => vistas[i] ?? 0, r)
  return { pregunta, orden: barajar([0, 1, 2, 3], r) }
}

export function preguntar(e: EstadoC, a: Accion, p: { pregunta: number; orden: number[] }): EstadoC {
  if (!esValida(e, a)) return e
  const repetida = e.usadas.includes(p.pregunta)
  return { ...e, fase: 'pregunta', enCurso: { ...a, ...p }, usadas: repetida ? [p.pregunta] : [...e.usadas, p.pregunta] }
}

/** `elegida` es la posición en pantalla; null = se acabó el tiempo. */
export function responder(e: EstadoC, elegida: number | null): EstadoC {
  if (e.fase !== 'pregunta' || !e.enCurso) return e
  const { tipo, objetivo, pregunta, orden } = e.enCurso
  const correcta = elegida !== null && orden[elegida] === 0
  const t = e.territorios[objetivo]
  const conquista = correcta && tipo === 'atacar' && t.escudos === 1
  const territorios = !correcta ? e.territorios : {
    ...e.territorios,
    [objetivo]: conquista ? { dueno: e.turno, escudos: 1 } : { ...t, escudos: t.escudos + (tipo === 'atacar' ? -1 : 1) },
  }
  const jugadores = e.jugadores.map((j, i) => i !== e.turno ? j : {
    ...j,
    aciertos: j.aciertos + (correcta ? 1 : 0),
    fallos: j.fallos + (correcta ? 0 : 1),
    puntos: j.puntos + (correcta ? 10 * PREGUNTAS[pregunta].dif + (conquista ? 15 : 0) : 0),
  })
  const quien = e.jugadores[e.turno].nombre
  const donde = POR_ID[objetivo].nombre
  const linea = !correcta ? `${quien} falla en ${donde}`
    : conquista ? `${quien} conquista ${donde}`
    : tipo === 'atacar' ? `${quien} debilita ${donde}` : `${quien} refuerza ${donde}`
  return {
    ...e, territorios, jugadores, fase: 'resultado', acciones: correcta ? e.acciones - 1 : 0,
    resultado: { elegida, correcta, conquista }, historial: [linea, ...e.historial].slice(0, 30),
  }
}

export function clasificacion(e: EstadoC) {
  return e.jugadores.map((j, i) => {
    const suyas = propias(e, i)
    return { i, jugador: j, comunidades: suyas.length, escudos: suyas.reduce((s, id) => s + e.territorios[id].escudos, 0) }
  }).sort((a, b) => b.comunidades - a.comunidades || b.escudos - a.escudos)
}

function terminar(e: EstadoC): EstadoC {
  const [a, b] = clasificacion(e)
  const empate = a.comunidades === b.comunidades && a.escudos === b.escudos
  const ganador = empate ? null : a.i
  const jugadores = e.jugadores.map((j, i) => (i === ganador ? { ...j, puntos: j.puntos + NIVELES[e.nivel].bonus } : j))
  return { ...e, jugadores, ganador, fase: 'fin', enCurso: null, resultado: null }
}

function pasarTurno(e: EstadoC): EstadoC {
  let turno = e.turno
  let ronda = e.ronda
  do {
    turno = (turno + 1) % e.jugadores.length
    if (turno === 0) ronda++
  } while (!propias(e, turno).length)
  if (ronda > e.maxRondas) return terminar(e)
  return { ...e, turno, ronda, acciones: ACCIONES_POR_TURNO, fase: 'elegir', enCurso: null, resultado: null }
}

/** Cierra el resultado de la pregunta: sigue el mismo jugador, pasa el turno o acaba la partida. */
export function continuar(e: EstadoC): EstadoC {
  if (e.fase !== 'resultado') return e
  const vivos = e.jugadores.filter((_, i) => propias(e, i).length)
  if (vivos.length === 1 || !vivos.some((j) => j.tipo === 'humano')) return terminar(e)
  return e.acciones > 0 ? { ...e, fase: 'elegir', enCurso: null, resultado: null } : pasarTurno(e)
}

export const pasar = (e: EstadoC): EstadoC => (e.fase === 'elegir' ? pasarTurno(e) : e)

export function decidirCpu(e: EstadoC, r: Azar = azar): Accion {
  const blancos = atacables(e)
  const frontera = reforzables(e).filter((id) => POR_ID[id].vecinos.some((v) => e.territorios[v].dueno !== e.turno))
  if (frontera.length && r() < 0.2) return { tipo: 'reforzar', objetivo: elegir(frontera, r) }
  const min = Math.min(...blancos.map((id) => e.territorios[id].escudos))
  return { tipo: 'atacar', objetivo: elegir(blancos.filter((id) => e.territorios[id].escudos === min), r) }
}

export function respuestaCpu(e: EstadoC, r: Azar = azar): number {
  const { pregunta, orden } = e.enCurso!
  const p = NIVELES[e.nivel].acierto - (PREGUNTAS[pregunta].dif - 2) * 0.12
  return orden.indexOf(r() < p ? 0 : 1 + Math.floor(r() * 3))
}
