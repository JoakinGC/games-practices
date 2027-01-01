import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import PixelCanvas from '../components/PixelCanvas'
import { num } from '../constants'
import { useJugador, usePerfil } from '../context/jugador'
import { canjear, db, ponerAvatar, SaldoInsuficiente, type Obra } from '../db/db'
import { dibujar, PALETAS, pixelar, TAMANOS } from '../lib/pixelart'
import '../styles/PixelArt.css'

const LADO = 256

function descargar(obra: Obra) {
  const c = document.createElement('canvas')
  dibujar(c, obra, Math.floor(1024 / obra.tam))
  const a = document.createElement('a')
  a.href = c.toDataURL('image/png')
  a.download = `pixel-art-${obra.id}.png`
  a.click()
}

const PixelArtShop = () => {
  const jugador = useJugador()
  const perfil = usePerfil()
  const obras = useLiveQuery(() => db.obras.where('perfilId').equals(jugador.id).reverse().toArray(), [jugador.id])
  const [foto, setFoto] = useState<ImageBitmap | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const [tam, setTam] = useState<(typeof TAMANOS)[number]>(TAMANOS[1])
  const [paleta, setPaleta] = useState(PALETAS[0])
  const [tramado, setTramado] = useState(false)
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const cargar = async (origen: Blob | string) => {
    try {
      const blob = typeof origen === 'string' ? await (await fetch(origen)).blob() : origen
      setFoto(await createImageBitmap(blob))
      setZoom(1); setPos({ x: 50, y: 50 }); setAviso('')
    } catch {
      setAviso(typeof origen === 'string' ? 'No se pudo leer la foto de tu cuenta. Súbela desde tu dispositivo.' : 'Ese archivo no se puede abrir como imagen. Prueba con un JPG, PNG o WebP.')
    }
  }
  useEffect(() => () => foto?.close(), [foto])

  const arte = useMemo(() => {
    if (!foto) return null
    const c = document.createElement('canvas')
    c.width = c.height = LADO
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    const corte = Math.min(foto.width, foto.height) / zoom
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(foto, ((foto.width - corte) * pos.x) / 100, ((foto.height - corte) * pos.y) / 100, corte, corte, 0, 0, LADO, LADO)
    return pixelar(ctx.getImageData(0, 0, LADO, LADO).data, LADO, tam.tam, paleta.colores, tramado)
  }, [foto, zoom, pos, tam, paleta, tramado])

  const precio = tam.precio + paleta.extra
  const saldo = perfil?.saldo ?? 0
  const faltan = precio - saldo

  const comprar = async () => {
    if (!arte || ocupado) return
    setOcupado(true)
    try {
      await canjear(jugador.id, arte, precio)
      setAviso('¡Hecho! Ya está en tu colección.')
    } catch (err) {
      setAviso(err instanceof SaldoInsuficiente ? 'No tienes puntos suficientes.' : 'No se pudo guardar y no se ha cobrado nada. Inténtalo otra vez.')
    } finally { setOcupado(false) }
  }

  return (
    <section className="pagina">
      <h1>Tu foto en pixel art</h1>
      <div className="taller">
        <div className="lienzo">
          {arte ? <><PixelCanvas arte={arte} alt="Vista previa de tu pixel art" /><span className="muestra">Muestra</span></>
            : <p>Elige una foto para ver cómo queda. No sale de tu navegador.</p>}
        </div>
        <div className="ajustes">
          <div className="fila izq">
            <label className={`btn ${foto ? 'btn-sec' : ''}`}>{foto ? 'Cambiar foto' : 'Subir foto'}
              <input type="file" accept="image/*" className="oculto" onChange={(ev) => { const f = ev.target.files?.[0]; if (f) void cargar(f); ev.target.value = '' }} />
            </label>
            {jugador.foto && <button className="btn btn-sec" onClick={() => cargar(jugador.foto!)}>Usar mi foto de perfil</button>}
          </div>
          {foto && <div className="encuadre">
            <label>Zoom<input type="range" min="1" max="4" step="0.05" value={zoom} onChange={(ev) => setZoom(+ev.target.value)} /></label>
            <label>Horizontal<input type="range" min="0" max="100" value={pos.x} onChange={(ev) => setPos({ ...pos, x: +ev.target.value })} /></label>
            <label>Vertical<input type="range" min="0" max="100" value={pos.y} onChange={(ev) => setPos({ ...pos, y: +ev.target.value })} /></label>
          </div>}
          <fieldset className="opciones">
            <legend>Tamaño</legend>
            {TAMANOS.map((t) => (
              <label key={t.tam} className="opcion">
                <input type="radio" name="tam" checked={t === tam} onChange={() => setTam(t)} />
                <span><strong>{t.tam}×{t.tam}</strong><small>{t.precio} pts</small></span>
              </label>
            ))}
          </fieldset>
          <fieldset className="opciones">
            <legend>Colores</legend>
            {PALETAS.map((p) => (
              <label key={p.id} className="opcion">
                <input type="radio" name="paleta" checked={p === paleta} onChange={() => setPaleta(p)} />
                <span><strong>{p.nombre}</strong>
                  {p.colores && <i className="colores" aria-hidden="true">{p.colores.map((c) => <b key={c} style={{ background: c }} />)}</i>}
                  <small>{p.extra ? `+${p.extra} pts` : 'Incluido'}</small></span>
              </label>
            ))}
          </fieldset>
          <label className="casilla"><input type="checkbox" checked={tramado} onChange={(ev) => setTramado(ev.target.checked)} /> Mezclar colores con puntitos</label>
          <button className="btn" disabled={!arte || faltan > 0 || ocupado} onClick={comprar}>Canjear por {num(precio)} puntos</button>
          {faltan > 0 && <p className="nota izq">Tienes {num(saldo)} puntos y te faltan {num(faltan)}. <Link to="/hidden-words">Juega para conseguirlos</Link>.</p>}
          <p role="status" className="estado">{aviso}</p>
        </div>
      </div>
      <h2>Tu colección</h2>
      {obras?.length ? <ul className="coleccion">{obras.map((o) => {
        const puesto = perfil?.avatar === o.id
        return <li key={o.id}>
          <PixelCanvas arte={o} alt={`Pixel art de ${o.tam} por ${o.tam}`} />
          <button className="btn btn-sec" onClick={() => descargar(o)}>Descargar</button>
          <button className="btn btn-sec" aria-pressed={puesto} onClick={() => ponerAvatar(jugador.id, puesto ? undefined : o.id)}>{puesto ? 'Quitar avatar' : 'Usar de avatar'}</button>
        </li>
      })}</ul> : <p className="nota">Lo que canjees aparecerá aquí.</p>}
    </section>
  )
}

export default PixelArtShop
