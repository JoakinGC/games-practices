import { describe, expect, it } from 'vitest'
import { COMUNIDADES, POR_ID } from '../src/datos/mapa'
import { PALABRAS } from '../src/datos/palabras'
import { PREGUNTAS } from '../src/datos/preguntas'
import { barajar, elegirMenosVistos } from '../src/lib/azar'
import * as C from '../src/juegos/conquista'
import * as H from '../src/juegos/hiddenWords'

describe('datos', () => {
  it('palabras únicas y suficientes', () => {
    expect(new Set(PALABRAS).size).toBe(PALABRAS.length)
    expect(PALABRAS.length).toBeGreaterThan(200)
  })
  it('preguntas únicas con 4 opciones distintas', () => {
    expect(new Set(PREGUNTAS.map((p) => p.texto)).size).toBe(PREGUNTAS.length)
    for (const p of PREGUNTAS) expect(new Set(p.opciones).size, p.texto).toBe(4)
  })
  it('mapa: 17 comunidades, vecindad simétrica y todo conectado', () => {
    expect(COMUNIDADES).toHaveLength(17)
    for (const c of COMUNIDADES) for (const v of c.vecinos) expect(POR_ID[v].vecinos).toContain(c.id)
    const vistos = new Set(['13'])
    for (const id of vistos) POR_ID[id].vecinos.forEach((v) => vistos.add(v))
    expect(vistos.size).toBe(17)
  })
})

describe('azar', () => {
  it('baraja de forma uniforme', () => {
    const n = 12000, cuenta: Record<string, number> = {}
    for (let i = 0; i < n; i++) { const k = barajar([1, 2, 3]).join(''); cuenta[k] = (cuenta[k] ?? 0) + 1 }
    expect(Object.keys(cuenta)).toHaveLength(6)
    for (const v of Object.values(cuenta)) expect(Math.abs(v - n / 6)).toBeLessThan(300)
  })
  it('prioriza lo menos visto', () => {
    expect(elegirMenosVistos(['a', 'b', 'c'], 2, (x) => (x === 'b' ? 3 : 0)).sort()).toEqual(['a', 'c'])
  })
})

describe('Hidden Words', () => {
  const nueva = (d: H.Dificultad = 'normal') => H.empezarAJugar(H.nuevaPartidaHW('x', d, PALABRAS.slice(0, 6)))
  it('ronda perfecta: cuenta todos los aciertos, el último incluido', () => {
    let e = nueva('facil')
    for (const i of [...e.orden]) e = H.tocarCarta(e, i)
    expect(e.fase).toBe('rondaSuperada')
    expect(e.puntos).toBe(10 + 12 + 14 + 16 + 18 + 20 + 20)
    expect(H.siguienteRonda(e, PALABRAS.slice(0, 8))).toMatchObject({ ronda: 2, fase: 'memorizar', puntos: 110 })
  })
  it('fallar quita vida, bloquea hasta tapar y acaba sin vidas', () => {
    let e = nueva('dificil')
    const mala = e.orden[1]
    e = H.tocarCarta(e, mala)
    expect(e).toMatchObject({ vidas: 1, racha: 0, fallo: mala })
    expect(H.tocarCarta(e, e.orden[0])).toBe(e)
    e = H.taparFallo(H.tocarCarta(H.taparFallo(e), mala))
    expect(e.fase).toBe('fin')
  })
  it('no deja jugar mientras se memoriza', () => {
    const e = H.nuevaPartidaHW('x', 'normal', PALABRAS.slice(0, 6))
    expect(H.tocarCarta(e, e.orden[0])).toBe(e)
  })
})

describe('Conquista', () => {
  const jug = (n: number) => Array.from({ length: n }, (_, i) => ({ nombre: `J${i}`, tipo: i ? 'cpu' as const : 'humano' as const }))
  const bien = (e: C.EstadoC) => C.responder(e, e.enCurso!.orden.indexOf(0))
  const mal = (e: C.EstadoC) => C.responder(e, e.enCurso!.orden.indexOf(1))
  const atacar = (e: C.EstadoC) => C.preguntar(e, { tipo: 'atacar', objetivo: C.atacables(e)[0] }, C.sacarPregunta(e))

  it('acertar conquista; fallar y agotar el tiempo pasan el turno', () => {
    const e = C.nuevaConquista('x', jug(2), 'normal', 10)
    const objetivo = C.atacables(e)[0]
    const r = bien(atacar(e))
    expect(r.territorios[objetivo]).toEqual({ dueno: 0, escudos: 1 })
    expect(C.continuar(r)).toMatchObject({ turno: 0, acciones: 2, fase: 'elegir' })
    expect(C.continuar(mal(atacar(e))).turno).toBe(1)
    expect(C.continuar(C.responder(atacar(e), null)).turno).toBe(1)
  })
  it('reforzar suma escudo y atacar un reforzado solo lo debilita', () => {
    const e = C.nuevaConquista('x', jug(2), 'normal', 10)
    const mia = C.propias(e, 0)[0]
    expect(bien(C.preguntar(e, { tipo: 'reforzar', objetivo: mia }, C.sacarPregunta(e))).territorios[mia].escudos).toBe(2)
    const suya = C.atacables(e)[0]
    const f = { ...e, territorios: { ...e.territorios, [suya]: { dueno: 1, escudos: 2 } } }
    expect(bien(C.preguntar(f, { tipo: 'atacar', objetivo: suya }, C.sacarPregunta(f))).territorios[suya]).toEqual({ dueno: 1, escudos: 1 })
  })
  it('rechaza atacar lo propio o lo que no es vecino', () => {
    const e = C.nuevaConquista('x', jug(2), 'normal', 10)
    for (const c of COMUNIDADES) if (!C.atacables(e).includes(c.id)) expect(C.preguntar(e, { tipo: 'atacar', objetivo: c.id }, C.sacarPregunta(e))).toBe(e)
  })
  it('90 partidas al azar terminan siempre, sin repetir pregunta ni perder comunidades', () => {
    for (let k = 0; k < 90; k++) {
      let e = C.nuevaConquista('x', jug(2 + (k % 3)), (['facil', 'normal', 'dificil'] as const)[Math.floor(k / 3) % 3], 6, Math.random)
      for (let pasos = 0; e.fase !== 'fin'; pasos++) {
        if (pasos > 2000) throw new Error('partida infinita')
        if (e.fase === 'elegir') {
          const previas = e.usadas.length
          e = C.preguntar(e, C.decidirCpu(e, Math.random), C.sacarPregunta(e, {}, Math.random))
          if (e.fase !== 'pregunta') throw new Error('la máquina eligió una acción no válida')
          if (previas < PREGUNTAS.length && new Set(e.usadas).size !== previas + 1) throw new Error('pregunta repetida')
        } else if (e.fase === 'pregunta') e = C.responder(e, C.respuestaCpu(e, Math.random))
        else e = C.continuar(e)
      }
      expect(Object.values(e.territorios).every((t) => t.escudos >= 1 && t.escudos <= 3)).toBe(true)
      expect(Object.keys(e.territorios)).toHaveLength(17)
    }
  })
})
