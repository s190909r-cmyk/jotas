export type VenueType = 'tienda' | 'estudio' | 'escuela';

export type ItemType = 'instrumento' | 'clase' | 'servicio';

export interface Venue {
  id: string;
  name: string;
  venue_type: VenueType;
  address: string;
  neighborhood: string;
  city: string;
  phone: string;
  email: string;
  schedule: string;
  latitude: number;
  longitude: number;
  description: string;
  image_url: string;
  created_at: string;
}

export interface CatalogItem {
  id: string;
  venue_id: string;
  title: string;
  item_type: ItemType;
  category: string;
  price_pyg: number;
  price_unit: string;
  level_or_brand: string;
  available: boolean;
  description: string;
  created_at: string;
}

export interface VenueWithItems extends Venue {
  items: CatalogItem[];
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  referencedVenueIds?: string[];
}

export interface DataStatus {
  storageMode: 'supabase' | 'local';
  aiConfigured: boolean;
  venueCount: number;
  itemCount: number;
}
