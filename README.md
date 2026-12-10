# My Garage

App web para gestionar un taller de carros: órdenes, clientes y vehículos, inventario, citas, cobros y caja, reportes,
PDF por WhatsApp y fotos. Next.js + Prisma + **Postgres (Supabase)** + Auth.js. Instalable como app en el teléfono (PWA).

## Servicios gratuitos que usa
- **Netlify**: aloja la app.
- **Supabase**: base de datos Postgres y almacenamiento de fotos (bucket privado `photos`).

## Desarrollo local
1. `npm install`
2. Copia `.env.example` a `.env` y completa los valores (Supabase y `AUTH_SECRET`).
3. `npx prisma migrate deploy` (crea las tablas)
4. `npm run dev` y abre http://localhost:3000/register

**El primer usuario registrado es administrador**; los siguientes quedan pendientes hasta que el admin los apruebe en /users.

## Contraseñas olvidadas
- **Un usuario:** el admin pulsa *Restablecer contraseña* en /users y le entrega la temporal.
- **El administrador:** en tu computadora, con el `.env` completo, ejecuta `npm run admin:reset`
  (si hay varios admins: `npm run admin:reset -- correo@ejemplo.com`).

## Despliegue
1. **Supabase**: crea un proyecto; copia las cadenas de conexión (pooler `6543` → `DATABASE_URL`, directa `5432` → `DIRECT_URL`),
   la URL del proyecto y la `service_role key`. En *Storage* crea un bucket **privado** llamado `photos`.
2. Con las variables en tu `.env`, crea las tablas una vez: `npx prisma migrate deploy`
   (se repite cuando haya migraciones nuevas).
3. **Netlify**: *Add new site > Import from Git*, elige este repositorio y agrega las variables de `.env.example`
   (`APP_URL` = la dirección que te dé Netlify). El archivo `netlify.toml` ya configura el build.

## Variables
Ver `.env.example`. Las secretas (`AUTH_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, contraseñas de la base) solo van en Netlify y
en tu `.env` local; nunca se suben a Git.

## Datos y copias
- Supabase conserva los datos en la nube. Además, en **Seguridad** el admin descarga una copia completa en JSON
  (sin contraseñas). Guárdala fuera de la nube cada semana.
- Fotos: se borran solas `PHOTO_RETENTION_DAYS` días (90 por defecto) después de entregar la orden; tope `PHOTOS_MAX_MB`
  (900 por defecto, el plan gratuito de Supabase da 1 GB).

## PDF y WhatsApp
En cada orden hay "Cotización" y "Comprobante" en PDF con botón de WhatsApp. Opcionales: `TALLER_NOMBRE`, `TALLER_TELEFONO`,
`TALLER_DIRECCION` (encabezado), `WHATSAPP_COUNTRY_CODE` (506 por defecto) y `APP_URL` (para los enlaces compartidos, que
caducan a los 30 días).
