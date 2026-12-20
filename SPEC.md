# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web navideña donde las personas pueden escribir una carta dirigida a Santa Claus indicando su nombre, su ciudad y su mensaje, y recibir de inmediato una respuesta personalizada en formato de postal del Polo Norte. Además, permite consultar las cartas enviadas recientemente.

---

## 2. Stack técnico

- **Framework:** Next.js 15 (App Router)
- **Lenguaje:** TypeScript
- **Estilos:** Tailwind CSS v4
- **IA / Modelo:** Gemini (`gemini-4-hydrogen`) mediante el SDK oficial `@google/genai` configurado para Vertex AI (autenticación por ADC / cuenta de servicio, sin API keys).
- **Base de datos:** Cloud Firestore (`@google-cloud/firestore`) para persistir las cartas en la colección `cartas` (autenticación por ADC / cuenta de servicio).
- **Runtime / Contenedor:** Node.js 20 (Alpine) con `output: "standalone"`
- **Despliegue objetivo:** Google Cloud Run (puerto `8080`, host `0.0.0.0`)

---

## 3. Funcionalidades

### Formulario de envío
- Ubicado en el panel izquierdo de la interfaz principal (`src/app/page.tsx`).
- Campos obligatorios: **Tu nombre**, **Tu ciudad** y **Tu carta para Santa** (límite de 500 caracteres con contador en vivo).
- **Chips de sugerencias rápidas** para rellenar o complementar la carta con un clic.
- Estado de carga al enviar: `"Los elfos están entregando tu carta..."`.
- Al recibir la respuesta, el texto escrito permanece en `"Tu carta para Santa"`.
- Validación tanto en el cliente como en el backend (`POST /api/carta`).

### Postal de Santa
- Ubicada en la pestaña **"Postal de Santa"** del buzón derecho.
- Muestra la respuesta generada por `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/santa.ts` con estética de postal real: marco de correo aéreo, borde tipo sello postal dentado, matasellos circular del Polo Norte, tipografía manuscrita (`Caveat`) para el mensaje y la firma **"Santa Claus, Polo Norte"**.

### Ambiente visual, audio y rendimiento
- **Fondo verde navideño:** degradado en verde pino (`#1b4d37` → `#123526` → `#0b2218`) para resaltar los copos de nieve, combinado con encabezado crema (`#fdf6e7`) y recuadros en dorado frío (`#e3d296`).
- **Nieve cayendo en el fondo:** animación sutil con 24 copos en CSS puro (`translate3d` acelerado por GPU, sin bucles en JavaScript), con la mitad oculta en pantallas pequeñas para cuidar el rendimiento en celular y soporte para `prefers-reduced-motion: reduce`.
- **Renos y trineo de Santa en el encabezado:** 7 renos y una ilustración SVG del trineo de Santa volando de derecha a izquierda por encima del título sin tapar las letras.
- **Música de campanas navideñas:** reproductor con Web Audio API (`src/lib/bells.ts`) que sintetiza la melodía de *Jingle Bells* en bucle, controlado mediante un botón en el encabezado.

### Cartas recientes
- Ubicada en la pestaña **"Cartas recientes"** del buzón derecho.
- Consulta `GET /api/carta` para listar las cartas enviadas recientemente (ordenadas de la más reciente a la más antigua) y permite abrir cualquiera de ellas en la vista de postal.

---

## 4. Estructura de archivos

```text
.
├── Dockerfile
├── .dockerignore
├── .gcloudignore
├── .gitignore
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
├── public/
└── src/
    ├── app/
    │   ├── api/
    │   │   └── carta/
    │   │       └── route.ts
    │   ├── globals.css
    │   ├── layout.tsx
    │   └── page.tsx
    └── lib/
        ├── bells.ts
        ├── firestore.ts
        └── santa.ts
```

---

## 5. Cómo correr en local

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
3. Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

Para probar la compilación de producción (`standalone`) en local:
```bash
npm run build
PORT=8080 HOSTNAME=127.0.0.1 node .next/standalone/server.js
```

---

## 6. Cómo desplegar en Cloud Run

Con `gcloud` CLI configurado y autenticado en tu proyecto de Google Cloud:

```bash
gcloud run deploy correspondencia-de-santa \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

El `Dockerfile` multi-etapa compila la aplicación con `output: "standalone"` y expone el servidor en `0.0.0.0:8080`.

---

## 7. Decisiones tomadas

- **Respuestas con Gemini en Vertex AI y respaldo con plantillas:** `generarRespuesta` en `src/lib/santa.ts` usa `@google/genai` con `vertexai: true` (autenticación por ADC / cuenta de servicio, leyendo `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` y `GEMINI_MODEL` desde variables de entorno, por defecto `gemini-4-hydrogen`). Si la llamada falla, usa las plantillas festivas en español como respaldo.
- **Persistencia de cartas en Cloud Firestore con respaldo en memoria:** `POST /api/carta` guarda cada carta (`nombre`, `ciudad`, `carta`, `respuesta` y `createdAt` con `FieldValue.serverTimestamp()`) en la colección `cartas` de Cloud Firestore mediante `guardarCartaEnFirestore` en `src/lib/firestore.ts`, manteniendo el registro en memoria (`guardarCarta`, máximo 50 registros) como respaldo si Firestore falla. `GET /api/carta` sigue consultando el arreglo en memoria (`obtenerCartasRecientes()`), aunque `src/lib/firestore.ts` ya expone `obtenerCartasRecientesDeFirestore(limite = 20)` para leerlas desde Firestore.
- **Modo `standalone` de Next.js:** Reduce el tamaño de la imagen Docker final para despliegues rápidos en Cloud Run.

---

## 8. Pendientes

- **Lectura de cartas recientes desde Firestore:** Conectar `GET /api/carta` con `obtenerCartasRecientesDeFirestore` en `src/lib/firestore.ts` (con respaldo en memoria si falla) para que el historial de cartas recientes también persista tras reiniciar el contenedor.
