import { barajar, type Azar, azar } from '../lib/azar'

export type Dificultad = 'facil' | 'normal' | 'dificil'
export const DIFICULTADES: Record<Dificultad, { nombre: string; vidas: number; segPorCarta: number; mult: number }> = {
  facil: { nombre: 'Fácil', vidas: 4, segPorCarta: 1.2, mult: 1 },
  normal: { nombre: 'Normal', vidas: 3, segPorCarta: 0.8, mult: 1.5 },
  dificil: { nombre: 'Difícil', vidas: 2, segPorCarta: 0.5, mult: 2 },
}
const CARTAS = [6, 8, 9, 12, 12, 16]

export type Carta = { palabra: string; acertada: boolean }
export type Fase = 'memorizar' | 'jugar' | 'rondaSuperada' | 'fin'
export type EstadoHW = {
  id: string
  dificultad: Dificultad
  ronda: number
  fase: Fase
  cartas: Carta[]
  /** Índices de las cartas en el orden en que se van a pedir. */
  orden: number[]
  paso: number
  vidas: number
  racha: number
  mejorRacha: number
  puntos: number
  /** Carta fallada que se enseña un momento; mientras tanto no se puede jugar. */
  fallo: number | null
}

export const numCartas = (ronda: number) => CARTAS[Math.min(ronda, CARTAS.length) - 1]
export const segundosMemoria = (d: Dificultad, ronda: number) =>
  Math.max(3, Math.round(numCartas(ronda) * DIFICULTADES[d].segPorCarta * 0.95 ** (ronda - 1)))
export const puntosAcierto = (d: Dificultad, racha: number) =>
  Math.round(10 * DIFICULTADES[d].mult * (1 + Math.min(racha, 5) * 0.2))
export const bonusRonda = (d: Dificultad, vidas: number) => Math.round(vidas * 5 * DIFICULTADES[d].mult)

function repartir(palabras: string[], r: Azar) {
  return {
    cartas: barajar(palabras, r).map((palabra) => ({ palabra, acertada: false })),
    orden: barajar(palabras.map((_, i) => i), r),
    paso: 0,
    fallo: null,
    fase: 'memorizar' as const,
  }
}

export const nuevaPartidaHW = (id: string, dificultad: Dificultad, palabras: string[], r: Azar = azar): EstadoHW => ({
  id, dificultad, ronda: 1, vidas: DIFICULTADES[dificultad].vidas, racha: 0, mejorRacha: 0, puntos: 0,
  ...repartir(palabras, r),
})

export const siguienteRonda = (e: EstadoHW, palabras: string[], r: Azar = azar): EstadoHW =>
  e.fase !== 'rondaSuperada' ? e : { ...e, ronda: e.ronda + 1, ...repartir(palabras, r) }

export const empezarAJugar = (e: EstadoHW): EstadoHW => (e.fase === 'memorizar' ? { ...e, fase: 'jugar' } : e)

export function tocarCarta(e: EstadoHW, i: number): EstadoHW {
  if (e.fase !== 'jugar' || e.fallo !== null || !e.cartas[i] || e.cartas[i].acertada) return e
  if (i !== e.orden[e.paso]) return { ...e, fallo: i, vidas: e.vidas - 1, racha: 0 }
  const cartas = e.cartas.map((c, j) => (j === i ? { ...c, acertada: true } : c))
  const racha = e.racha + 1
  const paso = e.paso + 1
  const completa = paso === e.orden.length
  return {
    ...e, cartas, racha, paso,
    mejorRacha: Math.max(e.mejorRacha, racha),
    puntos: e.puntos + puntosAcierto(e.dificultad, e.racha) + (completa ? bonusRonda(e.dificultad, e.vidas) : 0),
    fase: completa ? 'rondaSuperada' : 'jugar',
  }
}

export const taparFallo = (e: EstadoHW): EstadoHW =>
  e.fallo === null ? e : { ...e, fallo: null, fase: e.vidas <= 0 ? 'fin' : e.fase }
