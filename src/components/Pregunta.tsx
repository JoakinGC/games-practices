import { useEffect, useState } from 'react'
import { PREGUNTAS } from '../datos/preguntas'
import { SEGUNDOS, type EstadoC } from '../juegos/conquista'

const DIF = ['', 'Fácil', 'Media', 'Difícil']

type Props = { estado: EstadoC; /** false = responde la máquina */ activa: boolean; alResponder: (o: number | null) => void; alContinuar: () => void }

export default function Pregunta({ estado, activa, alResponder, alContinuar }: Props) {
  const { pregunta, orden } = estado.enCurso!
  const p = PREGUNTAS[pregunta]
  const res = estado.resultado
  const [quedan, setQuedan] = useState(SEGUNDOS)
  const corriendo = activa && !res

  useEffect(() => {
    if (!corriendo) return
    if (quedan <= 0) { alResponder(null); return }
    const t = setTimeout(() => setQuedan(quedan - 1), 1000)
    return () => clearTimeout(t)
  }, [corriendo, quedan, alResponder])

  return (
    <div className="pregunta">
      <p className="pregunta-meta"><span>{p.cat} · {DIF[p.dif]}</span>{corriendo && <span className={quedan <= 5 ? 'urge' : ''}>{quedan} s</span>}</p>
      {activa && <div className="barra"><i style={{ width: `${(quedan / SEGUNDOS) * 100}%` }} /></div>}
      <p className="pregunta-texto">{p.texto}</p>
      <div className="respuestas">
        {orden.map((o, i) => {
          const clase = res ? (o === 0 ? 'bien' : res.elegida === i ? 'mal' : 'apagada') : ''
          return <button key={o} className={`respuesta ${clase}`} disabled={!activa || !!res} onClick={() => alResponder(i)}>
            {p.opciones[o]}{res && o === 0 && ' ✓'}{res && o !== 0 && res.elegida === i && ' ✗'}
          </button>
        })}
      </div>
      {res && <p role="status" className="pregunta-resultado">
        {res.conquista ? '¡Comunidad conquistada!' : res.correcta ? '¡Correcto!' : res.elegida === null ? 'Se acabó el tiempo: pierde el turno.' : 'Fallo: pierde el turno.'}
      </p>}
      {res && activa && <button className="btn" autoFocus onClick={alContinuar}>Continuar</button>}
    </div>
  )
}
