import { ArrowRight, MapPin, Music } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AssistantSection } from './components/AssistantSection';
import { CatalogSection } from './components/CatalogSection';
import { Header } from './components/Header';
import { ItemModal } from './components/ItemModal';
import { MapSection } from './components/MapSection';
import { VenueModal } from './components/VenueModal';
import type { CatalogItem, Venue, VenueWithItems } from './types/music';

const HERO_IMAGE = '/src/assets/images/hero_asuncion_music_1795694481651.jpg';

export default function App() {
  const [venues, setVenues] = useState<VenueWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [heroImageBroken, setHeroImageBroken] = useState(false);

  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);

  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [defaultItemVenueId, setDefaultItemVenueId] = useState<string | null>(null);

  const fetchVenues = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch('/api/venues');
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'No se pudieron cargar los locales.');
      }
      const list = (data.venues ?? []) as VenueWithItems[];
      setVenues(list);
      setSelectedVenueId((prev) =>
        prev && list.some((v) => v.id === prev) ? prev : list[0]?.id ?? null
      );
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Error de conexión con la base de datos.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchVenues();
  }, [fetchVenues]);

  const metrics = useMemo(() => {
    let instruments = 0;
    let classes = 0;
    let services = 0;
    venues.forEach((v) => {
      v.items.forEach((item) => {
        if (item.item_type === 'instrumento') instruments += 1;
        else if (item.item_type === 'clase') classes += 1;
        else if (item.item_type === 'servicio') services += 1;
      });
    });
    return {
      venues: venues.length,
      instruments,
      classes,
      services,
    };
  }, [venues]);

  const handleSelectOnMap = useCallback((venueId: string) => {
    setSelectedVenueId(venueId);
    const el = document.getElementById('mapa');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleSaveVenue = async (
    payload: Omit<Venue, 'id' | 'created_at'>,
    editingId?: string
  ) => {
    const url = editingId ? `/api/venues/${editingId}` : '/api/venues';
    const method = editingId ? 'PUT' : 'POST';
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Error al guardar el local.');
    }
    await fetchVenues();
    if (data.venue?.id) {
      setSelectedVenueId(data.venue.id);
    }
  };

  const handleDeleteVenue = async (venueId: string) => {
    const response = await fetch(`/api/venues/${venueId}`, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'No se pudo eliminar el local.');
    }
    await fetchVenues();
  };

  const handleSaveItem = async (
    payload: Omit<CatalogItem, 'id' | 'created_at'>,
    editingId?: string
  ) => {
    const url = editingId ? `/api/items/${editingId}` : '/api/items';
    const method = editingId ? 'PUT' : 'POST';
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Error al guardar el ítem.');
    }
    await fetchVenues();
  };

  const handleDeleteItem = async (itemId: string) => {
    const response = await fetch(`/api/items/${itemId}`, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'No se pudo eliminar el ítem.');
    }
    await fetchVenues();
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header
        onNewVenue={() => {
          setEditingVenue(null);
          setVenueModalOpen(true);
        }}
      />

      <main className="flex-1">
        {/* Hero Split */}
        <section id="inicio" className="bg-gradient-to-b from-teal-50/60 to-white pt-10 pb-14 border-b border-teal-900/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center py-4">
                <p className="text-xs font-semibold text-teal-700 mb-3 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Asunción, Paraguay · Directorio Musical</span>
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 text-balance leading-[1.12]">
                  Tiendas de música, estudios y escuelas en Asunción
                </h1>

                <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                  Explora instrumentos disponibles, clases de piano o guitarra, servicios de grabación y precios reales en Guaraníes. Visualiza cada ubicación en OpenStreetMap y ábrela directamente en Google Maps.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <a
                    href="#mapa"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Explorar mapa interactivo</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <a
                    href="#asistente"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-teal-800 bg-white border border-teal-700/20 rounded-lg hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Consultar al asistente</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-teal-900/10 bg-teal-50">
                  {!heroImageBroken ? (
                    <img
                      src={HERO_IMAGE}
                      alt="Salón de instrumentos musicales con guitarras acústicas, piano vertical y estudio en Asunción"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageBroken(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-teal-50 to-white">
                      <Music className="w-10 h-10 text-teal-600 mb-3" aria-hidden="true" />
                      <p className="text-base font-semibold text-slate-900">
                        Sonora Asunción
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        Catálogo musical y mapa interactivo
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Franja resumen de 4 columnas */}
            <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-white border border-teal-900/10 rounded-xl">
                <p className="text-xs font-medium text-slate-500">Locales en Asunción</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-teal-700">
                  {metrics.venues}
                </p>
              </div>
              <div className="p-4 bg-white border border-teal-900/10 rounded-xl">
                <p className="text-xs font-medium text-slate-500">Instrumentos</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {metrics.instruments}
                </p>
              </div>
              <div className="p-4 bg-white border border-teal-900/10 rounded-xl">
                <p className="text-xs font-medium text-slate-500">Clases de música</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {metrics.classes}
                </p>
              </div>
              <div className="p-4 bg-white border border-teal-900/10 rounded-xl">
                <p className="text-xs font-medium text-slate-500">Estudios y luthería</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {metrics.services}
                </p>
              </div>
            </div>

            {loadError && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800 flex items-center justify-between gap-4">
                <span>{loadError}</span>
                <button
                  type="button"
                  onClick={() => void fetchVenues()}
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-red-300 rounded-lg hover:bg-red-50 cursor-pointer"
                >
                  Reintentar
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Catálogo y CRUD */}
        <CatalogSection
          venues={venues}
          loading={loading}
          onSelectOnMap={handleSelectOnMap}
          onNewVenue={() => {
            setEditingVenue(null);
            setVenueModalOpen(true);
          }}
          onEditVenue={(venue) => {
            setEditingVenue(venue);
            setVenueModalOpen(true);
          }}
          onDeleteVenue={handleDeleteVenue}
          onNewItem={(venueId) => {
            setEditingItem(null);
            setDefaultItemVenueId(venueId ?? null);
            setItemModalOpen(true);
          }}
          onEditItem={(item) => {
            setEditingItem(item);
            setDefaultItemVenueId(item.venue_id);
            setItemModalOpen(true);
          }}
          onDeleteItem={handleDeleteItem}
        />

        {/* Mapa OpenStreetMap + Enlace a Google Maps */}
        <MapSection
          venues={venues}
          selectedVenueId={selectedVenueId}
          onSelectVenue={setSelectedVenueId}
          onAddItemForVenue={(venueId) => {
            setEditingItem(null);
            setDefaultItemVenueId(venueId);
            setItemModalOpen(true);
          }}
        />

        {/* Asistente Inteligente Gemini */}
        <AssistantSection
          venues={venues}
          onSelectVenueOnMap={handleSelectOnMap}
        />
      </main>

      <footer className="border-t border-teal-900/10 bg-teal-50/40 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <p>
            Sonora Asunción · Catálogo musical de Asunción, Paraguay
          </p>
          <div className="flex items-center gap-4">
            <a href="#catalogo" className="hover:text-teal-700">
              Catálogo
            </a>
            <a href="#mapa" className="hover:text-teal-700">
              Mapa
            </a>
            <a href="#asistente" className="hover:text-teal-700">
              Asistente
            </a>
          </div>
        </div>
      </footer>

      <VenueModal
        isOpen={venueModalOpen}
        editingVenue={editingVenue}
        onClose={() => setVenueModalOpen(false)}
        onSave={handleSaveVenue}
      />

      <ItemModal
        isOpen={itemModalOpen}
        venues={venues}
        defaultVenueId={defaultItemVenueId}
        editingItem={editingItem}
        onClose={() => setItemModalOpen(false)}
        onSave={handleSaveItem}
      />
    </div>
  );
}
