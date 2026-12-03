# Instrumenta

Aplicación responsive en español para administrar un inventario de instrumentos. Permite crear, consultar, buscar, editar y eliminar registros con nombre de responsable, nombre del instrumento, número de parte, número de serie y foto.

## Requisitos

- Node.js compatible con Next.js 16 y npm.
- Una base PostgreSQL de Neon, conectada desde Vercel Marketplace o creada en Neon.
- Un almacén Vercel Blob para las fotografías.

## Desarrollo local

Desde la carpeta `instrument-crud`:

1. Instalá dependencias con `npm install`.
2. Copiá `.env.example` a `.env.local`.
3. Completá `DATABASE_URL` con la cadena de conexión PostgreSQL (preferentemente la URL pooled que entrega Neon).
4. Completá `BLOB_READ_WRITE_TOKEN` con el token de lectura/escritura del Blob Store.
5. Iniciá la aplicación con `npm run dev` y abrí `http://localhost:3000`.

La tabla `instruments` se crea automáticamente al realizar la primera consulta. El SQL equivalente está en `schema.sql`.

## Vercel y servicios

1. Importá el repositorio en Vercel y establecé `instrument-crud` como **Root Directory**.
2. En **Storage / Marketplace**, conectá una base Neon PostgreSQL al proyecto. Verificá que la variable `DATABASE_URL` quede agregada al entorno de despliegue.
3. Creá/conectá un Vercel Blob Store y copiá su `BLOB_READ_WRITE_TOKEN` a las variables del proyecto.
4. Agregá las variables para Production, Preview y Development según corresponda; volvé a desplegar después de modificarlas.
5. Vercel detecta Next.js y usa los scripts `build` y `start` configurados.

Las fotos se guardan como blobs públicos para poder mostrarlas en el inventario. La carga desde el servidor está limitada a 4 MB por imagen y acepta JPG, PNG, WebP y AVIF.

## API

- `GET /api/instruments`: lista los instrumentos.
- `POST /api/instruments`: crea un instrumento.
- `PUT /api/instruments/:id`: actualiza un instrumento.
- `DELETE /api/instruments/:id`: elimina el registro y trata de borrar también su foto.
- `POST /api/upload`: sube una fotografía a Vercel Blob.

Las rutas validan campos, tipos de foto y el origen de las operaciones de escritura. El número de serie debe ser único.

## Importante: acceso

Esta primera versión no incluye inicio de sesión: los registros son consultables y las rutas CRUD pueden ser usadas por visitantes de la aplicación. No cargues información sensible ni publiques el sitio para uso real hasta incorporar autenticación y autorización de administrador.
