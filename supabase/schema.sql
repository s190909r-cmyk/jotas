-- Sonora Asunción: Esquema SQL para Supabase (PostgreSQL)
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Tabla de locales (tiendas de instrumentos, estudios de grabación y escuelas de música)
CREATE TABLE IF NOT EXISTS public.venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  venue_type TEXT NOT NULL CHECK (venue_type IN ('tienda', 'estudio', 'escuela')),
  address TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Asunción, Paraguay',
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  schedule TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de catálogo (instrumentos, clases, servicios y precios en Guaraníes)
CREATE TABLE IF NOT EXISTS public.catalog_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('instrumento', 'clase', 'servicio')),
  category TEXT NOT NULL,
  price_pyg INTEGER NOT NULL CHECK (price_pyg >= 0),
  price_unit TEXT NOT NULL DEFAULT 'unidad',
  level_or_brand TEXT NOT NULL DEFAULT '',
  available BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_venues_type ON public.venues (venue_type);
CREATE INDEX IF NOT EXISTS idx_catalog_venue_id ON public.catalog_items (venue_id);
CREATE INDEX IF NOT EXISTS idx_catalog_item_type ON public.catalog_items (item_type);
CREATE INDEX IF NOT EXISTS idx_catalog_category ON public.catalog_items (category);

-- Políticas de Row Level Security (lectura pública y operaciones desde el servidor)
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica de locales" ON public.venues;
CREATE POLICY "Lectura publica de locales"
  ON public.venues FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Escritura controlada de locales" ON public.venues;
CREATE POLICY "Escritura controlada de locales"
  ON public.venues FOR ALL
  USING (TRUE)
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Lectura publica de catalogo" ON public.catalog_items;
CREATE POLICY "Lectura publica de catalogo"
  ON public.catalog_items FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Escritura controlada de catalogo" ON public.catalog_items;
CREATE POLICY "Escritura controlada de catalogo"
  ON public.catalog_items FOR ALL
  USING (TRUE)
  WITH CHECK (TRUE);

-- Datos iniciales de ejemplo en Asunción, Paraguay
INSERT INTO public.venues (id, name, venue_type, address, neighborhood, city, phone, email, schedule, latitude, longitude, description, image_url)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Casa Guaraní Instrumentos',
    'tienda',
    'Palma 642 c/ 15 de Agosto',
    'Centro',
    'Asunción, Paraguay',
    '+595 21 445 820',
    'ventas@casaguarani.com.py',
    'Lun–Vie 08:30–18:30 · Sáb 09:00–13:00',
    -25.282197,
    -57.635100,
    'Tienda tradicional del microcentro de Asunción especializada en guitarras clásicas, acústicas, eléctricas, arpas paraguayas y pianos digitales.',
    '/src/assets/images/venue_guitar_shop_1795694482322.jpg'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Villa Morra Sound & Luthería',
    'tienda',
    'Av. Mariscal López 3794 c/ Charles de Gaulle',
    'Villa Morra',
    'Asunción, Paraguay',
    '+595 21 608 415',
    'contacto@villamorrasound.com.py',
    'Lun–Sáb 09:30–19:30',
    -25.294720,
    -57.581240,
    'Showroom de guitarras eléctricas, bajos, interfaces de audio y taller profesional de calibración y luthería.',
    '/src/assets/images/venue_guitar_shop_1795694482322.jpg'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Conservatorio Armonía Asunción',
    'escuela',
    'Padre Cardozo 480 c/ España',
    'Las Mercedes',
    'Asunción, Paraguay',
    '+595 21 224 910',
    'admisiones@conservatorioarmonia.edu.py',
    'Lun–Vie 08:00–20:30 · Sáb 08:30–16:00',
    -25.286940,
    -57.611850,
    'Escuela de música con formación integral en piano clásico y moderno, guitarra, violín, canto y lenguaje musical para todas las edades.',
    '/src/assets/images/venue_music_academy_1795694482989.jpg'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Estudio Ñandutí Rec',
    'estudio',
    'Senador Long 745 c/ Lillo',
    'Carmelitas',
    'Asunción, Paraguay',
    '+595 981 554 320',
    'reservas@nandutirec.com.py',
    'Lun–Dom 09:00–22:00 (con reserva)',
    -25.289650,
    -57.571420,
    'Estudio de grabación multipista, mezcla, masterización y producción musical con sala acústica tratada.',
    '/src/assets/images/venue_recording_studio_1795694482120.jpg'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Academia Melodía del Sur',
    'escuela',
    'Av. Carlos Antonio López 1420',
    'Sajonia',
    'Asunción, Paraguay',
    '+595 21 421 765',
    'info@melodiadelsur.com.py',
    'Lun–Vie 13:00–20:30 · Sáb 09:00–15:00',
    -25.292380,
    -57.651200,
    'Academia enfocada en iniciación musical, clases de piano y teclado, arpa paraguaya, guitarra popular y batería.',
    '/src/assets/images/venue_music_academy_1795694482989.jpg'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Barrio Jara Backline & Ensayo',
    'estudio',
    'Av. Brasilia 1125 c/ Siria',
    'Barrio Jara',
    'Asunción, Paraguay',
    '+595 971 330 890',
    'salas@barriojaramusic.com.py',
    'Lun–Dom 10:00–23:00',
    -25.276840,
    -57.602950,
    'Salas de ensayo equipadas, alquiler de backline y sonido en vivo, además de venta de baterías y amplificadores.',
    '/src/assets/images/venue_recording_studio_1795694482120.jpg'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.catalog_items (venue_id, title, item_type, category, price_pyg, price_unit, level_or_brand, available, description)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Guitarra Clásica Yamaha C40', 'instrumento', 'Guitarras', 1450000, 'unidad', 'Yamaha · Principiante', TRUE, 'Cuerdas de nylon, acción cómoda y tapa de abeto ideal para estudiantes que inician música.'),
  ('11111111-1111-4111-8111-111111111101', 'Guitarra Acústica Fender CD-60S', 'instrumento', 'Guitarras', 2650000, 'unidad', 'Fender · Intermedio', TRUE, 'Cuerpo dreadnought de tapa maciza de abeto, sonido cálido y equilibrado.'),
  ('11111111-1111-4111-8111-111111111101', 'Arpa Paraguaya Artesanal de 36 Cuerdas', 'instrumento', 'Cuerdas Tradicionales', 4800000, 'unidad', 'Taller Luque · Profesional', TRUE, 'Construida en cedro paraguayo con clavijero reforzado y funda acolchada.'),
  ('11111111-1111-4111-8111-111111111101', 'Piano Digital Casio Privia PX-S1100', 'instrumento', 'Pianos y Teclados', 5950000, 'unidad', 'Casio · 88 teclas contrapesadas', TRUE, 'Teclado compacto de acción martillo ideal para departamento y estudio.'),
  ('11111111-1111-4111-8111-111111111102', 'Guitarra Eléctrica Squier Classic Vibe Stratocaster', 'instrumento', 'Guitarras', 4100000, 'unidad', 'Squier by Fender · Intermedio/Pro', TRUE, 'Tres pastillas Alnico single-coil, mástil en C y acabado brillante.'),
  ('11111111-1111-4111-8111-111111111102', 'Bajo Eléctrico Ibanez GSR200', 'instrumento', 'Bajos', 2490000, 'unidad', 'Ibanez · Principiante/Intermedio', TRUE, 'Cuerpo liviano con ecualizador activo PHAT II y gran versatilidad.'),
  ('11111111-1111-4111-8111-111111111102', 'Calibración Completa y Rectificado de Trastes', 'servicio', 'Luthería', 280000, 'servicio', 'Taller técnico especializado', TRUE, 'Ajuste de alma, octavación, altura de cuerdas, hidratación de diapasón y limpieza electrónica.'),
  ('11111111-1111-4111-8111-111111111103', 'Clases Individuales de Piano', 'clase', 'Pianos y Teclados', 420000, 'mes', 'Todos los niveles · 4 clases/mes', TRUE, 'Piano clásico, contemporáneo y lectura de partituras en pianos acústicos y verticales.'),
  ('11111111-1111-4111-8111-111111111103', 'Clases de Guitarra Clásica y Acústica', 'clase', 'Guitarras', 360000, 'mes', 'Principiante a avanzado', TRUE, 'Técnica de mano derecha, acordes, repertorio paraguayo y contemporáneo.'),
  ('11111111-1111-4111-8111-111111111103', 'Clases de Violín y Teoría Musical', 'clase', 'Cuerdas', 450000, 'mes', 'Niños y adultos', TRUE, 'Incluye práctica de entonación, arco y solfeo semanal.'),
  ('11111111-1111-4111-8111-111111111104', 'Grabación Multipista con Ingeniero', 'servicio', 'Grabación', 220000, 'hora', 'Estudio A · Pro Tools / Neve', TRUE, 'Cabina tratada acústicamente, microfonía de condensador y cinta para bandas y solistas.'),
  ('11111111-1111-4111-8111-111111111104', 'Mezcla y Masterización de Sencillo', 'servicio', 'Producción', 850000, 'canción', 'Entrega streaming HD', TRUE, 'Procesamiento híbrido analógico-digital optimizado para Spotify y YouTube.'),
  ('11111111-1111-4111-8111-111111111105', 'Clases de Piano y Teclado Popular', 'clase', 'Pianos y Teclados', 350000, 'mes', 'Principiante e intermedio', TRUE, 'Aprendizaje práctico de armonía moderna, acompañamiento y lectura inicial.'),
  ('11111111-1111-4111-8111-111111111105', 'Clases de Arpa Paraguaya', 'clase', 'Cuerdas Tradicionales', 380000, 'mes', 'Todos los niveles', TRUE, 'Repertorio folclórico paraguayo, polca y guarania con profesores concertistas.'),
  ('11111111-1111-4111-8111-111111111105', 'Taller de Iniciación Musical Infantil', 'clase', 'Iniciación', 290000, 'mes', '6 a 11 años', TRUE, 'Exploración rítmica, canto grupal y primer contacto con teclado y guitarra.'),
  ('11111111-1111-4111-8111-111111111106', 'Alquiler de Sala de Ensayo Equipada', 'servicio', 'Salas de Ensayo', 110000, 'hora', 'Incluye batería y amplis', TRUE, 'Sala climatizada con batería Pearl, ampli Fender, ampli Ampeg y consola con 2 micrófonos.'),
  ('11111111-1111-4111-8111-111111111106', 'Alquiler de Backline para Eventos', 'servicio', 'Sonido y Backline', 950000, 'evento', 'Asunción y Gran Asunción', TRUE, 'Traslado y montaje de amplificadores de guitarra/bajo, batería completa y monitores de piso.'),
  ('11111111-1111-4111-8111-111111111106', 'Batería Acústica Pearl Roadshow 5 Cuerpos', 'instrumento', 'Percusión', 5400000, 'unidad', 'Pearl · Completa con platillos', TRUE, 'Set completo de 5 piezas con herrajes, pedal y banqueta incluidos.')
ON CONFLICT DO NOTHING;
