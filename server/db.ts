import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CatalogItem, Venue, VenueWithItems } from '../src/types/music.ts';
import { SEED_ITEMS, SEED_VENUES } from './seedData.ts';

interface LocalDatabaseShape {
  venues: Venue[];
  catalog_items: CatalogItem[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_DB_PATH = path.join(DATA_DIR, 'catalog-db.json');

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key || !url.startsWith('https://')) {
    return null;
  }
  return { url, key };
}

let supabaseClient: SupabaseClient | null = null;
function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(cfg.url, cfg.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}

export function getStorageMode(): 'supabase' | 'local' {
  return getSupabaseClient() ? 'supabase' : 'local';
}

function readLocalDb(): LocalDatabaseShape {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initial: LocalDatabaseShape = {
      venues: [...SEED_VENUES],
      catalog_items: [...SEED_ITEMS],
    };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
  return JSON.parse(raw) as LocalDatabaseShape;
}

function writeLocalDb(db: LocalDatabaseShape): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

export async function listVenuesWithItems(): Promise<VenueWithItems[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const [{ data: venues, error: vErr }, { data: items, error: iErr }] = await Promise.all([
      sb.from('venues').select('*').order('created_at', { ascending: true }),
      sb.from('catalog_items').select('*').order('created_at', { ascending: true }),
    ]);

    if (vErr) throw new Error(`Error al consultar locales en Supabase: ${vErr.message}`);
    if (iErr) throw new Error(`Error al consultar catálogo en Supabase: ${iErr.message}`);

    const safeVenues = (venues ?? []) as Venue[];
    const safeItems = (items ?? []) as CatalogItem[];

    return safeVenues.map((venue) => ({
      ...venue,
      items: safeItems.filter((item) => item.venue_id === venue.id),
    }));
  }

  const db = readLocalDb();
  return db.venues.map((venue) => ({
    ...venue,
    items: db.catalog_items.filter((item) => item.venue_id === venue.id),
  }));
}

export async function createVenue(
  input: Omit<Venue, 'id' | 'created_at'>
): Promise<Venue> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('venues')
      .insert([input])
      .select()
      .single();
    if (error) throw new Error(`Error al crear local en Supabase: ${error.message}`);
    return data as Venue;
  }

  const db = readLocalDb();
  const created: Venue = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.venues.push(created);
  writeLocalDb(db);
  return created;
}

export async function updateVenue(
  id: string,
  updates: Partial<Omit<Venue, 'id' | 'created_at'>>
): Promise<Venue | null> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('venues')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw new Error(`Error al actualizar local en Supabase: ${error.message}`);
    return (data as Venue | null) ?? null;
  }

  const db = readLocalDb();
  const idx = db.venues.findIndex((v) => v.id === id);
  if (idx === -1) return null;
  db.venues[idx] = { ...db.venues[idx], ...updates };
  writeLocalDb(db);
  return db.venues[idx];
}

export async function deleteVenue(id: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('venues')
      .delete()
      .eq('id', id)
      .select('id');
    if (error) throw new Error(`Error al eliminar local en Supabase: ${error.message}`);
    return (data?.length ?? 0) > 0;
  }

  const db = readLocalDb();
  const before = db.venues.length;
  db.venues = db.venues.filter((v) => v.id !== id);
  db.catalog_items = db.catalog_items.filter((i) => i.venue_id !== id);
  if (db.venues.length === before) return false;
  writeLocalDb(db);
  return true;
}

export async function createCatalogItem(
  input: Omit<CatalogItem, 'id' | 'created_at'>
): Promise<CatalogItem> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('catalog_items')
      .insert([input])
      .select()
      .single();
    if (error) throw new Error(`Error al crear ítem en Supabase: ${error.message}`);
    return data as CatalogItem;
  }

  const db = readLocalDb();
  const venueExists = db.venues.some((v) => v.id === input.venue_id);
  if (!venueExists) {
    throw new Error('El local seleccionado no existe.');
  }
  const created: CatalogItem = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.catalog_items.push(created);
  writeLocalDb(db);
  return created;
}

export async function updateCatalogItem(
  id: string,
  updates: Partial<Omit<CatalogItem, 'id' | 'created_at'>>
): Promise<CatalogItem | null> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('catalog_items')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw new Error(`Error al actualizar ítem en Supabase: ${error.message}`);
    return (data as CatalogItem | null) ?? null;
  }

  const db = readLocalDb();
  const idx = db.catalog_items.findIndex((i) => i.id === id);
  if (idx === -1) return null;
  db.catalog_items[idx] = { ...db.catalog_items[idx], ...updates };
  writeLocalDb(db);
  return db.catalog_items[idx];
}

export async function deleteCatalogItem(id: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('catalog_items')
      .delete()
      .eq('id', id)
      .select('id');
    if (error) throw new Error(`Error al eliminar ítem en Supabase: ${error.message}`);
    return (data?.length ?? 0) > 0;
  }

  const db = readLocalDb();
  const before = db.catalog_items.length;
  db.catalog_items = db.catalog_items.filter((i) => i.id !== id);
  if (db.catalog_items.length === before) return false;
  writeLocalDb(db);
  return true;
}

export async function seedSupabaseIfEmpty(): Promise<{ insertedVenues: number; insertedItems: number }> {
  const sb = getSupabaseClient();
  if (!sb) {
    const db = readLocalDb();
    return { insertedVenues: db.venues.length, insertedItems: db.catalog_items.length };
  }

  const { data: existing, error } = await sb.from('venues').select('id').limit(1);
  if (error) throw new Error(`No se pudo verificar Supabase: ${error.message}`);
  if (existing && existing.length > 0) {
    return { insertedVenues: 0, insertedItems: 0 };
  }

  const { error: vErr } = await sb.from('venues').insert(SEED_VENUES);
  if (vErr) throw new Error(`Error al insertar locales iniciales: ${vErr.message}`);

  const { error: iErr } = await sb.from('catalog_items').insert(SEED_ITEMS);
  if (iErr) throw new Error(`Error al insertar catálogo inicial: ${iErr.message}`);

  return { insertedVenues: SEED_VENUES.length, insertedItems: SEED_ITEMS.length };
}
