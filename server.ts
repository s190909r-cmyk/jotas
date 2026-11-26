import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { ItemType, VenueType } from './src/types/music.ts';
import {
  createCatalogItem,
  createVenue,
  deleteCatalogItem,
  deleteVenue,
  getStorageMode,
  listVenuesWithItems,
  seedSupabaseIfEmpty,
  updateCatalogItem,
  updateVenue,
} from './server/db.ts';
import { askMusicAssistant, isGeminiConfigured, type HistoryTurn } from './server/gemini.ts';

const ALLOWED_VENUE_TYPES = new Set<VenueType>(['tienda', 'estudio', 'escuela']);
const ALLOWED_ITEM_TYPES = new Set<ItemType>(['instrumento', 'clase', 'servicio']);

function sanitizeImageUrl(raw: unknown, fallbackType: VenueType): string {
  const defaultByType: Record<VenueType, string> = {
    tienda: '/src/assets/images/venue_guitar_shop_1795694482322.jpg',
    estudio: '/src/assets/images/venue_recording_studio_1795694482120.jpg',
    escuela: '/src/assets/images/venue_music_academy_1795694482989.jpg',
  };
  if (typeof raw !== 'string') return defaultByType[fallbackType];
  const trimmed = raw.trim();
  if (!trimmed) return defaultByType[fallbackType];
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // fallback below
  }
  return defaultByType[fallbackType];
}

function asNonEmptyString(value: unknown, fieldName: string, maxLen = 300): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`El campo "${fieldName}" es obligatorio.`);
  }
  return value.trim().slice(0, maxLen);
}

function asOptionalString(value: unknown, maxLen = 600): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function asCoordinate(value: unknown, min: number, max: number, fieldName: string): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new Error(`La coordenada "${fieldName}" debe estar entre ${min} y ${max}.`);
  }
  return Number(num.toFixed(6));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      const venues = await listVenuesWithItems();
      const itemCount = venues.reduce((sum, v) => sum + v.items.length, 0);
      res.json({
        storageMode: getStorageMode(),
        aiConfigured: isGeminiConfigured(),
        venueCount: venues.length,
        itemCount,
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Error al consultar estado del sistema.',
      });
    }
  });

  app.get('/api/venues', async (_req: Request, res: Response) => {
    try {
      const venues = await listVenuesWithItems();
      res.json({ venues, storageMode: getStorageMode() });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Error al obtener locales.',
      });
    }
  });

  app.post('/api/venues/seed', async (_req: Request, res: Response) => {
    try {
      const result = await seedSupabaseIfEmpty();
      const venues = await listVenuesWithItems();
      res.json({ ...result, venues });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Error al poblar datos iniciales.',
      });
    }
  });

  app.post('/api/venues', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const venueType = body.venue_type as VenueType;
      if (!ALLOWED_VENUE_TYPES.has(venueType)) {
        res.status(400).json({ error: 'Tipo de local inválido (tienda, estudio o escuela).' });
        return;
      }

      const created = await createVenue({
        name: asNonEmptyString(body.name, 'nombre', 140),
        venue_type: venueType,
        address: asNonEmptyString(body.address, 'dirección', 200),
        neighborhood: asNonEmptyString(body.neighborhood, 'barrio', 100),
        city: asOptionalString(body.city, 100) || 'Asunción, Paraguay',
        phone: asNonEmptyString(body.phone, 'contacto/teléfono', 80),
        email: asOptionalString(body.email, 120),
        schedule: asOptionalString(body.schedule, 160),
        latitude: asCoordinate(body.latitude, -90, 90, 'latitud'),
        longitude: asCoordinate(body.longitude, -180, 180, 'longitud'),
        description: asOptionalString(body.description, 800),
        image_url: sanitizeImageUrl(body.image_url, venueType),
      });

      res.status(201).json({ venue: { ...created, items: [] } });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Datos inválidos al registrar el local.',
      });
    }
  });

  app.put('/api/venues/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'ID de local requerido.' });
        return;
      }
      const body = req.body ?? {};
      const venueType = body.venue_type as VenueType;
      if (!ALLOWED_VENUE_TYPES.has(venueType)) {
        res.status(400).json({ error: 'Tipo de local inválido (tienda, estudio o escuela).' });
        return;
      }

      const updated = await updateVenue(id, {
        name: asNonEmptyString(body.name, 'nombre', 140),
        venue_type: venueType,
        address: asNonEmptyString(body.address, 'dirección', 200),
        neighborhood: asNonEmptyString(body.neighborhood, 'barrio', 100),
        city: asOptionalString(body.city, 100) || 'Asunción, Paraguay',
        phone: asNonEmptyString(body.phone, 'contacto/teléfono', 80),
        email: asOptionalString(body.email, 120),
        schedule: asOptionalString(body.schedule, 160),
        latitude: asCoordinate(body.latitude, -90, 90, 'latitud'),
        longitude: asCoordinate(body.longitude, -180, 180, 'longitud'),
        description: asOptionalString(body.description, 800),
        image_url: sanitizeImageUrl(body.image_url, venueType),
      });

      if (!updated) {
        res.status(404).json({ error: 'Local no encontrado.' });
        return;
      }
      res.json({ venue: updated });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Error al actualizar el local.',
      });
    }
  });

  app.delete('/api/venues/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const deleted = await deleteVenue(id);
      if (!deleted) {
        res.status(404).json({ error: 'Local no encontrado.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Error al eliminar el local.',
      });
    }
  });

  app.post('/api/items', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const itemType = body.item_type as ItemType;
      if (!ALLOWED_ITEM_TYPES.has(itemType)) {
        res.status(400).json({ error: 'Tipo de ítem inválido (instrumento, clase o servicio).' });
        return;
      }
      const price = Math.round(Number(body.price_pyg));
      if (!Number.isFinite(price) || price < 0) {
        res.status(400).json({ error: 'El precio debe ser un número mayor o igual a 0.' });
        return;
      }

      const created = await createCatalogItem({
        venue_id: asNonEmptyString(body.venue_id, 'local', 80),
        title: asNonEmptyString(body.title, 'título', 160),
        item_type: itemType,
        category: asNonEmptyString(body.category, 'categoría', 80),
        price_pyg: price,
        price_unit: asOptionalString(body.price_unit, 40) || 'unidad',
        level_or_brand: asOptionalString(body.level_or_brand, 120),
        available: body.available !== false,
        description: asOptionalString(body.description, 600),
      });

      res.status(201).json({ item: created });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Error al registrar el ítem del catálogo.',
      });
    }
  });

  app.put('/api/items/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const body = req.body ?? {};
      const itemType = body.item_type as ItemType;
      if (!ALLOWED_ITEM_TYPES.has(itemType)) {
        res.status(400).json({ error: 'Tipo de ítem inválido (instrumento, clase o servicio).' });
        return;
      }
      const price = Math.round(Number(body.price_pyg));
      if (!Number.isFinite(price) || price < 0) {
        res.status(400).json({ error: 'El precio debe ser un número mayor o igual a 0.' });
        return;
      }

      const updated = await updateCatalogItem(id, {
        venue_id: asNonEmptyString(body.venue_id, 'local', 80),
        title: asNonEmptyString(body.title, 'título', 160),
        item_type: itemType,
        category: asNonEmptyString(body.category, 'categoría', 80),
        price_pyg: price,
        price_unit: asOptionalString(body.price_unit, 40) || 'unidad',
        level_or_brand: asOptionalString(body.level_or_brand, 120),
        available: body.available !== false,
        description: asOptionalString(body.description, 600),
      });

      if (!updated) {
        res.status(404).json({ error: 'Ítem no encontrado.' });
        return;
      }
      res.json({ item: updated });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Error al actualizar el ítem.',
      });
    }
  });

  app.delete('/api/items/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const deleted = await deleteCatalogItem(id);
      if (!deleted) {
        res.status(404).json({ error: 'Ítem no encontrado.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Error al eliminar el ítem.',
      });
    }
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const message = asNonEmptyString(body.message, 'consulta', 1000);
      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const history: HistoryTurn[] = rawHistory
        .filter(
          (entry: unknown): entry is HistoryTurn =>
            typeof entry === 'object' &&
            entry !== null &&
            ((entry as HistoryTurn).role === 'user' || (entry as HistoryTurn).role === 'assistant') &&
            typeof (entry as HistoryTurn).content === 'string'
        )
        .slice(-8);

      const venues = await listVenuesWithItems();
      const reply = await askMusicAssistant(message, history, venues, getStorageMode());
      res.json(reply);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al consultar el asistente inteligente.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Sonora Asunción escuchando en http://0.0.0.0:${port} (modo: ${getStorageMode()})`);
  });
}

startServer().catch((err) => {
  console.error('Error fatal al iniciar el servidor:', err);
  process.exit(1);
});
