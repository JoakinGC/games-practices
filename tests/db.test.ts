import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { canjear, db, marcarVistos, registrarPartida, SaldoInsuficiente, vecesVisto } from '../src/db/db'
import { PALETAS, pixelar } from '../src/lib/pixelart'

const partida = (puntos: number, id = 'p1') => registrarPartida({ id, perfilId: 'local', juego: 'hidden-words', puntos, detalle: '' })
const lado = 32
const foto = Array.from({ length: lado * lado * 4 }, (_, i) => (i % 4 === 3 ? 255 : (i * 7) % 256))
const arte = pixelar(foto, lado, 16, null)

beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())) })

it('abona solo la diferencia aunque se guarde varias veces a la vez', async () => {
  await Promise.all([partida(50), partida(50), partida(80)])
  await partida(80); await partida(20, 'p2')
  expect(await db.perfiles.get('local')).toMatchObject({ saldo: 100, total: 100 })
})
it('canjear cobra una vez y nunca deja saldo negativo', async () => {
  await partida(200)
  const r = await Promise.allSettled([canjear('local', arte, 150), canjear('local', arte, 150)])
  expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
  expect((r.find((x) => x.status === 'rejected') as PromiseRejectedResult).reason).toBeInstanceOf(SaldoInsuficiente)
  expect(await db.perfiles.get('local')).toMatchObject({ saldo: 50, total: 200 })
  expect(await db.obras.count()).toBe(1)
})
it('los vistos se separan por prefijo y jugador', async () => {
  await marcarVistos('local', ['palabra:Uva', 'palabra:Uva', 'pregunta:3'])
  await marcarVistos('otro', ['palabra:Uva'])
  expect(await vecesVisto('local', 'palabra')).toEqual({ Uva: 2 })
  expect(await vecesVisto('local', 'pregunta')).toEqual({ 3: 1 })
})
it('pixel art: tamaño correcto e índices dentro de la paleta', () => {
  for (const p of PALETAS) for (const t of [16, 32, 48, 64]) for (const tramado of [false, true]) {
    const a = pixelar(foto, lado, t, p.colores, tramado)
    expect(a.pixeles).toHaveLength(t * t)
    expect(a.pixeles.every((k) => k >= 0 && k < a.paleta.length)).toBe(true)
  }
  const liso = pixelar(Array.from({ length: 64 }, (_, i) => (i % 4 === 3 ? 255 : 10)), 4, 2, null)
  expect(liso.paleta).toEqual(['#0a0a0a'])
})
