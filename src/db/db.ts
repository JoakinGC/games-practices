import Dexie, { type EntityTable, type Table } from 'dexie'
import type { EstadoC } from '../juegos/conquista'
import type { PixelArt } from '../lib/pixelart'

export type Juego = 'hidden-words' | 'conquista'
export type Perfil = { id: string; /** Puntos disponibles para gastar. */ saldo: number; /** Puntos ganados en total. */ total: number; avatar?: number }
export type Partida = { id: string; perfilId: string; juego: Juego; puntos: number; detalle: string; fecha: number }
export type Obra = PixelArt & { id: number; perfilId: string; coste: number; fecha: number }
export type Visto = { perfilId: string; clave: string; veces: number }

// Todo se guarda en el IndexedDB de este navegador: no hay servidor.
export const db = new Dexie('room-game') as Dexie & {
  perfiles: EntityTable<Perfil, 'id'>
  partidas: EntityTable<Partida, 'id'>
  obras: EntityTable<Obra, 'id'>
  vistos: Table<Visto, [string, string]>
  guardadas: Table<{ perfilId: string; estado: EstadoC }, string>
}
db.version(1).stores({
  perfiles: 'id',
  partidas: 'id, perfilId, [perfilId+juego]',
  obras: '++id, perfilId',
  vistos: '[perfilId+clave]',
  guardadas: 'perfilId',
})

const perfilDe = async (id: string): Promise<Perfil> => (await db.perfiles.get(id)) ?? { id, saldo: 0, total: 0 }

/**
 * Guarda el marcador de una partida y abona solo lo que haya subido desde la última vez,
 * así que se puede llamar tras cada ronda sin cobrar dos veces.
 */
export const registrarPartida = (p: Omit<Partida, 'fecha'>) =>
  db.transaction('rw', db.partidas, db.perfiles, async () => {
    const previa = await db.partidas.get(p.id)
    const puntos = Math.max(p.puntos, previa?.puntos ?? 0)
    const sube = puntos - (previa?.puntos ?? 0)
    await db.partidas.put({ ...p, puntos, fecha: previa?.fecha ?? Date.now() })
    const perfil = await perfilDe(p.perfilId)
    await db.perfiles.put({ ...perfil, saldo: perfil.saldo + sube, total: perfil.total + sube })
  })

export class SaldoInsuficiente extends Error {}

/** Cobra y guarda la obra en la misma transacción: o pasan las dos cosas o ninguna. */
export const canjear = (perfilId: string, arte: PixelArt, coste: number) =>
  db.transaction('rw', db.perfiles, db.obras, async () => {
    const perfil = await perfilDe(perfilId)
    if (perfil.saldo < coste) throw new SaldoInsuficiente()
    await db.perfiles.put({ ...perfil, saldo: perfil.saldo - coste })
    return db.obras.add({ ...arte, perfilId, coste, fecha: Date.now() })
  })

export const ponerAvatar = (perfilId: string, avatar: number | undefined) =>
  db.transaction('rw', db.perfiles, async () => { await db.perfiles.put({ ...(await perfilDe(perfilId)), avatar }) })

export const marcarVistos = (perfilId: string, claves: string[]) =>
  db.transaction('rw', db.vistos, async () => {
    for (const clave of claves) {
      const v = await db.vistos.get([perfilId, clave])
      await db.vistos.put({ perfilId, clave, veces: (v?.veces ?? 0) + 1 })
    }
  })

/** Veces que ha salido cada elemento con ese prefijo ("palabra", "pregunta"). */
export async function vecesVisto(perfilId: string, prefijo: string): Promise<Record<string, number>> {
  const filas = await db.vistos.where('[perfilId+clave]').between([perfilId, `${prefijo}:`], [perfilId, `${prefijo}:\uffff`]).toArray()
  return Object.fromEntries(filas.map((f) => [f.clave.slice(prefijo.length + 1), f.veces]))
}
