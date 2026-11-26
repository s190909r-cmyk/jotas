import { GoogleGenAI, Type } from '@google/genai';
import type { VenueWithItems } from '../src/types/music.ts';

export interface HistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantReply {
  answer: string;
  referencedVenueIds: string[];
}

export function isGeminiConfigured(): boolean {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function formatCatalogContext(venues: VenueWithItems[]): string {
  if (venues.length === 0) {
    return 'Actualmente no hay locales ni productos registrados en la base de datos.';
  }

  return venues
    .map((v) => {
      const itemsText =
        v.items.length > 0
          ? v.items
              .map(
                (i) =>
                  `  - [${i.item_type.toUpperCase()}] ${i.title} | Categoría: ${i.category} | Precio: Gs. ${i.price_pyg.toLocaleString('es-PY')} / ${i.price_unit} | Detalle: ${i.level_or_brand || 'N/A'} | Disponible: ${i.available ? 'Sí' : 'No'} | ${i.description}`
              )
              .join('\n')
          : '  - (Sin ítems registrados aún)';

      return [
        `LOCAL ID: ${v.id}`,
        `Nombre: ${v.name}`,
        `Tipo: ${v.venue_type}`,
        `Dirección: ${v.address}, Barrio ${v.neighborhood}, ${v.city}`,
        `Coordenadas GPS: ${v.latitude}, ${v.longitude}`,
        `Teléfono: ${v.phone} | Email: ${v.email || 'N/A'} | Horario: ${v.schedule || 'N/A'}`,
        `Descripción: ${v.description}`,
        `Catálogo:\n${itemsText}`,
      ].join('\n');
    })
    .join('\n\n---\n\n');
}

export async function askMusicAssistant(
  question: string,
  history: HistoryTurn[],
  venues: VenueWithItems[],
  storageMode: 'supabase' | 'local'
): Promise<AssistantReply> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY no está configurada. Configúrala en Settings > Secrets (AI Studio) o en Environment Variables (Render).'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const catalogSnapshot = formatCatalogContext(venues);
  const recentHistory = history
    .slice(-6)
    .map((turn) => `${turn.role === 'user' ? 'Usuario' : 'Asistente'}: ${turn.content}`)
    .join('\n');

  const systemInstruction = `Eres el asistente musical de "Sonora Asunción", un sistema conectado en tiempo real a la base de datos (${storageMode === 'supabase' ? 'Supabase' : 'catálogo local'}) de tiendas de instrumentos musicales, estudios de grabación y escuelas de música en Asunción, Paraguay.

Reglas estrictas:
1. Responde siempre en español claro, cordial y directo.
2. Usa ÚNICAMENTE los datos reales del catálogo proporcionado abajo cuando menciones locales, direcciones, barrios, precios en Guaraníes (Gs.), instrumentos, clases o servicios. Nunca inventes tiendas ni precios que no estén en el contexto.
3. Si el usuario pregunta algo pedagógico (por ejemplo, qué instrumento es recomendable para comenzar a estudiar música), ofrece una orientación musical clara y práctica, y además recomienda opciones reales disponibles en las tiendas y escuelas del catálogo con sus precios y barrios en Asunción.
4. Incluye siempre en "referencedVenueIds" los IDs exactos (LOCAL ID) de los locales mencionados o relevantes para la respuesta, para que el usuario pueda verlos en el mapa y abrirlos en Google Maps.
5. Mantén las respuestas bien estructuradas, concisas y útiles (puedes usar viñetas simples con guiones, sin exceso de formato).`;

  const prompt = [
    '=== REGISTROS ACTUALES DEL SISTEMA ===',
    catalogSnapshot,
    recentHistory ? `\n=== HISTORIAL RECIENTE ===\n${recentHistory}` : '',
    `\n=== PREGUNTA ACTUAL DEL USUARIO ===\n${question}`,
  ]
    .filter(Boolean)
    .join('\n');

  let rawText = '';
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {
                type: Type.STRING,
                description:
                  'Respuesta completa y útil en español para el usuario basada en los registros reales.',
              },
              referencedVenueIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Lista de IDs exactos (LOCAL ID) de los locales citados o recomendados.',
              },
            },
            required: ['answer', 'referencedVenueIds'],
          },
        },
      });
      rawText = (response.text ?? '').trim();
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      const errText = err instanceof Error ? err.message : String(err);
      const isTransient = errText.includes('503') || errText.includes('429') || errText.includes('UNAVAILABLE');
      if (!isTransient || attempt === 2) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }

  if (lastError) {
    const errText = lastError instanceof Error ? lastError.message : String(lastError);
    if (errText.includes('API_KEY_INVALID') || errText.includes('PERMISSION_DENIED')) {
      throw new Error(
        'La clave GEMINI_API_KEY no es válida o no tiene permisos. Verifica la configuración en Settings > Secrets o en Render.'
      );
    }
    if (errText.includes('503') || errText.includes('UNAVAILABLE')) {
      throw new Error(
        'El servicio de Gemini está con alta demanda temporal. Por favor, intenta nuevamente en unos segundos.'
      );
    }
    throw new Error(`Error al consultar Gemini: ${errText}`);
  }

  if (!rawText) {
    throw new Error('El modelo no devolvió contenido.');
  }

  const parsed = JSON.parse(rawText) as Partial<AssistantReply>;
  const validVenueIds = new Set(venues.map((v) => v.id));

  return {
    answer: parsed.answer || 'No pude generar una respuesta en este momento.',
    referencedVenueIds: Array.isArray(parsed.referencedVenueIds)
      ? parsed.referencedVenueIds.filter((id) => validVenueIds.has(id))
      : [],
  };
}
