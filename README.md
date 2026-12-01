# Plataforma de Eventos e Inscripciones

API REST para gestionar eventos e inscripciones, desarrollada como entrega final de Backend II. Integra todo lo trabajado en las pre-entregas: arquitectura por capas, registro y login con JWT en cookies y Passport, roles y autorización, eventos con reglas de negocio, tickets con control de cupos, notificaciones por email y DTOs.

**Temática elegida:** plataforma de eventos e inscripciones. Los organizadores publican eventos con cupo limitado, los usuarios se inscriben (con control de cupos y sin duplicados) y reciben un email de confirmación.

## Tecnologías

- Node.js (módulos ESM)
- Express
- MongoDB con Mongoose
- Passport.js (`passport`, `passport-local`, `passport-jwt`)
- bcrypt (hash de contraseñas)
- jsonwebtoken (JWT)
- Nodemailer (emails de confirmación)
- cookie-parser
- dotenv

## Instalación

```bash
git clone <https://github.com/SebastianPolicastro/proyecto-eventos-final>
cd <proyecto-eventos-final>
npm install
```

Requiere Node.js 18 o superior y una base MongoDB (local o MongoDB Atlas).

## Variables de entorno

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
| `JWT_SECRET`     | Secreto con el que se firman los JWT (obligatorio)      |
| `JWT_EXPIRES_IN` | Duración del token (por ejemplo `1h`, `30m`, `7d`)      |
| `MAIL_HOST`      | Servidor SMTP (por ejemplo `smtp.gmail.com`)            |
| `MAIL_PORT`      | Puerto SMTP (por ejemplo `587`)                         |
| `MAIL_USER`      | Usuario de la casilla que envía los emails              |
| `MAIL_PASS`      | Contraseña de la casilla (en Gmail, una contraseña de aplicación) |
| `MAIL_FROM`      | Remitente que ven los destinatarios                     |

El archivo `.env` no se sube al repositorio. Para generar un `JWT_SECRET` seguro:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Si las variables `MAIL_*` no están configuradas, las inscripciones se crean igual y el servidor avisa por consola que no se envió el email.

## Comandos

| Comando         | Descripción |
|-----------------|-------------|
| `npm start`     | Inicia el servidor |
| `npm run dev`   | Inicia el servidor con recarga automática |
| `npm run seed`  | Crea los usuarios de prueba (no corre en producción) |

## Roles y usuarios de prueba

### Roles

| Rol         | Descripción |
|-------------|-------------|
| `user`      | Rol por defecto. Puede consultar eventos e inscribirse |
| `organizer` | Puede crear eventos, modificar o cancelar los propios y ver las inscripciones de sus eventos |
| `admin`     | Puede modificar cualquier evento, ver todos los usuarios y las inscripciones de cualquier evento |

El registro público siempre crea usuarios con rol `user`: el campo `role` del body se ignora.

### Cómo crear usuarios de prueba

Con la base conectada y el `.env` completo, el comando `npm run seed` crea estos usuarios (si ya existen, no los duplica). Son solo para desarrollo:

| Email                    | Contraseña      | Rol         |
|--------------------------|-----------------|-------------|
| `admin@eventos.com`      | `Admin1234`     | `admin`     |
| `organizer@eventos.com`  | `Organizer1234` | `organizer` |
| `organizer2@eventos.com` | `Organizer1234` | `organizer` |
| `user@eventos.com`       | `User1234`      | `user`      |

También se puede registrar un usuario con `POST /api/sessions/register` (queda como `user`) y cambiarle el campo `role` directamente en la base. Como el rol viaja dentro del JWT, hay que volver a hacer login para que el cambio tenga efecto.

### Matriz de permisos

| Acción                                      | user | organizer | admin |
|---------------------------------------------|:----:|:---------:|:-----:|
| Consultar eventos publicados                |  ✅  |    ✅     |  ✅   |
| Inscribirse a un evento                     |  ✅  |    ✅     |  ✅   |
| Ver y cancelar los tickets propios          |  ✅  |    ✅     |  ✅   |
| Crear eventos                               |  ❌  |    ✅     |  ✅   |
| Modificar o cancelar eventos propios        |  ❌  |    ✅     |  ✅   |
| Ver las inscripciones de sus eventos        |  ❌  |    ✅     |  ✅   |
| Modificar cualquier evento                  |  ❌  |    ❌     |  ✅   |
| Ver las inscripciones de cualquier evento   |  ❌  |    ❌     |  ✅   |
| Cancelar el ticket de otro usuario          |  ❌  |    ❌     |  ✅   |
| Ver todos los usuarios                      |  ❌  |    ❌     |  ✅   |

## Arquitectura en capas

Cada request atraviesa las capas en este orden, y cada capa solo conoce a la siguiente:

```
Request → Route → Middlewares → Controller → Service → Repository → DAO → Modelo (MongoDB)
                                    ↓
                                   DTO → Response
```

| Capa        | Carpeta            | Responsabilidad | Qué NO hace |
|-------------|--------------------|-----------------|-------------|
| Routes      | `src/routes`       | Define las rutas y aplica los middlewares (`auth`, `authorize`, Passport) | No tiene lógica |
| Middlewares | `src/middlewares`  | Autenticación (401), autorización por rol (403), ejecución de estrategias de Passport y manejo central de errores | No accede a datos |
| Controllers | `src/controllers`  | Extraen datos del body, params y query, llaman al service y arman la respuesta aplicando el DTO | No valida reglas de negocio ni importa modelos |
| Services    | `src/services`     | Toda la lógica de negocio: validaciones, estados, cupos, duplicados, permisos sobre recursos propios y envío de emails | No importa DAOs ni modelos: usa repositories |
| Repositories| `src/repositories` | Métodos orientados al dominio (`findByEmail`, `findEvents`, `countReservedSeats`, `cancelTicket`). Traducen criterios del service a consultas de la base | No importa modelos: usa el DAO |
| DAOs        | `src/dao`          | Acceso directo a los datos: `findById`, `findOne`, `find`, `create`, `update`, `count`. Son los únicos archivos que importan los modelos de Mongoose | No tiene reglas de negocio |
| Models      | `src/models`       | Esquemas de Mongoose (`User`, `Event`, `Ticket`) | |
| DTOs        | `src/dto`          | Definen qué campos se exponen en cada respuesta | |

Hay un DAO y un repository por entidad principal (`UserDAO` / `UserRepository`, `EventDAO` / `EventRepository` y `TicketDAO` / `TicketRepository`). Cada repository recibe su DAO por constructor.

### DTOs

Ninguna respuesta expone `password`, ni siquiera hasheada, y los datos de documentos relacionados (`populate`) también se filtran.

| DTO                | Se usa en | Campos |
|--------------------|-----------|--------|
| `UserDTO`          | Registro y listado de usuarios | `id`, `first_name`, `last_name`, `email`, `role` |
| `CurrentUserDTO`   | `/current` y payload del JWT | `id`, `email`, `role` |
| `EventDTO`         | Todas las respuestas de eventos | `id`, `title`, `description`, `category`, `date`, `location`, `capacity`, `price`, `status`, `organizer` |
| `TicketDTO`        | Inscripción y cancelación | Datos del ticket, con `user` y `event` como ids |
| `MyTicketDTO`      | Mis tickets | Datos del ticket y del evento (`id`, `title`, `date`, `location`) |
| `AttendeeTicketDTO`| Inscripciones de un evento | Datos del ticket y del inscripto (`id`, `first_name`, `last_name`, `email`) |

### Manejo de errores

Un middleware central (`error.middleware.js`) responde siempre con el mismo formato: `{ "status": "error", "message": "..." }`.

| Código | Significado | Ejemplo |
|--------|-------------|---------|
| 400 | Datos inválidos | Campos faltantes, cantidad inválida, JSON mal formado |
| 401 | No autenticado | Sin cookie o token inválido o expirado |
| 403 | Sin permisos | Rol insuficiente o recurso de otro usuario |
| 404 | No encontrado | Evento, ticket o ruta inexistente |
| 409 | Conflicto | Email duplicado, inscripción duplicada, sin cupos, estado no permitido |
| 500 | Error interno | Errores inesperados |

## Estructura de carpetas

```
proyecto-eventos/
├── src/
│   ├── app.js                       # configura Express, Passport y el manejo de errores
│   ├── server.js                    # conecta a MongoDB y levanta el servidor
│   ├── config/                      # variables de entorno, base de datos, roles, estados y Passport
│   ├── routes/                      # rutas de health, eventos, tickets, sesiones y usuarios
│   ├── controllers/                 # coordinan request y response
│   ├── services/                    # lógica de negocio (incluye el envío de emails y el seed)
│   ├── repositories/                # UserRepository, EventRepository, TicketRepository
│   ├── dao/                         # UserDAO, EventDAO, TicketDAO
│   ├── dto/                         # DTOs de usuario, evento y ticket
│   ├── models/                      # User, Event, Ticket
│   ├── middlewares/                 # auth, authorize, Passport y errores
│   └── utils/                       # bcrypt, JWT, logger, AppError, helpers
├── scripts/
│   └── seed.js                      # crea los usuarios de prueba
├── postman/
│   └── plataforma-eventos.postman_collection.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Flujo de autenticación

1. `POST /api/sessions/register` crea el usuario: valida los campos, normaliza el email, rechaza duplicados, hashea la contraseña con bcrypt y le asigna el rol `user`. Todo pasa por la estrategia `register` de Passport.
2. `POST /api/sessions/login` valida las credenciales con la estrategia `login`. Si son correctas, el controller genera un JWT con `{ id, email, role }`, firmado con `JWT_SECRET`, y lo guarda en la cookie `currentUser` (`httpOnly`, `sameSite: lax`, 1 hora, `secure` solo en producción). Si no, responde siempre "Credenciales inválidas".
3. Las rutas protegidas usan el middleware `auth`: la estrategia `current` lee la cookie, valida el JWT y deja `{ id, email, role }` en `req.user`. Sin sesión válida responde 401.
4. El middleware `authorize(...roles)` compara `req.user.role` con los roles permitidos. Si no coincide responde 403.
5. `POST /api/sessions/logout` elimina la cookie.

Las estrategias están centralizadas en `src/config/passport.config.js`, así que se pueden sumar providers externos (Google, GitHub, etc.) sin tocar `app.js`.

## Eventos

### Modelo Event

| Campo         | Tipo       | Detalle |
|---------------|------------|---------|
| `title`       | String     | Obligatorio |
| `description` | String     | Obligatorio |
| `category`    | String     | Obligatorio |
| `date`        | Date       | Obligatorio. Tiene que ser futura |
| `location`    | String     | Obligatorio |
| `capacity`    | Number     | Obligatorio. Entero mayor a 0 |
| `price`       | Number     | Mayor o igual a 0 (por defecto 0) |
| `status`      | String     | `draft`, `published`, `cancelled` o `finished` (por defecto `published`) |
| `organizer`   | ObjectId   | Referencia al `User` que creó el evento. Se toma de la sesión, nunca del body |

### Reglas de negocio

- El organizer se asigna automáticamente desde `req.user`: no puede venir en el body.
- No se permite crear (ni mover) un evento a una fecha pasada.
- La capacidad tiene que ser un entero mayor a 0 y el precio mayor o igual a 0.
- Al crear, el estado solo puede ser `draft` o `published`.
- Un organizer solo puede modificar sus propios eventos (403 si son ajenos). Un admin puede modificar cualquiera.
- Los eventos cancelados no pueden modificarse (409).
- Los eventos no se eliminan: cancelar es pasar el estado a `cancelled`.
- Transiciones de estado permitidas: `draft → published | cancelled` y `published → cancelled | finished`. Un evento cancelado o finalizado no se puede publicar.
- Los eventos en `draft` no son públicos: solo los ven su organizer y los admin. Para el resto responden como si no existieran.

### Filtros, paginación y ordenamiento de GET /api/events

| Parámetro  | Descripción | Ejemplo |
|------------|-------------|---------|
| `status`   | Estado del evento (`draft`, `published`, `cancelled`, `finished`) | `?status=published` |
| `category` | Categoría exacta, sin distinguir mayúsculas | `?category=workshop` |
| `location` | Lugar, coincidencia parcial sin distinguir mayúsculas | `?location=cordoba` |
| `dateFrom` | Eventos desde esa fecha (inclusive) | `?dateFrom=2027-01-01` |
| `dateTo`   | Eventos hasta esa fecha (inclusive, hasta el final del día) | `?dateTo=2027-03-31` |
| `page`     | Página (por defecto 1) | `?page=2` |
| `limit`    | Eventos por página (por defecto 10, máximo 50) | `?limit=5` |
| `sort`     | Campo de orden: `date`, `price`, `title`, `capacity` o `createdAt`. Con `-` adelante es descendente (por defecto `date`) | `?sort=-date` |

Los filtros se pueden combinar: `GET /api/events?status=published&category=workshop&page=2&limit=5`.

## Tickets e inscripciones

### Modelo Ticket

| Campo             | Tipo     | Detalle |
|-------------------|----------|---------|
| `user`            | ObjectId | Referencia al `User` que se inscribió. Se toma de la sesión |
| `event`           | ObjectId | Referencia al `Event`. Sin objetos embebidos |
| `status`          | String   | `confirmed`, `pending` o `cancelled` |
| `quantity`        | Number   | Cantidad de entradas. Entero mayor a 0 (por defecto 1) |
| `reservationCode` | String   | Código único de la reserva (por ejemplo `TKT-1A2B3C4D`) |
| `cancelledAt`     | Date     | Fecha de cancelación (`null` si sigue activo) |
| `createdAt`       | Date     | Fecha de creación |

| Estado      | Significado | ¿Ocupa cupo? |
|-------------|-------------|:------------:|
| `confirmed` | Inscripción confirmada. Es el estado al que pasa toda inscripción exitosa | Sí |
| `pending`   | Reservado para flujos futuros (por ejemplo, pagos) | Sí |
| `cancelled` | Inscripción cancelada | No |

### Flujo de inscripción

`POST /api/events/:eid/tickets` valida en este orden (todo en `tickets.service.js`):

1. El evento existe (si no, 404).
2. `quantity` es un entero mayor a 0 (si no se envía, vale 1). Si es inválido, 400.
3. El evento está `published`, no está cancelado ni finalizado y su fecha no pasó (si no, 409).
4. El usuario no tiene ya un ticket activo para ese evento (si lo tiene, 409).
5. Hay cupos disponibles para la cantidad pedida (si no, 409 con el detalle).

Si todo está bien, se crea el ticket `confirmed` con su código de reserva y se envía un email de confirmación (Nodemailer) con el evento, la fecha, el lugar, la cantidad y el código. Si el envío falla, la inscripción no se revierte: el error queda registrado en el servidor.

Para cancelar, `PATCH /api/tickets/:tid/cancel` cambia el estado a `cancelled` y registra `cancelledAt`: el ticket nunca se elimina y el cupo queda libre automáticamente.

### Regla de cupos

- Cupos ocupados = suma de `quantity` de los tickets `confirmed` y `pending` del evento.
- Cupos disponibles = `capacity` del evento menos los cupos ocupados.
- Los tickets `cancelled` no cuentan como cupo ocupado.
- Un usuario puede tener una sola inscripción activa por evento. Si cancela, puede volver a inscribirse.

El cupo se calcula en el momento de inscribirse. Ante inscripciones simultáneas por el último lugar, una solución más robusta sería usar transacciones, queda como mejora futura.

## Endpoints

| Método | Ruta                          | Descripción                                          | Acceso |
|--------|-------------------------------|------------------------------------------------------|--------|
| GET    | `/api/health`                 | Verifica que el servidor esté activo                 | Público |
| POST   | `/api/sessions/register`      | Registro de usuarios                                 | Público |
| POST   | `/api/sessions/login`         | Login, guarda el JWT en la cookie `currentUser`      | Público |
| GET    | `/api/sessions/current`       | Devuelve el usuario autenticado                      | Autenticados |
| POST   | `/api/sessions/logout`        | Cierra la sesión eliminando la cookie                | Público |
| GET    | `/api/events`                 | Lista eventos con filtros, paginación y orden        | Público |
| GET    | `/api/events/:id`             | Devuelve un evento                                   | Público |
| POST   | `/api/events`                 | Crea un evento                                       | organizer, admin |
| PUT    | `/api/events/:id`             | Modifica un evento                                   | Dueño del evento o admin |
| PATCH  | `/api/events/:id/status`      | Cambia el estado de un evento                        | Dueño del evento o admin |
| POST   | `/api/events/:eid/tickets`    | Inscribe al usuario al evento                        | Autenticados |
| GET    | `/api/events/:eid/tickets`    | Lista las inscripciones de un evento                 | organizer (dueño del evento) o admin |
| GET    | `/api/tickets/my-tickets`     | Lista los tickets del usuario autenticado            | Autenticados |
| PATCH  | `/api/tickets/:tid/cancel`    | Cancela un ticket                                    | Dueño del ticket o admin |
| GET    | `/api/users`                  | Lista todos los usuarios                             | admin |

## Ejemplos de request y response

### GET /api/health

Respuesta `200`:

```json
{ "status": "ok", "message": "Servidor activo" }
```

### POST /api/sessions/register

Campos del body: `first_name`, `last_name`, `email` (formato válido, se normaliza a minúsculas y sin espacios) y `password` (mínimo 8 caracteres). Todos son obligatorios.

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

### GET /api/sessions/current

Requiere la cookie `currentUser`. Respuesta `200`:

```json
{ "status": "success", "payload": { "id": "665f2a...", "email": "ana@mail.com", "role": "user" } }
```

Respuesta `401` (sin cookie, o token inválido o expirado):

```json
{ "status": "error", "message": "No autenticado" }
```

### POST /api/sessions/logout

Elimina la cookie `currentUser`. Respuesta `200`:

```json
{ "status": "success", "message": "Sesión cerrada" }
```

### POST /api/events

Requiere cookie y rol `organizer` o `admin`.

Request:

```json
{
  "title": "Taller de Node",
  "description": "Introducción a Express",
  "category": "workshop",
  "date": "2027-03-15",
  "location": "Buenos Aires",
  "capacity": 30,
  "price": 1500
}
```

Respuesta `201`:

```json
{
  "status": "success",
  "payload": {
    "id": "6690...",
    "title": "Taller de Node",
    "description": "Introducción a Express",
    "category": "workshop",
    "date": "2027-03-15T00:00:00.000Z",
    "location": "Buenos Aires",
    "capacity": 30,
    "price": 1500,
    "status": "published",
    "organizer": "665f2a..."
  }
}
```

Otras respuestas: `400` (campos faltantes o datos inválidos, como fecha pasada o capacidad menor o igual a 0), `401` (sin sesión) y `403` (rol `user`).

### GET /api/events

Respuesta `200`:

```json
{
  "status": "success",
  "data": [ { "id": "6690...", "title": "Taller de Node", "category": "workshop", "status": "published" } ],
  "page": 2,
  "limit": 5,
  "total": 13,
  "totalPages": 3
}
```

Respuesta `400` si algún parámetro es inválido (página, límite, estado, fecha o campo de orden).

### GET /api/events/:id

Respuesta `200`:

```json
{ "status": "success", "payload": { "id": "6690...", "title": "Taller de Node", "status": "published" } }
```

Respuesta `404` si el evento no existe:

```json
{ "status": "error", "message": "Evento no encontrado" }
```

### PUT /api/events/:id

Requiere cookie y rol `organizer` o `admin`. Modifica los campos `title`, `description`, `category`, `date`, `location`, `capacity` y `price` que lleguen en el body.

Request:

```json
{ "title": "Taller de Node - Edición especial", "capacity": 40 }
```

Respuesta `200` con el evento actualizado. Otras respuestas: `400` (sin campos o datos inválidos), `401`, `403` (rol sin permisos o evento de otro organizer), `404` (no existe) y `409` (el evento está cancelado).

### PATCH /api/events/:id/status

Mismos permisos y errores que `PUT`.

Request:

```json
{ "status": "cancelled" }
```

Respuesta `200` con el evento actualizado. Devuelve `400` si el estado no es válido y `409` si la transición no está permitida (por ejemplo, publicar un evento finalizado).

### POST /api/events/:eid/tickets

Requiere cookie (cualquier rol). Campo del body: `quantity` (opcional, entero mayor a 0, por defecto 1).

Request:

```json
{ "quantity": 2 }
```

Respuesta `201` (además se envía el email de confirmación):

```json
{
  "status": "success",
  "payload": {
    "id": "7770...",
    "reservationCode": "TKT-1A2B3C4D",
    "status": "confirmed",
    "quantity": 2,
    "createdAt": "2026-11-02T20:00:00.000Z",
    "cancelledAt": null,
    "user": "665f2a...",
    "event": "6690..."
  }
}
```

Otras respuestas: `400` (`quantity` inválida), `401` (sin sesión), `404` (el evento no existe) y `409` (el evento no está publicado, está cancelado o finalizó; el usuario ya tiene una inscripción activa; o no hay cupos suficientes).

Ejemplo de `409` por falta de cupos:

```json
{ "status": "error", "message": "No hay cupos suficientes: pediste 4 y quedan 3 disponibles" }
```

### GET /api/tickets/my-tickets

Requiere cookie. Devuelve solo los tickets del usuario autenticado, con los datos del evento (`title`, `date`, `location`). Respuesta `200`:

```json
{
  "status": "success",
  "payload": [
    {
      "id": "7770...",
      "reservationCode": "TKT-1A2B3C4D",
      "status": "confirmed",
      "quantity": 2,
      "createdAt": "2026-11-02T20:00:00.000Z",
      "cancelledAt": null,
      "event": { "id": "6690...", "title": "Taller de Node", "date": "2027-03-15T00:00:00.000Z", "location": "Buenos Aires" }
    }
  ]
}
```

### GET /api/events/:eid/tickets

Requiere cookie y rol `organizer` (dueño del evento) o `admin`. Cada ticket incluye nombre y email del inscripto (nunca la contraseña ni el rol). Respuesta `200`:

```json
{
  "status": "success",
  "payload": [
    {
      "id": "7770...",
      "reservationCode": "TKT-1A2B3C4D",
      "status": "confirmed",
      "quantity": 2,
      "createdAt": "2026-11-02T20:00:00.000Z",
      "cancelledAt": null,
      "user": { "id": "665f2a...", "first_name": "Ana", "last_name": "Pérez", "email": "ana@mail.com" }
    }
  ]
}
```

Otras respuestas: `401` sin sesión, `403` para `user` o para un organizer de otro evento, y `404` si el evento no existe.

### PATCH /api/tickets/:tid/cancel

Requiere cookie. Solo el dueño del ticket o un admin. Respuesta `200` con el ticket actualizado (`status: "cancelled"` y `cancelledAt` con la fecha). Otras respuestas: `401` (sin sesión), `403` (ticket de otro usuario), `404` (no existe) y `409` (ya estaba cancelado).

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

## Ejemplo de uso completo con curl

El flag `-c` guarda la cookie y `-b` la envía en las siguientes requests (en Windows, usar `curl.exe` en PowerShell o Git Bash). Después de `npm run seed`:

```bash
# 1. Login como organizer y crear un evento
curl -c org.txt -X POST http://localhost:8080/api/sessions/login \
  -H "Content-Type: application/json" \
  -d '{"email":"organizer@eventos.com","password":"Organizer1234"}'

curl -b org.txt -X POST http://localhost:8080/api/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Taller de Node","description":"Intro","category":"workshop","date":"2027-03-15","location":"Buenos Aires","capacity":30,"price":1500}'

# 2. Login como user, inscribirse (usar el id del evento creado) y ver mis tickets
curl -c user.txt -X POST http://localhost:8080/api/sessions/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@eventos.com","password":"User1234"}'

curl -b user.txt -X POST http://localhost:8080/api/events/ID_DEL_EVENTO/tickets \
  -H "Content-Type: application/json" \
  -d '{"quantity":2}'

curl -b user.txt http://localhost:8080/api/tickets/my-tickets

# 3. Listado público de eventos, paginado
curl "http://localhost:8080/api/events?status=published&page=1&limit=5"
```

## Colección de Postman

En `postman/plataforma-eventos.postman_collection.json` hay una colección con el flujo completo: registro, login, `/current`, logout, permisos (401 y 403), creación de evento, inscripción, duplicado, falta de cupo, cancelación y cupo liberado, evento ajeno, admin y listado paginado. Cada request incluye sus pruebas.

1. Correr `npm run seed` y levantar el servidor.
2. En Postman, importar el archivo (Import).
3. Ejecutar la colección completa con el Collection Runner, en orden. Postman guarda la cookie `currentUser` entre requests.

## Cómo verificar el flujo completo

1. Registro, login, `/current`, logout y de nuevo `/current` (401).
2. Un `user` intenta crear un evento (403).
3. Un organizer crea un evento, un user se inscribe, llega el email y el cupo se descuenta.
4. El mismo user intenta inscribirse de nuevo (409).
5. Un user intenta inscribirse a un evento sin cupo (409 con mensaje claro).
6. El user cancela su ticket, el cupo se libera y una nueva inscripción funciona.
7. Un organizer intenta modificar el evento de otro organizer (403).
8. Un admin modifica el evento de otro organizer (200).
9. Ninguna respuesta de usuario, evento o ticket contiene `password`.
10. `GET /api/events?status=published&page=2&limit=5` devuelve la estructura paginada.