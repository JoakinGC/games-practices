// Aleatoriedad común a los dos juegos. `Azar` se puede sustituir en los tests.
export type Azar = () => number

export const azar: Azar = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32

export const entero = (max: number, r: Azar = azar) => Math.floor(r() * max)
export const elegir = <T,>(xs: readonly T[], r: Azar = azar): T => xs[entero(xs.length, r)]

/** Fisher-Yates: todas las ordenaciones son igual de probables. */
export function barajar<T>(xs: readonly T[], r: Azar = azar): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = entero(i + 1, r)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** n elementos al azar, dando prioridad a los que menos veces han salido. */
export function elegirMenosVistos<T>(xs: readonly T[], n: number, veces: (x: T) => number, r: Azar = azar): T[] {
  return barajar(xs, r).sort((a, b) => veces(a) - veces(b)).slice(0, n)
}
