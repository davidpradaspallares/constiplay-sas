# ConstiPlay SAS

Entrenamiento gamificado por temarios para las oposiciones de **Técnico del Servicio Andaluz de Salud (SAS)**.

Aplicación web **100 % offline** (ES Modules + servidor estático propio), con los temas separados en archivos JSON individuales para poder añadir nuevos temarios sin tocar código. Tailwind está compilado, y las fuentes e iconos se sirven en local: no necesita internet.

🌐 **App en vivo:** <https://davidpradaspallares.github.io/constiplay-sas/>

## Requisitos

- [Node.js](https://nodejs.org) ≥ 18 (solo para el servidor de desarrollo y los scripts).

## Puesta en marcha

```bash
npm run dev
```

Abre la URL indicada (por defecto `http://localhost:5173`).

> ⚠️ **Importante:** no funciona abriendo `index.html` con doble clic. La app usa módulos ES y `fetch` de archivos JSON, que requieren servirse por HTTP. `npm run dev` lo resuelve. También puedes servir la carpeta con cualquier servidor estático (`python3 -m http.server`) y funciona sin conexión.

## Scripts

| Comando            | Descripción                                                        |
| ------------------ | ------------------------------------------------------------------ |
| `npm run dev`      | Servidor de desarrollo (regenera el manifiesto de temas al vuelo). |
| `npm run manifest` | Regenera `temas/index.json` a partir de la carpeta `/temas`.       |
| `npm run check`    | Valida todos los temas con el mismo validador que usa la app.      |
| `npm run build:css`| Recompila `assets/css/tailwind.css` desde las vistas y el JS.      |
| `npm run build`    | `manifest` + `build:css` (lo que hay que ejecutar antes de subir). |

La primera vez hay que instalar la dependencia de compilación:

```bash
npm install
```

Solo se usa para generar el CSS; la app en sí no tiene dependencias en runtime.

## Añadir un tema nuevo

1. Copia `temas/_plantilla-tema.json` como `temas/tema-NN-nombre.json`.
2. Rellena `id`, `number`, `title`, `epigraphs`, `flashcards` (opcional) y `questions`.
3. Con `npm run dev`, recarga el navegador (el manifiesto se regenera solo). En producción ejecuta `npm run build` antes de subir.

Para el modo Contrarreloj (Verdadero/Falso) puedes añadir opcionalmente `tfFalse` (afirmación falsa emparejada) y, si `tfAnswer` es `false`, `tfTrue` (la versión verdadera). Así el drill alterna ambas al 50 %. Si no se indican, se usa `tfStatement`/`tfAnswer`.

Consulta la guía visual en [`docs/como-anadir-temas.html`](docs/como-anadir-temas.html) o el esquema en [`schemas/tema.schema.json`](schemas/tema.schema.json).

### Formato resumido

```json
{
  "version": 1,
  "id": "tema_2",
  "number": 2,
  "title": "Estatuto de Autonomía para Andalucía",
  "subtitle": "Descripción breve",
  "epigraphs": [{ "id": "2.1", "code": "2.1", "name": "Estructura" }],
  "flashcards": [
    { "id": "fc_2_1", "epigraph": "2.1", "type": "Fecha Clave",
      "front": "…", "article": "…", "back": "…", "trap": "…" }
  ],
  "questions": [
    { "id": "t2_q1", "numLabel": "Pregunta 1", "epigraph": "2.1",
      "question": "…", "options": ["A", "B", "C", "D"], "correctIndex": 1,
      "tfStatement": "…", "tfAnswer": true, "tfFalse": "…",
      "foundation": "…", "explanation": "…" }
  ]
}
```

## Estructura del proyecto

```
index.html                  # Shell: head, spinner y <div id="app">
tailwind.config.cjs         # Paleta, tipografías y rutas de contenido
assets/
  css/                      # tailwind.css compilado + base, componentes y vistas
  fonts/                    # Inter y Plus Jakarta Sans locales (woff2)
  vendor/fontawesome/       # FontAwesome 6.4.0 local (CSS + webfonts)
  vendor/confetti.browser.min.js
src/
  main.js                   # Bootstrap
  config/                   # constantes, rangos, frases, temas futuros
  core/                     # store, router, actions
  data/                     # loader, validador y persistencia
  features/                 # topics, game, flashcards, stats
  ui/                       # dom, modal, timer, toast
  utils/                    # shuffle, xp
  views/                    # parciales HTML de vistas y modales
temas/                      # un JSON por tema + index.json (manifiesto)
schemas/tema.schema.json    # JSON Schema para autocompletado en VS Code
scripts/                    # serve, generate-manifest, check-topics
docs/                       # guía de cómo añadir temas
legacy/                     # HTML original (backup)
```

## Despliegue

Cualquier hosting estático sirve (GitHub Pages, Netlify, Vercel…):

1. `npm run build`
2. Sube todo el contenido de la carpeta (index.html, `assets/`, `src/`, `temas/`, etc.).

Los datos de progreso se guardan en `localStorage` del navegador (clave `constiplay_sas_progress_v2`), por lo que **se mantienen** entre versiones.

## Nota sobre la versión original

El HTML monolítico original se conserva intacto en [`legacy/`](legacy/). El contenido del Tema 1 se extrajo literalmente a `temas/tema-01-constitucion-1978.json` (6 epígrafes, 18 flashcards, 65 preguntas).
