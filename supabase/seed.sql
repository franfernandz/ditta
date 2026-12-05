-- Ditta — Seed de demostración para Supabase
-- Ejecutar después de schema.sql.
-- Las contraseñas corresponden a la demo: ditta-admin / ditta-store.

insert into public.stores
  (id, slug, name, profile, address, category, neighborhood, province, latitude, longitude, contact, whatsapp, email, theme_id, transfer_alias, transfer_discount_percent, status, plan, owner_email, delivery_notes)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'demo',
    'Ditta Demo',
    'Tienda de demostración con productos y servicios para probar el flujo completo de Ditta.',
    'Av. Corrientes 1234, CABA',
    'Arte y diseño',
    'Palermo',
    'CABA',
    -34.6037,
    -58.3816,
    '+54 9 11 2345-6789',
    '5491123456789',
    'demo@ditta.app',
    'original',
    'ditta.demo',
    10,
    'active',
    'pro',
    'demo@ditta.app',
    'Retiro por el local o envío a coordinar por WhatsApp.'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'estudio-luna',
    'Estudio Luna',
    'Objetos de cerámica y asesorías de marca para proyectos pequeños.',
    'Pasaje del Sol 88, Rosario',
    'Cerámica y branding',
    'Centro',
    'Santa Fe',
    -32.9468,
    -60.6393,
    '+54 9 341 555-0199',
    '5493415550199',
    'hola@estudioluna.ar',
    'wine',
    'luna.taller',
    5,
    'active',
    'trial',
    'hola@estudioluna.ar',
    'Envíos a todo el país por correo. Retiro sin cargo en el taller.'
  )
on conflict (slug) do nothing;

-- Completa los datos de ubicación en bases creadas antes del directorio público.
update public.stores set
  category = 'Arte y diseño',
  neighborhood = 'Palermo',
  province = 'CABA',
  latitude = -34.6037,
  longitude = -58.3816,
  plan = 'pro'
where slug = 'demo';

update public.stores set
  category = 'Cerámica y branding',
  neighborhood = 'Centro',
  province = 'Santa Fe',
  latitude = -32.9468,
  longitude = -60.6393,
  plan = 'trial'
where slug = 'estudio-luna';

insert into public.products
  (id, store_id, name, description, price_cents, stock, type, calendar_enabled, duration_minutes, capacity_per_slot, status)
values
  ('33333333-3333-4333-8333-333333333331', '11111111-1111-4111-8111-111111111111', 'Taza artesanal', 'Taza de cerámica esmaltada, hecha a mano. Capacidad 350 ml.', 850000, 12, 'product', false, 60, 1, 'active'),
  ('33333333-3333-4333-8333-333333333332', '11111111-1111-4111-8111-111111111111', 'Cuaderno A5', 'Cuaderno cosido, 120 hojas, tapa dura y papel de 90 g.', 620000, 30, 'product', false, 60, 1, 'active'),
  ('33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'Consultoría 1:1', 'Sesión de 60 minutos para revisar tu proyecto y definir próximos pasos.', 1500000, 20, 'service', true, 60, 1, 'active'),
  ('33333333-3333-4333-8333-333333333334', '11111111-1111-4111-8111-111111111111', 'Clase de cerámica', 'Clase grupal de 90 minutos. Incluye materiales y horneado.', 1200000, 12, 'service', true, 90, 4, 'active'),
  ('33333333-3333-4333-8333-333333333335', '22222222-2222-4222-8222-222222222222', 'Vela de soja', 'Vela de soja con aroma a higo y cedro. 180 g.', 450000, 18, 'product', false, 60, 1, 'active'),
  ('33333333-3333-4333-8333-333333333336', '22222222-2222-4222-8222-222222222222', 'Asesoría de marca', 'Encuentro de 60 minutos para ordenar identidad, tono y estética.', 1800000, 10, 'service', true, 60, 1, 'active')
on conflict (id) do nothing;

insert into public.coupons
  (id, store_id, code, discount_type, discount_value, scope, product_ids, max_uses, used_count, active)
values
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    '11111111-1111-4111-8111-111111111111',
    'BIENVENIDA10',
    'percent',
    10,
    'store',
    '{}',
    100,
    0,
    true
  )
on conflict (id) do nothing;

-- Usuarios demo. Contraseñas: ditta-admin (plataforma) y ditta-store (tiendas).
-- El hash es el del esquema anterior: sha256("ditta::v1::" + password).
-- src/lib/auth.ts lo verifica y lo migra a scrypt en el primer inicio de sesión.
insert into public.users (id, email, name, password_hash, role, store_id)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'admin@ditta.app',
    'Equipo Ditta',
    encode(digest('ditta::v1::ditta-admin', 'sha256'), 'hex'),
    'platform',
    null
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'demo@ditta.app',
    'Equipo Demo',
    encode(digest('ditta::v1::ditta-store', 'sha256'), 'hex'),
    'store',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'hola@estudioluna.ar',
    'Luna',
    encode(digest('ditta::v1::ditta-store', 'sha256'), 'hex'),
    'store',
    '22222222-2222-4222-8222-222222222222'
  )
on conflict (email) do nothing;
