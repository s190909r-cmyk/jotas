import L from 'leaflet';
import { ExternalLink, MapPin, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Venue, VenueType } from '../types/music';
import {
  ASUNCION_NEIGHBORHOOD_PRESETS,
  buildGoogleMapsSearchUrl,
} from '../utils/format';

interface VenueModalProps {
  isOpen: boolean;
  editingVenue: Venue | null;
  onClose: () => void;
  onSave: (
    payload: Omit<Venue, 'id' | 'created_at'>,
    editingId?: string
  ) => Promise<void>;
}

const DEFAULT_IMAGES: Record<VenueType, string> = {
  tienda: '/src/assets/images/venue_guitar_shop_1795694482322.jpg',
  estudio: '/src/assets/images/venue_recording_studio_1795694482120.jpg',
  escuela: '/src/assets/images/venue_music_academy_1795694482989.jpg',
};

export function VenueModal({
  isOpen,
  editingVenue,
  onClose,
  onSave,
}: VenueModalProps) {
  const [name, setName] = useState('');
  const [venueType, setVenueType] = useState<VenueType>('tienda');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('Centro');
  const [city, setCity] = useState('Asunción, Paraguay');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [schedule, setSchedule] = useState('');
  const [latitude, setLatitude] = useState(-25.282197);
  const [longitude, setLongitude] = useState(-57.6351);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickerMapRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingVenue) {
      setName(editingVenue.name);
      setVenueType(editingVenue.venue_type);
      setAddress(editingVenue.address);
      setNeighborhood(editingVenue.neighborhood);
      setCity(editingVenue.city);
      setPhone(editingVenue.phone);
      setEmail(editingVenue.email);
      setSchedule(editingVenue.schedule);
      setLatitude(editingVenue.latitude);
      setLongitude(editingVenue.longitude);
      setDescription(editingVenue.description);
    } else {
      setName('');
      setVenueType('tienda');
      setAddress('');
      setNeighborhood('Villa Morra');
      setCity('Asunción, Paraguay');
      setPhone('');
      setEmail('');
      setSchedule('Lun–Vie 09:00–18:00');
      setLatitude(-25.29472);
      setLongitude(-57.58124);
      setDescription('');
    }
  }, [isOpen, editingVenue]);

  useEffect(() => {
    if (!isOpen) {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
        markerRef.current = null;
      }
      return;
    }

    const timer = setTimeout(() => {
      const container = pickerMapRef.current;
      if (!container || leafletMapRef.current) return;

      const map = L.map(container, {
        center: [latitude, longitude],
        zoom: 13,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      const marker = L.circleMarker([latitude, longitude], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0d9488',
        fillOpacity: 1,
      }).addTo(map);

      map.on('click', (e: L.LeafletMouseEvent) => {
        const nextLat = Number(e.latlng.lat.toFixed(6));
        const nextLng = Number(e.latlng.lng.toFixed(6));
        setLatitude(nextLat);
        setLongitude(nextLng);
      });

      leafletMapRef.current = map;
      markerRef.current = marker;
    }, 80);

    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (leafletMapRef.current && markerRef.current && Number.isFinite(latitude) && Number.isFinite(longitude)) {
      markerRef.current.setLatLng([latitude, longitude]);
      leafletMapRef.current.panTo([latitude, longitude]);
    }
  }, [latitude, longitude]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSave(
        {
          name,
          venue_type: venueType,
          address,
          neighborhood,
          city,
          phone,
          email,
          schedule,
          latitude,
          longitude,
          description,
          image_url: editingVenue?.image_url || DEFAULT_IMAGES[venueType],
        },
        editingVenue?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el local.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="venue-modal-title"
    >
      <div className="bg-white border border-teal-900/15 rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-teal-900/10 flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 id="venue-modal-title" className="text-lg font-bold text-slate-900">
            {editingVenue ? 'Editar local en Asunción' : 'Registrar nuevo local en Asunción'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-teal-50 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nombre del local *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Casa Sonora Palma"
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tipo de local *
              </label>
              <select
                value={venueType}
                onChange={(e) => setVenueType(e.target.value as VenueType)}
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="tienda">Tienda de instrumentos</option>
                <option value="escuela">Escuela / Conservatorio</option>
                <option value="estudio">Estudio de grabación / Ensayo</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Dirección exacta *
              </label>
              <input
                required
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej: Av. España 1240 c/ Perú"
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Barrio en Asunción *
              </label>
              <input
                required
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="Ej: Villa Morra"
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Teléfono / WhatsApp *
              </label>
              <input
                required
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+595 981 000 000"
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Horario de atención
              </label>
              <input
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Lun–Vie 08:30–18:30"
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Descripción del local
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Especialidades, marcas, aulas o equipamiento..."
              className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          {/* Selector de ubicación OpenStreetMap sincronizado con Google Maps */}
          <div className="p-4 bg-teal-50/60 border border-teal-900/10 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <MapPin className="w-4 h-4 text-teal-600" aria-hidden="true" />
                <span>Ubicación en OpenStreetMap (haz clic en el mapa para fijar el pin)</span>
              </div>
              <a
                href={buildGoogleMapsSearchUrl(latitude, longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
              >
                <span>Verificar en Google Maps</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ASUNCION_NEIGHBORHOOD_PRESETS.map((preset) => (
                <button
                  key={preset.neighborhood}
                  type="button"
                  onClick={() => {
                    setNeighborhood(preset.neighborhood);
                    setLatitude(preset.lat);
                    setLongitude(preset.lng);
                  }}
                  className="px-2.5 py-1 text-xs font-medium bg-white border border-teal-900/15 rounded hover:border-teal-600 hover:text-teal-700 cursor-pointer"
                >
                  {preset.neighborhood}
                </button>
              ))}
            </div>

            <div
              ref={pickerMapRef}
              className="w-full h-48 rounded-lg border border-teal-900/15 overflow-hidden bg-white"
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Latitud
                </label>
                <input
                  required
                  type="number"
                  step="0.000001"
                  value={latitude}
                  onChange={(e) => setLatitude(Number(e.target.value))}
                  className="w-full px-3 py-1.5 font-mono text-xs bg-white border border-teal-900/15 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Longitud
                </label>
                <input
                  required
                  type="number"
                  step="0.000001"
                  value={longitude}
                  onChange={(e) => setLongitude(Number(e.target.value))}
                  className="w-full px-3 py-1.5 font-mono text-xs bg-white border border-teal-900/15 rounded-lg tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-teal-900/15 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Guardando...' : editingVenue ? 'Guardar cambios' : 'Registrar local'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
