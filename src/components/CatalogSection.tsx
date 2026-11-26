import {
  ExternalLink,
  MapPin,
  Music,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CatalogItem, ItemType, Venue, VenueType, VenueWithItems } from '../types/music';
import {
  buildGoogleMapsSearchUrl,
  formatPyg,
  getItemTypeLabel,
  getVenueTypeShort,
} from '../utils/format';

interface CatalogSectionProps {
  venues: VenueWithItems[];
  loading: boolean;
  onSelectOnMap: (venueId: string) => void;
  onNewVenue: () => void;
  onEditVenue: (venue: Venue) => void;
  onDeleteVenue: (venueId: string) => Promise<void>;
  onNewItem: (venueId?: string) => void;
  onEditItem: (item: CatalogItem) => void;
  onDeleteItem: (itemId: string) => Promise<void>;
}

export function CatalogSection({
  venues,
  loading,
  onSelectOnMap,
  onNewVenue,
  onEditVenue,
  onDeleteVenue,
  onNewItem,
  onEditItem,
  onDeleteItem,
}: CatalogSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [venueTypeFilter, setVenueTypeFilter] = useState<'todos' | VenueType>('todos');
  const [itemTypeFilter, setItemTypeFilter] = useState<'todos' | ItemType>('todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('todas');
  const [viewMode, setViewMode] = useState<'locales' | 'tabla'>('locales');
  const [confirmDeleteVenueId, setConfirmDeleteVenueId] = useState<string | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const set = new Set<string>();
    venues.forEach((v) => v.items.forEach((i) => set.add(i.category)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [venues]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredVenues = useMemo(() => {
    return venues
      .filter((venue) => {
        if (venueTypeFilter !== 'todos' && venue.venue_type !== venueTypeFilter) {
          return false;
        }

        const matchingItems = venue.items.filter((item) => {
          if (itemTypeFilter !== 'todos' && item.item_type !== itemTypeFilter) return false;
          if (categoryFilter !== 'todas' && item.category !== categoryFilter) return false;
          if (!normalizedQuery) return true;
          return (
            item.title.toLowerCase().includes(normalizedQuery) ||
            item.category.toLowerCase().includes(normalizedQuery) ||
            item.level_or_brand.toLowerCase().includes(normalizedQuery) ||
            item.description.toLowerCase().includes(normalizedQuery)
          );
        });

        const venueMatchesQuery =
          !normalizedQuery ||
          venue.name.toLowerCase().includes(normalizedQuery) ||
          venue.neighborhood.toLowerCase().includes(normalizedQuery) ||
          venue.address.toLowerCase().includes(normalizedQuery) ||
          venue.description.toLowerCase().includes(normalizedQuery);

        if (itemTypeFilter !== 'todos' || categoryFilter !== 'todas') {
          return matchingItems.length > 0;
        }

        return venueMatchesQuery || matchingItems.length > 0;
      })
      .map((venue) => {
        const filteredItems = venue.items.filter((item) => {
          if (itemTypeFilter !== 'todos' && item.item_type !== itemTypeFilter) return false;
          if (categoryFilter !== 'todas' && item.category !== categoryFilter) return false;
          if (!normalizedQuery) return true;
          const venueMatchesDirect =
            venue.name.toLowerCase().includes(normalizedQuery) ||
            venue.neighborhood.toLowerCase().includes(normalizedQuery);
          if (venueMatchesDirect) return true;
          return (
            item.title.toLowerCase().includes(normalizedQuery) ||
            item.category.toLowerCase().includes(normalizedQuery) ||
            item.level_or_brand.toLowerCase().includes(normalizedQuery) ||
            item.description.toLowerCase().includes(normalizedQuery)
          );
        });

        return {
          ...venue,
          filteredItems,
        };
      });
  }, [venues, venueTypeFilter, itemTypeFilter, categoryFilter, normalizedQuery]);

  const flatFilteredItems = useMemo(() => {
    return filteredVenues.flatMap((v) =>
      v.filteredItems.map((item) => ({
        item,
        venue: v,
      }))
    );
  }, [filteredVenues]);

  return (
    <section id="catalogo" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Cabecera y botones de alta */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-2">
              Directorio dinámico · Altas, bajas y modificaciones
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Catálogo de locales, instrumentos, clases y servicios
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNewItem()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 border border-teal-700/20 rounded-lg hover:bg-teal-100/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Agregar instrumento o servicio</span>
            </button>
            <button
              type="button"
              onClick={onNewVenue}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nuevo local</span>
            </button>
          </div>
        </div>

        {/* Barra de búsqueda y filtros */}
        <div className="p-4 bg-teal-50/50 border border-teal-900/10 rounded-xl space-y-4 mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-5 relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar guitarra, piano, luthería, Villa Morra..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-teal-900/15 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div className="lg:col-span-4">
              <select
                aria-label="Filtrar por categoría"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-teal-900/15 rounded-lg text-slate-800 focus:outline-none focus:border-teal-600"
              >
                <option value="todas">Todas las categorías</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3 flex items-center justify-start lg:justify-end gap-1 p-1 bg-white border border-teal-900/10 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('locales')}
                className={`flex-1 lg:flex-initial px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'locales'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Por locales
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tabla')}
                className={`flex-1 lg:flex-initial px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'tabla'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tabla de precios
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Filtro por tipo de local */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-teal-900/10 rounded-lg">
              {(
                [
                  { id: 'todos', label: 'Todos los locales' },
                  { id: 'tienda', label: 'Tiendas' },
                  { id: 'escuela', label: 'Escuelas' },
                  { id: 'estudio', label: 'Estudios' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setVenueTypeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    venueTypeFilter === tab.id
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-teal-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Filtro por tipo de instrumento o servicio */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-teal-900/10 rounded-lg">
              {(
                [
                  { id: 'todos', label: 'Todo el catálogo' },
                  { id: 'instrumento', label: 'Instrumentos' },
                  { id: 'clase', label: 'Clases' },
                  { id: 'servicio', label: 'Servicios' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setItemTypeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    itemTypeFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-teal-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Estado de carga */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 bg-teal-50/40 border border-teal-900/10 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : filteredVenues.length === 0 ? (
          <div className="p-12 text-center border border-teal-900/10 rounded-xl bg-teal-50/30">
            <p className="text-base font-semibold text-slate-900">
              No se encontraron resultados con los filtros actuales
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Prueba limpiar la búsqueda o registra un nuevo local o instrumento en el catálogo.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setVenueTypeFilter('todos');
                  setItemTypeFilter('todos');
                  setCategoryFilter('todas');
                }}
                className="px-4 py-2 text-sm font-medium text-teal-800 bg-white border border-teal-700/25 rounded-lg hover:bg-teal-50 cursor-pointer"
              >
                Limpiar filtros
              </button>
              <button
                type="button"
                onClick={onNewVenue}
                className="px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 cursor-pointer"
              >
                Registrar local
              </button>
            </div>
          </div>
        ) : viewMode === 'locales' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVenues.map((venue) => {
              const imageFailed = brokenImages[venue.id];
              return (
                <article
                  key={venue.id}
                  className="bg-white border border-teal-900/10 rounded-xl overflow-hidden flex flex-col justify-between hover:border-teal-600/40 transition-colors"
                >
                  <div>
                    <div className="aspect-[4/3] bg-teal-50 overflow-hidden border-b border-teal-900/10">
                      {!imageFailed && venue.image_url ? (
                        <img
                          src={venue.image_url}
                          alt={`${venue.name} en ${venue.neighborhood}, Asunción`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [venue.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-teal-50 to-white p-6 text-center">
                          <Music className="w-8 h-8 text-teal-600 mb-2" aria-hidden="true" />
                          <span className="text-sm font-semibold text-slate-800">
                            {venue.name}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs font-medium text-teal-700">
                        <span>{getVenueTypeShort(venue.venue_type)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{venue.neighborhood}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {venue.filteredItems.length}{' '}
                          {venue.filteredItems.length === 1 ? 'ítem' : 'ítems'}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                        {venue.name}
                      </h3>

                      <p className="mt-2 text-xs text-slate-600 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{venue.address}</span>
                      </p>

                      <p className="mt-1 text-xs text-slate-600 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-teal-600 shrink-0" aria-hidden="true" />
                        <span>{venue.phone}</span>
                      </p>

                      {/* Lista de ítems destacados */}
                      <div className="mt-4 pt-4 border-t border-teal-900/10">
                        {venue.filteredItems.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            Sin ítems registrados aún.
                          </p>
                        ) : (
                          <ul className="space-y-2.5">
                            {venue.filteredItems.slice(0, 4).map((item) => (
                              <li
                                key={item.id}
                                className="flex items-start justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-slate-500">
                                    {getItemTypeLabel(item.item_type)} · {item.category}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono font-semibold text-teal-800 tabular-nums whitespace-nowrap">
                                    {formatPyg(item.price_pyg)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onEditItem(item)}
                                    title="Editar ítem"
                                    className="p-1 text-slate-400 hover:text-teal-700 cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                </div>
                              </li>
                            ))}
                            {venue.filteredItems.length > 4 && (
                              <li className="text-xs text-teal-700 font-medium">
                                +{venue.filteredItems.length - 4} más en la tabla de precios
                              </li>
                            )}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Acciones del local */}
                  <div className="px-5 py-3.5 bg-teal-50/40 border-t border-teal-900/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectOnMap(venue.id)}
                        className="text-xs font-medium text-teal-700 hover:text-teal-900 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Ver en mapa
                      </button>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <a
                        href={buildGoogleMapsSearchUrl(venue.latitude, venue.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-teal-700 whitespace-nowrap"
                      >
                        <span>Google Maps</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNewItem(venue.id)}
                        title="Agregar ítem a este local"
                        className="px-2 py-1 text-xs font-medium text-teal-800 bg-white border border-teal-900/15 rounded hover:bg-teal-50 cursor-pointer whitespace-nowrap"
                      >
                        + Ítem
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditVenue(venue)}
                        title="Editar local"
                        className="p-1.5 text-slate-600 hover:text-teal-700 bg-white border border-teal-900/15 rounded cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      {confirmDeleteVenueId === venue.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteVenue(venue.id);
                            setConfirmDeleteVenueId(null);
                          }}
                          className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 cursor-pointer whitespace-nowrap"
                        >
                          Confirmar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteVenueId(venue.id)}
                          title="Eliminar local"
                          className="p-1.5 text-slate-600 hover:text-red-600 bg-white border border-teal-900/15 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Vista de tabla completa de instrumentos, clases, servicios y precios */
          <div id="gestion" className="bg-white border border-teal-900/10 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-teal-50/70 border-b border-teal-900/10 text-xs font-semibold text-slate-700">
                    <th className="py-3 px-4">Producto / Clase / Servicio</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Categoría</th>
                    <th className="py-3 px-4">Local y Barrio</th>
                    <th className="py-3 px-4 text-right">Precio (PYG)</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-teal-900/10 text-sm">
                  {flatFilteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        No hay ítems en el catálogo que coincidan con el filtro.
                      </td>
                    </tr>
                  ) : (
                    flatFilteredItems.map(({ item, venue }) => (
                      <tr key={item.id} className="hover:bg-teal-50/30 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{item.title}</p>
                          <p className="text-xs text-slate-500">
                            {item.level_or_brand || item.description}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {getItemTypeLabel(item.item_type)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onSelectOnMap(venue.id)}
                            className="text-xs font-medium text-teal-700 hover:underline text-left cursor-pointer"
                          >
                            {venue.name} · {venue.neighborhood}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatPyg(item.price_pyg)} / {item.price_unit}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEditItem(item)}
                              title="Editar ítem"
                              className="p-1.5 text-slate-600 hover:text-teal-700 border border-teal-900/10 rounded cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            {confirmDeleteItemId === item.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteItem(item.id);
                                  setConfirmDeleteItemId(null);
                                }}
                                className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 cursor-pointer"
                              >
                                Eliminar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteItemId(item.id)}
                                title="Eliminar ítem"
                                className="p-1.5 text-slate-600 hover:text-red-600 border border-teal-900/10 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
