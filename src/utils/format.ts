import type { ItemType, VenueType } from '../types/music';

export function formatPyg(amount: number): string {
  return `Gs. ${Math.round(amount).toLocaleString('es-PY')}`;
}

export function getVenueTypeLabel(type: VenueType): string {
  switch (type) {
    case 'tienda':
      return 'Tienda de instrumentos';
    case 'estudio':
      return 'Estudio de grabación';
    case 'escuela':
      return 'Escuela de música';
  }
}

export function getVenueTypeShort(type: VenueType): string {
  switch (type) {
    case 'tienda':
      return 'Tienda';
    case 'estudio':
      return 'Estudio';
    case 'escuela':
      return 'Escuela';
  }
}

export function getItemTypeLabel(type: ItemType): string {
  switch (type) {
    case 'instrumento':
      return 'Instrumento';
    case 'clase':
      return 'Clase';
    case 'servicio':
      return 'Servicio';
  }
}

export function buildGoogleMapsSearchUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function buildGoogleMapsEmbedUrl(lat: number, lng: number): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
}

export const ASUNCION_NEIGHBORHOOD_PRESETS: Array<{
  neighborhood: string;
  lat: number;
  lng: number;
}> = [
  { neighborhood: 'Centro', lat: -25.282197, lng: -57.6351 },
  { neighborhood: 'Villa Morra', lat: -25.29472, lng: -57.58124 },
  { neighborhood: 'Carmelitas', lat: -25.28965, lng: -57.57142 },
  { neighborhood: 'Las Mercedes', lat: -25.28694, lng: -57.61185 },
  { neighborhood: 'Sajonia', lat: -25.29238, lng: -57.6512 },
  { neighborhood: 'Barrio Jara', lat: -25.27684, lng: -57.60295 },
  { neighborhood: 'Mburucuyá', lat: -25.27841, lng: -57.56982 },
  { neighborhood: 'Manorá', lat: -25.2839, lng: -57.5681 },
];
