import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { ClerkProvider, useUser } from '@clerk/clerk-react'
import { CLERK_KEY, JUGADOR_LOCAL, JugadorContext } from './jugador'

function ConClerk({ children }: { children: ReactNode }) {
  const { isLoaded, user } = useUser()
  const [esperar, setEsperar] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setEsperar(false), 4000) // sin conexión se juega en local
    return () => clearTimeout(t)
  }, [])
  if (!isLoaded && esperar) return <p className="cargando">Cargando…</p>
  const jugador = user
    ? { id: user.id, nombre: user.firstName || user.username || 'Jugador', foto: user.imageUrl }
    : JUGADOR_LOCAL
  // La key reinicia las pantallas al cambiar de cuenta para no mezclar partidas.
  return <JugadorContext value={jugador}><Fragment key={jugador.id}>{children}</Fragment></JugadorContext>
}

export function JugadorProvider({ children }: { children: ReactNode }) {
  if (!CLERK_KEY) return <JugadorContext value={JUGADOR_LOCAL}>{children}</JugadorContext>
  return <ClerkProvider publishableKey={CLERK_KEY}><ConClerk>{children}</ConClerk></ClerkProvider>
}
