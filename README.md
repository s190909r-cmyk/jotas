# Sonora Asunción — Sistema Web de Música

Sistema web dinámico para tiendas de instrumentos musicales, estudios de grabación y escuelas de música en **Asunción, Paraguay**, con:

- **Catálogo CRUD completo** (altas, bajas, modificaciones, consultas, búsqueda y filtrado por tipo de instrumento, clase o servicio).
- **Mapa interactivo con OpenStreetMap (Leaflet)** y sincronización directa de coordenadas hacia **Google Maps** (abrir ubicación, navegación "Cómo llegar", copiar coordenadas y vista previa).
- **Base de datos en Supabase** (`venues` y `catalog_items` en `supabase/schema.sql`) con respaldo local persistente automático para desarrollo inmediato.
- **Asistente inteligente con Gemini API** (`@google/genai` desde el servidor) conectado en tiempo real a los registros del catálogo.

## Variables de entorno

Configura las variables en `.env` (local), **Settings > Secrets** (Google AI Studio) o **Environment Variables** (Render):

- `GEMINI_API_KEY`: Clave de la API de Google Gemini.
- `SUPABASE_URL`: URL de tu proyecto Supabase (`https://xxxx.supabase.co`).
- `SUPABASE_SERVICE_ROLE_KEY` (o `SUPABASE_ANON_KEY`): Clave de tu proyecto Supabase.

## Despliegue en Supabase + GitHub + Render

1. **Supabase**: Crea un proyecto en Supabase, abre el **SQL Editor** y ejecuta el contenido de `supabase/schema.sql`.
2. **GitHub**: Sube este repositorio a GitHub (`git push`). Asegúrate de no subir archivos `.env`.
3. **Render**: Crea un nuevo **Web Service** conectado a tu repositorio (o importa `render.yaml`):
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variables**: agrega `GEMINI_API_KEY`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
