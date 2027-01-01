import { ALTO, ANCHO, COMUNIDADES } from '../datos/mapa'
import type { EstadoC } from '../juegos/conquista'

// Las comunidades pequeñas llevan la etiqueta algo desplazada para que se lea.
const AJUSTE: Record<string, [number, number]> = { '01': [0, 10], '05': [20, -38], '10': [-8, 0], '06': [-4, 0], '16': [0, -4], '17': [0, 2] }

type Props = { estado: EstadoC; activos: string[]; ataques: string[]; seleccion: string | null; alElegir: (id: string) => void }

export default function MapaEspana({ estado, activos, ataques, seleccion, alElegir }: Props) {
  const orden = [...COMUNIDADES].sort((a, b) => Number(a.id === seleccion) - Number(b.id === seleccion))
  return (
    <svg className={`mapa ${activos.length ? 'eligiendo' : ''}`} viewBox={`0 0 ${ANCHO} ${ALTO}`} role="group" aria-label="Mapa de España por comunidades">
      <g className="rutas" aria-hidden="true">
        <path d="M640,215L690,290" /><path d="M530,345L665,325" /><path d="M425,535L540,575" />
      </g>
      <rect className="recuadro" x="545" y="505" width="247" height="130" rx="8" />
      {orden.map((c) => {
        const t = estado.territorios[c.id]
        const activo = activos.includes(c.id)
        const elegir = () => activo && alElegir(c.id)
        return (
          <path key={c.id} d={c.d} fillRule="evenodd"
            className={`comunidad j${t.dueno} ${activo ? 'activo' : ''} ${ataques.includes(c.id) ? 'atacable' : ''} ${seleccion === c.id ? 'seleccion' : ''}`}
            role="button" tabIndex={activo ? 0 : -1} aria-disabled={!activo}
            aria-label={`${c.nombre}, de ${estado.jugadores[t.dueno].nombre}, ${t.escudos} de 3 escudos`}
            onClick={elegir} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); elegir() } }}>
            <title>{c.nombre}</title>
          </path>
        )
      })}
      <g className="etiquetas" aria-hidden="true">
        {COMUNIDADES.map((c) => {
          const [dx, dy] = AJUSTE[c.id] ?? [0, 0]
          const t = estado.territorios[c.id]
          return <g key={c.id} transform={`translate(${c.x + dx},${c.y + dy})`} className={c.id === '05' ? 'fuera' : ''}>
            <text>{c.corto}</text>
            {[0, 1, 2].map((i) => <circle key={i} cx={(i - 1) * 9} cy="9" r="3.2" className={i < t.escudos ? 'lleno' : ''} />)}
          </g>
        })}
      </g>
    </svg>
  )
}
