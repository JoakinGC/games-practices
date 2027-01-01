# Room Game

Dos juegos en React + TypeScript + Vite con los puntos en común:

- **Hidden Words**: memoriza las cartas y encuentra las palabras en el orden pedido. Palabras y posiciones al azar, rondas cada vez más difíciles, vidas y rachas.
- **Conquista España**: juego por turnos sobre el mapa de comunidades. Se ataca y se refuerza respondiendo preguntas de cultura general de España, contra la máquina o con más personas en el mismo dispositivo.
- **Pixel art**: los puntos se canjean por una versión pixelada de tu foto, que puedes descargar o usar de avatar. La foto no sale del navegador.

## En local

```bash
npm install
npm run dev
```

No hace falta servidor ni base de datos: todo se guarda en el IndexedDB del navegador (con Dexie). Clerk es opcional; copia `.env.example` a `.env` y pon tu clave para activar el inicio de sesión.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de las reglas, los datos y la base de datos |
| `npm run build` | Comprueba tipos y genera `dist/` |
| `npm run mapa` | Regenera `src/datos/mapa.ts` desde es-atlas |

## Dónde está cada cosa

- `src/datos/preguntas.ts`: preguntas. En cada fila: dificultad (1 a 3), texto, respuesta correcta y tres falsas.
- `src/datos/palabras.ts`: palabras de Hidden Words.
- `src/juegos/`: reglas de los dos juegos, sin interfaz.
- `src/db/db.ts`: puntos, partidas, colección y elementos ya vistos.

Mapa: [es-atlas](https://github.com/martgnz/es-atlas) (MIT), con datos del IGN.
