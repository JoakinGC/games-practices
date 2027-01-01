import { createContext, use } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

export type Jugador = {
  /** Id de Clerk si hay sesión; si no, "local". Separa los datos de cada cuenta. */
  id: string
  nombre: string
  foto: string | null
}
export const CLERK_KEY: string | undefined = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || undefined
export const JUGADOR_LOCAL: Jugador = { id: 'local', nombre: 'Jugador', foto: null }
export const JugadorContext = createContext<Jugador>(JUGADOR_LOCAL)

export const useJugador = () => use(JugadorContext)

export function usePerfil() {
  const { id } = useJugador()
  return useLiveQuery(async () => {
    const perfil = (await db.perfiles.get(id)) ?? { id, saldo: 0, total: 0, avatar: undefined }
    return { ...perfil, obra: perfil.avatar === undefined ? undefined : await db.obras.get(perfil.avatar) }
  }, [id])
}
