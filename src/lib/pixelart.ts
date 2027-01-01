export type PixelArt = { tam: number; paleta: string[]; /** Índices en `paleta`, fila a fila. */ pixeles: number[] }
type RGB = [number, number, number]

export const TAMANOS = [
  { tam: 16, precio: 150 },
  { tam: 32, precio: 300 },
  { tam: 48, precio: 500 },
  { tam: 64, precio: 800 },
] as const

export const PALETAS: { id: string; nombre: string; extra: number; colores: string[] | null }[] = [
  { id: 'foto', nombre: 'Colores de la foto', extra: 0, colores: null },
  { id: 'consola', nombre: 'Consola verde', extra: 50, colores: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'] },
  { id: 'sepia', nombre: 'Sepia', extra: 50, colores: ['#2b1a10', '#5b3a22', '#96683f', '#cfa46f', '#f4e3c1'] },
  { id: 'neon', nombre: 'Neón', extra: 100, colores: ['#0b0620', '#3a0ca3', '#7209b7', '#f72585', '#4cc9f0', '#f8f7ff'] },
  { id: 'ceramica', nombre: 'Azulejo', extra: 100, colores: ['#0b1d3a', '#1f4e9c', '#5b9bd5', '#f2c14e', '#d9562b', '#fbf7ec'] },
]

const hex = (c: RGB) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
const distancia = (a: RGB, b: RGB) => 0.3 * (a[0] - b[0]) ** 2 + 0.59 * (a[1] - b[1]) ** 2 + 0.11 * (a[2] - b[2]) ** 2

/** Media de cada bloque de una imagen RGBA cuadrada; lo transparente cuenta como blanco. */
export function reducir(data: ArrayLike<number>, lado: number, tam: number): RGB[] {
  const out: RGB[] = []
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const x0 = Math.floor((x * lado) / tam), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * lado) / tam))
    const y0 = Math.floor((y * lado) / tam), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * lado) / tam))
    const s: RGB = [0, 0, 0]
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const p = (j * lado + i) * 4, a = data[p + 3] / 255
      for (let c = 0; c < 3; c++) s[c] += data[p + c] * a + 255 * (1 - a)
    }
    const n = (x1 - x0) * (y1 - y0)
    out.push([s[0] / n, s[1] / n, s[2] / n])
  }
  return out
}

/** Corte por la mediana: paleta de hasta n colores sacada de la propia imagen. */
export function extraerPaleta(pixeles: RGB[], n: number): string[] {
  const grupos = [pixeles]
  const rango = (g: RGB[]) => [0, 1, 2].map((c) => {
    let min = 255, max = 0
    for (const p of g) { min = Math.min(min, p[c]); max = Math.max(max, p[c]) }
    return max - min
  })
  while (grupos.length < n) {
    let mejor = -1, canal = 0, mayor = 0
    grupos.forEach((g, i) => rango(g).forEach((r, c) => { if (r > mayor) { mayor = r; mejor = i; canal = c } }))
    if (mejor < 0) break
    const g = [...grupos[mejor]].sort((a, b) => a[canal] - b[canal])
    const m = g.length >> 1
    grupos.splice(mejor, 1, g.slice(0, m), g.slice(m))
  }
  return [...new Set(grupos.map((g) => hex([0, 1, 2].map((c) => g.reduce((s, p) => s + p[c], 0) / g.length) as RGB)))]
}

export function pixelar(data: ArrayLike<number>, lado: number, tam: number, colores: string[] | null, tramado = false): PixelArt {
  const px = reducir(data, lado, tam)
  const paleta = colores ?? extraerPaleta(px, 16)
  const pal = paleta.map(rgb)
  const pixeles = px.map((_, i) => {
    const p = px[i]
    let k = 0
    for (let j = 1; j < pal.length; j++) if (distancia(p, pal[j]) < distancia(p, pal[k])) k = j
    if (tramado) { // Floyd-Steinberg: reparte el error entre los vecinos
      const x = i % tam, y = Math.floor(i / tam)
      for (const [dx, dy, peso] of [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]]) {
        if (x + dx < 0 || x + dx >= tam || y + dy >= tam) continue
        const q = px[i + dx + dy * tam]
        for (let c = 0; c < 3; c++) q[c] = Math.min(255, Math.max(0, q[c] + ((p[c] - pal[k][c]) * peso) / 16))
      }
    }
    return k
  })
  return { tam, paleta, pixeles }
}

export function dibujar(canvas: HTMLCanvasElement, arte: PixelArt, escala = 1) {
  canvas.width = canvas.height = arte.tam * escala
  const ctx = canvas.getContext('2d')!
  arte.pixeles.forEach((k, i) => {
    ctx.fillStyle = arte.paleta[k]
    ctx.fillRect((i % arte.tam) * escala, Math.floor(i / arte.tam) * escala, escala, escala)
  })
}
