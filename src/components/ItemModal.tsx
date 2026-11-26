import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { CatalogItem, ItemType, VenueWithItems } from '../types/music';

interface ItemModalProps {
  isOpen: boolean;
  venues: VenueWithItems[];
  defaultVenueId: string | null;
  editingItem: CatalogItem | null;
  onClose: () => void;
  onSave: (
    payload: Omit<CatalogItem, 'id' | 'created_at'>,
    editingId?: string
  ) => Promise<void>;
}

const CATEGORY_OPTIONS = [
  'Guitarras',
  'Pianos y Teclados',
  'Cuerdas Tradicionales',
  'Cuerdas',
  'Bajos',
  'Percusión',
  'Luthería',
  'Grabación',
  'Producción',
  'Salas de Ensayo',
  'Sonido y Backline',
  'Canto y Teoría',
  'Iniciación',
];

export function ItemModal({
  isOpen,
  venues,
  defaultVenueId,
  editingItem,
  onClose,
  onSave,
}: ItemModalProps) {
  const [venueId, setVenueId] = useState('');
  const [title, setTitle] = useState('');
  const [itemType, setItemType] = useState<ItemType>('instrumento');
  const [category, setCategory] = useState('Guitarras');
  const [pricePyg, setPricePyg] = useState('1500000');
  const [priceUnit, setPriceUnit] = useState('unidad');
  const [levelOrBrand, setLevelOrBrand] = useState('');
  const [available, setAvailable] = useState(true);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingItem) {
      setVenueId(editingItem.venue_id);
      setTitle(editingItem.title);
      setItemType(editingItem.item_type);
      setCategory(editingItem.category);
      setPricePyg(String(editingItem.price_pyg));
      setPriceUnit(editingItem.price_unit);
      setLevelOrBrand(editingItem.level_or_brand);
      setAvailable(editingItem.available);
      setDescription(editingItem.description);
    } else {
      setVenueId(defaultVenueId || venues[0]?.id || '');
      setTitle('');
      setItemType('instrumento');
      setCategory('Guitarras');
      setPricePyg('1200000');
      setPriceUnit('unidad');
      setLevelOrBrand('');
      setAvailable(true);
      setDescription('');
    }
  }, [isOpen, editingItem, defaultVenueId, venues]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSave(
        {
          venue_id: venueId,
          title,
          item_type: itemType,
          category,
          price_pyg: Number(pricePyg),
          price_unit: priceUnit,
          level_or_brand: levelOrBrand,
          available,
          description,
        },
        editingItem?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el ítem.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
    >
      <div className="bg-white border border-teal-900/15 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-teal-900/10 flex items-center justify-between">
          <h3 id="item-modal-title" className="text-lg font-bold text-slate-900">
            {editingItem ? 'Editar ítem del catálogo' : 'Agregar instrumento, clase o servicio'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Local asociado *
            </label>
            <select
              required
              value={venueId}
              onChange={(e) => setVenueId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg bg-white focus:outline-none focus:border-teal-600"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.neighborhood})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nombre del instrumento, clase o servicio *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Clases de Piano o Guitarra Yamaha C40"
              className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tipo *
              </label>
              <select
                value={itemType}
                onChange={(e) => {
                  const next = e.target.value as ItemType;
                  setItemType(next);
                  if (!editingItem) {
                    setPriceUnit(
                      next === 'clase' ? 'mes' : next === 'servicio' ? 'hora' : 'unidad'
                    );
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="instrumento">Instrumento</option>
                <option value="clase">Clase</option>
                <option value="servicio">Servicio</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Categoría *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg bg-white focus:outline-none focus:border-teal-600"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Precio en Guaraníes (PYG) *
              </label>
              <input
                required
                type="number"
                min={0}
                step={1000}
                value={pricePyg}
                onChange={(e) => setPricePyg(e.target.value)}
                className="w-full px-3 py-2 font-mono text-sm border border-teal-900/15 rounded-lg tabular-nums focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unidad de precio *
              </label>
              <select
                value={priceUnit}
                onChange={(e) => setPriceUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="unidad">unidad</option>
                <option value="mes">mes</option>
                <option value="hora">hora</option>
                <option value="sesión">sesión</option>
                <option value="servicio">servicio</option>
                <option value="evento">evento</option>
                <option value="canción">canción</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Marca o nivel recomendado
            </label>
            <input
              type="text"
              value={levelOrBrand}
              onChange={(e) => setLevelOrBrand(e.target.value)}
              placeholder="Ej: Yamaha · Principiante o Todos los niveles"
              className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalles de especificaciones, horarios o alcance del servicio..."
              className="w-full px-3 py-2 text-sm border border-teal-900/15 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
              className="w-4 h-4 accent-teal-600 rounded"
            />
            <span>Disponible actualmente en el catálogo</span>
          </label>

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
              {submitting ? 'Guardando...' : editingItem ? 'Guardar cambios' : 'Agregar al catálogo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
