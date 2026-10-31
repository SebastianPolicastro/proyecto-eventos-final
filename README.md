# Plataforma de Eventos e Inscripciones

API REST para gestionar eventos e inscripciones. Este proyecto corresponde a Backend II: la base arquitectónica (Pre-entrega 1), el registro seguro de usuarios (Pre-entrega 2), la autenticación con JWT y cookies (Pre-entrega 3), la centralización de la autenticación con Passport.js (Pre-entrega 4) y la autorización por roles (Pre-entrega 5), organizado por capas y listo para escalar.

**Temática elegida:** plataforma de eventos e inscripciones (con control de cupos y notificaciones en próximas entregas).

## Tecnologías

- Node.js (módulos ESM)
- Express
- MongoDB con Mongoose
- Passport.js (`passport`, `passport-local`, `passport-jwt`)
- bcrypt (hash de contraseñas)
- jsonwebtoken (JWT)
- cookie-parser
- dotenv

## Instalación

```bash
git clone <https://github.com/SebastianPolicastro/proyecto-eventos-5>
cd <proyecto-eventos-5>
npm install
```

## Configuración de variables de entorno

Copiá el archivo de ejemplo y completá los valores:

```bash
cp .env.example .env
```

En Windows: `copy .env.example .env`.

| Variable         | Descripción                                             |
|------------------|---------------------------------------------------------|
| `PORT`           | Puerto donde corre el servidor (default 8080)           |
| `NODE_ENV`       | Entorno de ejecución (`development`, `production`)      |
| `MONGO_URL`      | URL de conexión a MongoDB (local o Atlas)               |
| `JWT_SECRET`     | Secreto con el que se firman los JWT                    |
| `JWT_EXPIRES_IN` | Duración del token (por ejemplo `1h`, `30m`, `7d`)      |

El archivo `.env` no se sube al repositorio.

## Cómo ejecutar

Hace falta tener MongoDB disponible (local o MongoDB Atlas) y las variables configuradas en el `.env`.

```bash
npm start      # producción
npm run dev    # desarrollo, con recarga automática
```

## Estructura de carpetas

```
proyecto-eventos/
├── src/
│   ├── app.js                       # configura Express, Passport y el manejo de errores
│   ├── server.js                    # conecta a MongoDB y levanta el servidor
│   ├── config/
│   │   ├── env.js                   # variables de entorno
│   │   ├── db.js                    # conexión a MongoDB
│   │   ├── roles.js                 # definición de los roles
│   │   └── passport.config.js       # estrategias de Passport (register, login, current)
│   ├── routes/
│   │   ├── health.router.js
│   │   ├── events.router.js         # aplica auth y authorize en las rutas protegidas
│   │   ├── sessions.router.js
│   │   └── users.router.js          # ruta administrativa
│   ├── controllers/
│   │   ├── health.controller.js
│   │   ├── events.controller.js
│   │   ├── sessions.controller.js
│   │   └── users.controller.js
│   ├── services/
│   │   ├── events.service.js        # validaciones y propiedad de los eventos
│   │   ├── sessions.service.js
│   │   └── users.service.js
│   ├── repositories/
│   │   ├── events.repository.js
│   │   └── users.repository.js
│   ├── dao/
│   │   ├── events.dao.js
│   │   └── users.dao.js
│   ├── models/
│   │   ├── User.js
│   │   └── Event.js
│   ├── middlewares/
│   │   ├── passport.middleware.js   # ejecuta una estrategia de Passport como middleware
│   │   ├── auth.middleware.js       # autenticación: valida el JWT de la cookie (401)
│   │   ├── authorize.middleware.js  # autorización: valida el rol (403)
│   │   └── error.middleware.js      # respuestas de error en JSON
│   └── utils/
│       ├── hash.js                  # bcrypt (hash y comparación)
│       ├── jwt.js                   # firma del JWT
│       ├── mappers.js               # arma las respuestas públicas (sin contraseña)
│       ├── asyncHandler.js          # deriva los errores async al manejador de errores
│       └── AppError.js              # error con código HTTP
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Flujo de una request: `routes → middlewares (auth, authorize) → controllers → services → repositories → dao → models`.

## Autenticación con Passport

Passport se inicializa en `app.js` y todas las estrategias están centralizadas en `src/config/passport.config.js`. Ninguna usa sesiones: la autenticación es por JWT en una cookie.

| Estrategia | Tipo           | Qué hace |
|------------|----------------|----------|
| `register` | passport-local | Valida los campos, normaliza el email, rechaza duplicados, hashea la contraseña con bcrypt y crea el usuario con rol `user`. La lógica está en `sessions.service.js` y la estrategia la ejecuta |
| `login`    | passport-local | Valida las credenciales contra la base. Si algo no coincide, responde siempre "Credenciales inválidas" |
| `current`  | passport-jwt   | Lee el JWT de la cookie `currentUser`, lo valida y deja `{ id, email, role }` en `req.user` |

El JWT lo genera el controller de login con `utils/jwt.js`: contiene solo `id`, `email` y `role`, se firma con `JWT_SECRET` y vence según `JWT_EXPIRES_IN`. Se guarda en la cookie `currentUser` con `httpOnly`, `sameSite: lax`, duración de 1 hora y `secure` solo en producción.

Las estrategias se registran desde un único objeto en `passport.config.js`, así que se pueden sumar providers externos (Google, GitHub, etc.) sin tocar `app.js`.

## Roles y autorización

### Roles

| Rol         | Descripción |
|-------------|-------------|
| `user`      | Rol por defecto. Puede consultar los eventos publicados |
| `organizer` | Puede crear eventos y modificar o cancelar los propios |
| `admin`     | Puede modificar cualquier evento y ver todos los usuarios |

El registro público siempre crea usuarios con rol `user`: el campo `role` del body se ignora. Los roles `organizer` y `admin` se asignan modificando el campo `role` del usuario directamente en la base de datos. Como el rol viaja dentro del JWT, el usuario tiene que volver a hacer login para que el cambio tenga efecto.

### Matriz de permisos

| Acción                               | user | organizer | admin |
|--------------------------------------|:----:|:---------:|:-----:|
| Consultar eventos publicados         |  ✅  |    ✅     |  ✅   |
| Crear eventos                        |  ❌  |    ✅     |  ✅   |
| Modificar o cancelar eventos propios |  ❌  |    ✅     |  ✅   |
| Modificar cualquier evento           |  ❌  |    ❌     |  ✅   |
| Ver todos los usuarios               |  ❌  |    ❌     |  ✅   |

### Middlewares

- `auth` (`auth.middleware.js`): lee el JWT de la cookie `currentUser`, lo valida con la estrategia `current` de Passport y guarda el payload en `req.user`. Si no hay sesión válida responde **401**.
- `authorize(...roles)` (`authorize.middleware.js`): recibe los roles permitidos y los compara con `req.user.role`. Si no coincide responde **403**.

Los dos son reutilizables y se aplican en las rutas, por ejemplo: `router.post('/', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), createEvent)`.

### Diferencia entre 401 y 403

| Código | Significado | Cuándo ocurre |
|--------|-------------|---------------|
| 401    | No autenticado: no hay sesión válida | Sin cookie, o con un token inválido o expirado |
| 403    | Autenticado, pero sin permisos | Hay sesión, pero el rol no alcanza o el evento es de otro organizer |

### Propiedad de los eventos

Un `organizer` solo puede modificar o cancelar los eventos que creó (el campo `organizer` del evento es el id de quien lo creó, y se toma del JWT, nunca del body). Si intenta tocar un evento ajeno recibe **403**. Un `admin` puede modificar cualquier evento.

## Rutas disponibles

| Método | Ruta                          | Descripción                                          | Acceso |
|--------|-------------------------------|------------------------------------------------------|--------|
| GET    | `/api/health`                 | Verifica que el servidor esté activo                 | Público |
| GET    | `/api/events`                 | Lista los eventos publicados                         | Público |
| POST   | `/api/events`                 | Crea un evento                                       | organizer, admin |
| PUT    | `/api/events/:id`             | Modifica un evento                                   | organizer (propios), admin |
| PATCH  | `/api/events/:id/cancel`      | Cancela un evento                                    | organizer (propios), admin |
| GET    | `/api/users`                  | Lista todos los usuarios                             | admin |
| POST   | `/api/sessions/register`      | Registro de usuarios                                 | Público |
| POST   | `/api/sessions/login`         | Login, guarda el JWT en la cookie `currentUser`      | Público |
| GET    | `/api/sessions/current`       | Devuelve el usuario autenticado                      | Autenticados |
| POST   | `/api/sessions/logout`        | Cierra la sesión eliminando la cookie                | Público |

## Detalle de las rutas

### GET /api/health

Respuesta `200`:

```json
{ "status": "ok", "message": "Servidor activo" }
```

### GET /api/events

Devuelve solo los eventos con estado `published`. Respuesta `200`:

```json
{
  "status": "success",
  "payload": [
    {
      "id": "6690...",
      "title": "Congreso Tech 2026",
      "date": "2026-12-01T00:00:00.000Z",
      "capacity": 50,
      "status": "published",
      "organizer": "665f2a..."
    }
  ]
}
```

### POST /api/events

Requiere cookie y rol `organizer` o `admin`.

Campos del body: `title` (obligatorio), `date` (obligatorio), `description`, `location` y `capacity` (entero mayor o igual a 0). El campo `organizer` y el estado se asignan solos.

Request:

```json
{ "title": "Congreso Tech 2026", "date": "2026-12-01", "capacity": 50 }
```

Respuesta `201`:

```json
{ "status": "success", "payload": { "id": "6690...", "title": "Congreso Tech 2026", "organizer": "665f2a..." } }
```

Respuesta `400` (faltan campos o hay datos inválidos):

```json
{ "status": "error", "message": "Faltan campos obligatorios" }
```

Respuesta `401` (sin sesión):

```json
{ "status": "error", "message": "No autenticado" }
```

Respuesta `403` (rol `user`):

```json
{ "status": "error", "message": "No tenés permisos para realizar esta acción" }
```

### PUT /api/events/:id

Requiere cookie y rol `organizer` o `admin`. Modifica los campos `title`, `description`, `date`, `location` y `capacity` que lleguen en el body.

Request:

```json
{ "title": "Congreso Tech 2026 - Edición especial" }
```

Respuesta `200` con el evento actualizado. Otras respuestas:

- `400`: id inválido, sin campos para actualizar o datos inválidos.
- `401`: sin sesión.
- `403`: rol sin permisos, o un organizer intentando modificar un evento ajeno (`"No tenés permisos para modificar este evento"`).
- `404`: el evento no existe.

### PATCH /api/events/:id/cancel

Mismos permisos y errores que `PUT`. Cambia el estado del evento a `cancelled` (deja de aparecer en `GET /api/events`). Respuesta `200` con el evento actualizado.

### GET /api/users

Requiere cookie y rol `admin`. Respuesta `200` (sin contraseñas):

```json
{
  "status": "success",
  "payload": [
    { "id": "665f2a...", "first_name": "Ana", "last_name": "Pérez", "email": "ana@mail.com", "role": "user" }
  ]
}
```

Respuesta `401` sin sesión y `403` para `user` y `organizer`.

### POST /api/sessions/register

Campos del body:

| Campo        | Obligatorio | Detalle |
|--------------|-------------|---------|
| `first_name` | Sí          | Texto no vacío |
| `last_name`  | Sí          | Texto no vacío |
| `email`      | Sí          | Formato válido. Se normaliza (sin espacios y en minúsculas) antes de guardar |
| `password`   | Sí          | Mínimo 8 caracteres. Se guarda hasheada con bcrypt |

Request:

```json
{ "first_name": "Ana", "last_name": "Pérez", "email": "Ana@Mail.com ", "password": "Secreta123" }
```

Respuesta `201` (sin contraseña):

```json
{
  "status": "success",
  "payload": { "id": "665f2a...", "first_name": "Ana", "last_name": "Pérez", "email": "ana@mail.com", "role": "user" }
}
```

Respuesta `400` (campos faltantes, email inválido o contraseña corta):

```json
{ "status": "error", "message": "Faltan campos obligatorios" }
```

Respuesta `409` (email ya registrado):

```json
{ "status": "error", "message": "El email ya está registrado" }
```

### POST /api/sessions/login

Campos del body: `email` y `password`, ambos obligatorios.

Request:

```json
{ "email": "ana@mail.com", "password": "Secreta123" }
```

Respuesta `200`. Además setea la cookie `currentUser` con el JWT:

```json
{ "status": "success", "message": "Login correcto" }
```

Respuesta `401` (el mensaje es el mismo si el email no existe o si la contraseña es incorrecta):

```json
{ "status": "error", "message": "Credenciales inválidas" }
```

Respuesta `400` (falta email o password):

```json
{ "status": "error", "message": "Faltan campos obligatorios" }
```

### GET /api/sessions/current

Requiere la cookie `currentUser`.

Respuesta `200`:

```json
{ "status": "success", "payload": { "id": "665f2a...", "email": "ana@mail.com", "role": "user" } }
```

Respuesta `401` (sin cookie, o token inválido o expirado):

```json
{ "status": "error", "message": "No autenticado" }
```

### POST /api/sessions/logout

Elimina la cookie `currentUser`.

Respuesta `200`:

```json
{ "status": "success", "message": "Sesión cerrada" }
```

## Cómo probar

1. Tener MongoDB disponible y las variables configuradas en el `.env`.
2. Levantar el servidor con `npm start` (debe mostrar `Conectado a MongoDB`).
3. Registrar tres usuarios y cambiar el `role` de dos de ellos a `organizer` y `admin` en la base. Volver a hacer login con cada uno.
4. Usar Postman o Thunder Client, que guardan la cookie automáticamente entre requests.
5. Casos a verificar:
   - `POST /api/events` con `user` (403), con `organizer` (201) y sin cookie (401).
   - `GET /api/users` con `organizer` (403) y con `admin` (200).
   - Un organizer intentando modificar un evento de otro organizer (403) y un admin modificándolo (200).
   - `GET /api/sessions/current` sin cookie (401).