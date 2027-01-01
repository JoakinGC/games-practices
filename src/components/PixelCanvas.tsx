import { useEffect, useRef } from 'react'
import { dibujar, type PixelArt } from '../lib/pixelart'

export default function PixelCanvas({ arte, alt, className = '' }: { arte: PixelArt; alt: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (ref.current) dibujar(ref.current, arte) }, [arte])
  return <canvas ref={ref} role="img" aria-label={alt} className={`pixel-canvas ${className}`} />
}
