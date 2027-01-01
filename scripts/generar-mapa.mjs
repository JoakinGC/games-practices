// Genera src/datos/mapa.ts a partir de es-atlas (MIT). Uso: npm run mapa
import { readFileSync, writeFileSync } from 'node:fs'
import { feature, neighbors } from 'topojson-client'
import { geoConicConformal, geoPath, geoArea } from 'd3-geo'

const ANCHO = 800
const ALTO = 640
const topo = JSON.parse(readFileSync(new URL('../node_modules/es-atlas/es/autonomous_regions.json', import.meta.url)))
const info = {
  '01': ['Andalucía', 'AND'], '02': ['Aragón', 'ARA'], '03': ['Asturias', 'AST'], '04': ['Illes Balears', 'BAL'],
  '05': ['Canarias', 'CAN'], '06': ['Cantabria', 'CTB'], '07': ['Castilla y León', 'CyL'], '08': ['Castilla-La Mancha', 'CLM'],
  '09': ['Cataluña', 'CAT'], '10': ['Comunitat Valenciana', 'VAL'], '11': ['Extremadura', 'EXT'], '12': ['Galicia', 'GAL'],
  '13': ['Madrid', 'MAD'], '14': ['Región de Murcia', 'MUR'], '15': ['Navarra', 'NAV'], '16': ['País Vasco', 'PV'], '17': ['La Rioja', 'RIO'],
}
// Rutas marítimas: sin ellas las islas serían inalcanzables.
const mar = [['04', '09'], ['04', '10'], ['05', '01']]

const geoms = topo.objects.autonomous_regions.geometries
const vecinosTopo = neighbors(geoms)
const vecinos = Object.fromEntries(geoms.map((g, i) => [g.id, vecinosTopo[i].map((j) => geoms[j].id)]))
for (const [a, b] of mar) { vecinos[a].push(b); vecinos[b].push(a) }

const fc = feature(topo, topo.objects.autonomous_regions)
const jugables = fc.features.filter((f) => info[f.id])
const peninsula = { type: 'FeatureCollection', features: jugables.filter((f) => f.id !== '05') }
const canarias = jugables.find((f) => f.id === '05')
const proyPen = geoConicConformal().rotate([3, 0]).parallels([37, 43]).fitExtent([[10, 10], [ANCHO - 10, 600]], peninsula)
const proyCan = geoConicConformal().rotate([15.5, 0]).parallels([27, 29]).fitExtent([[560, 535], [780, 625]], canarias)

// Descarta puntos a menos de 1 px del anterior e islotes invisibles.
const trazar = (f, proy) => {
  const polis = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  let d = ''
  for (const poli of polis) for (const anillo of poli) {
    const pts = []
    for (const c of anillo) {
      const [x, y] = proy(c)
      const u = pts.at(-1)
      if (!u || Math.hypot(u[0] - x, u[1] - y) >= 1) pts.push([x, y])
    }
    if (pts.length < 4) continue
    d += 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z'
  }
  return d
}
const centro = (f, proy) => {
  const polis = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  const mayor = polis.map((c) => ({ type: 'Polygon', coordinates: c })).sort((a, b) => geoArea(b) - geoArea(a))[0]
  return geoPath(proy).centroid(mayor).map((n) => Math.round(n))
}

const salida = jugables.sort((a, b) => a.id.localeCompare(b.id)).map((f) => {
  const proy = f.id === '05' ? proyCan : proyPen
  const [nombre, corto] = info[f.id]
  const [x, y] = centro(f, proy)
  return { id: f.id, nombre, corto, x, y, vecinos: vecinos[f.id].filter((v) => info[v]).sort(), d: trazar(f, proy) }
})
writeFileSync(new URL('../src/datos/mapa.ts', import.meta.url),
  `// Generado por scripts/generar-mapa.mjs con datos de es-atlas (MIT). No editar a mano.
export type Comunidad = { id: string; nombre: string; corto: string; x: number; y: number; vecinos: string[]; d: string }
export const ANCHO = ${ANCHO}
export const ALTO = ${ALTO}
export const COMUNIDADES: Comunidad[] = [
${salida.map((s) => '  ' + JSON.stringify(s)).join(',\n')},
]
export const POR_ID: Record<string, Comunidad> = Object.fromEntries(COMUNIDADES.map((c) => [c.id, c]))
`)
