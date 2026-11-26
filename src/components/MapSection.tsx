import L from 'leaflet';
import {
  Check,
  Compass,
  Copy,
  ExternalLink,
  Layers,
  MapPin,
  Navigation,
  Phone,
  Plus,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { VenueWithItems } from '../types/music';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsSearchUrl,
  formatPyg,
  getItemTypeLabel,
  getVenueTypeLabel,
  getVenueTypeShort,
} from '../utils/format';

interface MapSectionProps {
  venues: VenueWithItems[];
  selectedVenueId: string | null;
  onSelectVenue: (id: string) => void;
  onAddItemForVenue: (venueId: string) => void;
}

function createPinIcon(venue: VenueWithItems, isSelected: boolean): L.DivIcon {
  const shortLabel = getVenueTypeShort(venue.venue_type);
  const bg = isSelected ? '#0f766e' : '#0d9488';
  const ring = isSelected ? 'box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.25); transform: scale(1.08);' : '';
  const safeName = venue.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return L.divIcon({
    className: 'sonora-marker-pin',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;${ring}transition:transform 150ms ease;">
        <div style="background:${bg};color:#ffffff;padding:5px 10px;border-radius:8px;font-size:11px;font-weight:600;white-space:nowrap;border:1.5px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.18);">
          ${shortLabel} · ${safeName.length > 20 ? `${safeName.slice(0, 19)}…` : safeName}
        </div>
        <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${bg};margin-top:-1px;"></div>
      </div>
    `,
    iconSize: [140, 38],
    iconAnchor: [70, 38],
  });
}

export function MapSection({
  venues,
  selectedVenueId,
  onSelectVenue,
  onAddItemForVenue,
}: MapSectionProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [mapMode, setMapMode] = useState<'osm' | 'gmaps'>('osm');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedVenue =
    venues.find((v) => v.id === selectedVenueId) ?? venues[0] ?? null;

  useEffect(() => {
    if (mapMode !== 'osm') return;
    const container = mapContainerRef.current;
    if (!container) return;

    if (!mapInstanceRef.current) {
      const map = L.map(container, {
        center: [-25.2865, -57.606],
        zoom: 13,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    venues.forEach((venue) => {
      const isSelected = selectedVenue?.id === venue.id;
      const marker = L.marker([venue.latitude, venue.longitude], {
        icon: createPinIcon(venue, isSelected),
        title: venue.name,
      });

      marker.on('click', () => {
        onSelectVenue(venue.id);
      });

      marker.addTo(layer);
    });

    return () => {
      // keep instance mounted while in osm mode; cleanup on unmount below
    };
  }, [venues, selectedVenue?.id, mapMode, onSelectVenue]);

  useEffect(() => {
    if (mapMode === 'osm' && mapInstanceRef.current && selectedVenue) {
      mapInstanceRef.current.panTo([selectedVenue.latitude, selectedVenue.longitude], {
        animate: true,
        duration: 0.4,
      });
    }
  }, [selectedVenue?.id, mapMode]);

  useEffect(() => {
    if (mapMode === 'gmaps' && mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    }
  }, [mapMode]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const handleCopyCoords = async (venue: VenueWithItems) => {
    const coordsText = `${venue.latitude}, ${venue.longitude}`;
    try {
      await navigator.clipboard.writeText(coordsText);
      setCopiedId(venue.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // clipboard fallback ignored cleanly
    }
  };

  return (
    <section id="mapa" className="py-16 bg-teal-50/40 border-y border-teal-900/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-2">
              Geolocalización en Asunción, Paraguay
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Mapa interactivo OpenStreetMap y enlace a Google Maps
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              Selecciona cualquier marcador en Asunción para consultar su catálogo y transferir sus coordenadas exactas directamente a Google Maps.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-white border border-teal-900/10 rounded-lg self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setMapMode('osm')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mapMode === 'osm'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-700 hover:bg-teal-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>OpenStreetMap ({venues.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMapMode('gmaps')}
              disabled={!selectedVenue}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                mapMode === 'gmaps'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-700 hover:bg-teal-50'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Vista Google Maps</span>
            </button>
          </div>
        </div>

        {/* Selector rápido de ubicaciones registradas */}
        {venues.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4">
            {venues.map((v) => {
              const active = selectedVenue?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVenue(v.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white text-slate-700 border-teal-900/10 hover:border-teal-600/40 hover:text-teal-800'
                  }`}
                >
                  {v.neighborhood} · {v.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Mapa Principal */}
          <div className="lg:col-span-7 bg-white border border-teal-900/10 rounded-xl overflow-hidden min-h-[420px] lg:min-h-[540px] flex flex-col">
            {mapMode === 'osm' ? (
              <div ref={mapContainerRef} className="w-full flex-1 min-h-[420px] lg:min-h-[540px]" />
            ) : selectedVenue ? (
              <div className="flex-1 flex flex-col">
                <div className="px-4 py-2.5 bg-teal-50 border-b border-teal-900/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                  <span>
                    Coordenadas sincronizadas desde OpenStreetMap:{' '}
                    <span className="font-mono font-medium text-teal-800">
                      {selectedVenue.latitude}, {selectedVenue.longitude}
                    </span>
                  </span>
                  <a
                    href={buildGoogleMapsSearchUrl(selectedVenue.latitude, selectedVenue.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Abrir en pestaña de Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                <iframe
                  title={`Google Maps - ${selectedVenue.name}`}
                  src={buildGoogleMapsEmbedUrl(selectedVenue.latitude, selectedVenue.longitude)}
                  className="w-full flex-1 min-h-[400px] lg:min-h-[500px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
                Registra un local para visualizarlo en Google Maps.
              </div>
            )}
          </div>

          {/* Ficha del marcador seleccionado */}
          <div className="lg:col-span-5 bg-white border border-teal-900/10 rounded-xl p-6 flex flex-col justify-between">
            {selectedVenue ? (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center gap-2 text-xs text-teal-700 font-medium">
                    <span>{getVenueTypeLabel(selectedVenue.venue_type)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedVenue.neighborhood}</span>
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    {selectedVenue.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {selectedVenue.description || 'Local musical registrado en Asunción.'}
                  </p>
                </div>

                <div className="space-y-2 pt-4 border-t border-teal-900/10 text-sm text-slate-700">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {selectedVenue.address}, {selectedVenue.neighborhood} · {selectedVenue.city}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                    <span>
                      {selectedVenue.phone}
                      {selectedVenue.schedule ? ` · ${selectedVenue.schedule}` : ''}
                    </span>
                  </div>
                </div>

                {/* Bloque de coordenadas conectadas OSM -> Google Maps */}
                <div className="p-4 bg-teal-50/70 border border-teal-900/10 rounded-lg space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700">
                      Coordenadas guardadas (OSM / GPS)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCoords(selectedVenue)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedId === selectedVenue.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="font-mono text-xs text-slate-900 tabular-nums bg-white px-3 py-2 rounded border border-teal-900/10">
                    Lat: {selectedVenue.latitude.toFixed(6)} · Lng: {selectedVenue.longitude.toFixed(6)}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <a
                      href={buildGoogleMapsSearchUrl(selectedVenue.latitude, selectedVenue.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Abrir en Google Maps</span>
                    </a>
                    <a
                      href={buildGoogleMapsDirectionsUrl(selectedVenue.latitude, selectedVenue.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-white border border-teal-700/25 rounded-lg hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cómo llegar</span>
                    </a>
                  </div>
                </div>

                {/* Catálogo resumido del local */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Oferta disponible ({selectedVenue.items.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => onAddItemForVenue(selectedVenue.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Agregar ítem</span>
                    </button>
                  </div>

                  {selectedVenue.items.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      Este local aún no tiene instrumentos, clases o servicios cargados.
                    </p>
                  ) : (
                    <ul className="divide-y divide-teal-900/10 max-h-48 overflow-y-auto pr-1">
                      {selectedVenue.items.map((item) => (
                        <li key={item.id} className="py-2 flex items-baseline justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {getItemTypeLabel(item.item_type)} · {item.category}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums whitespace-nowrap shrink-0">
                            {formatPyg(item.price_pyg)} / {item.price_unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500">
                No hay ubicaciones registradas todavía.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
