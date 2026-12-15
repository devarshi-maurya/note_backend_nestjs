# NestJS Notes Backend - Project Details

## 1. Project overview

This is a REST API for user registration, login, and managing private notes. It uses:

- NestJS 12 for the HTTP application
- TypeScript with ESM modules
- Prisma 7 ORM
- PostgreSQL
- JWT bearer authentication
- Role-based authorization
- bcrypt for password hashing
- class-validator for request validation
- Swagger for API documentation
- Vitest for unit and end-to-end tests

The application listens on `PORT` or port `3000` by default. Swagger UI is mounted at `/api`.

## 2. Technology stack

| Area | Package / technology |
| --- | --- |
| Framework | `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` |
| Validation | `class-validator`, `ValidationPipe` |
| Authentication | `@nestjs/jwt`, JWT bearer tokens |
| Authorization | NestJS guards, `@Roles()` metadata |
| Password hashing | `bcrypt` |
| ORM | Prisma 7 and `@prisma/client` |
| Database | PostgreSQL |
| PostgreSQL adapter | `@prisma/adapter-pg`, `pg` |
| Configuration | `@nestjs/config`, `dotenv` |
| API documentation | `@nestjs/swagger` |
| Testing | Vitest, Supertest |
| Linting | oxlint |

## 3. Project structure

```text
nest/
├── src/
│   ├── app.controller.ts          # Default application route
│   ├── app.service.ts             # Default application response
│   ├── app.module.ts              # Root module and module wiring
│   ├── main.ts                    # Bootstrap, validation, Swagger, and port
│   ├── auth/
│   │   ├── auth.controller.ts     # /api/register and /api/login
│   │   ├── auth.service.ts        # Registration and login logic
│   │   ├── auth.guard.ts          # JWT route protection
│   │   ├── auth.module.ts         # JWT and auth module setup
│   │   ├── constants.ts           # JWT secret configuration
│   │   └── dto/
│   │       ├── register.dto.ts    # Registration payload validation
│   │       └── login.dto.ts       # Login payload validation
│   ├── common/
│   │   ├── decorators/
│   │   │   └── roles.decorators.ts # Declares required route roles
│   │   └── guards/
│   │       └── roles.guards.ts      # Validates roles from JWT claims
│   ├── user/
│   │   ├── user.service.ts        # User database operations
│   │   └── user.module.ts         # User service export
│   ├── admin/
│   │   ├── admin.controller.ts    # ADMIN-only user listing endpoint
│   │   ├── admin.service.ts       # Admin user listing and count
│   │   └── admin.module.ts        # Admin module wiring
│   ├── note/
│   │   ├── note.controller.ts     # Protected note endpoints
│   │   ├── note.service.ts        # Note database operations and ownership checks
│   │   ├── note.module.ts         # Note module wiring
│   │   ├── dto/
│   │   │   ├── create-note.dto.ts
│   │   │   └── update-note.dto.ts
│   │   └── entities/note.entity.ts
│   └── prisma/
│       ├── prisma.module.ts       # Global Prisma module
│       └── prisma.service.ts      # Database connection and lifecycle
├── prisma/
│   ├── schema.prisma              # Database models
│   └── migrations/                # Versioned PostgreSQL migrations
├── generated/prisma/              # Generated Prisma client
├── test/
│   └── app.e2e-spec.ts
├── prisma7.config.ts              # Prisma schema and migration configuration
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── vitest.config.e2e.ts
```

## 4. Application architecture

### Root module

`AppModule` imports:

- `AuthModule`
- `UserModule`
- `PrismaModule`
- `NoteModule`
- `ConfigModule`, configured as global

The generated Prisma client is created using the PostgreSQL connection string supplied in `DATABASE_URL`.

### Request lifecycle

1. NestJS receives an HTTP request.
2. Global `ValidationPipe` validates DTO fields.
3. `AuthGuard` validates the bearer JWT for protected note routes.
4. `RolesGuard` compares required route roles with the `role` claim in the verified JWT.
5. The controller extracts the request payload and JWT user ID.
6. The service performs Prisma operations and ownership checks.
7. Prisma converts database operations into PostgreSQL queries.

## 5. Database schema

### User

| Field | Type | Rules |
| --- | --- | --- |
| `id` | `Int` | Primary key, auto-increment |
| `name` | `String` | Required |
| `email` | `String` | Required and unique |
| `password` | `String` | Stores the bcrypt password hash |
| `role` | `Role` | Defaults to `USER`; values are `USER` or `ADMIN` |
| `createdAt` | `DateTime` | Defaults to current time |
| `updatedAt` | `DateTime` | Automatically updated |
| `notes` | `Note[]` | One-to-many relationship |

### Note

| Field | Type | Rules |
| --- | --- | --- |
| `id` | `Int` | Primary key, auto-increment |
| `title` | `String` | Required |
| `content` | `String` | Required |
| `createdAt` | `DateTime` | Defaults to current time |
| `updatedAt` | `DateTime` | Automatically updated |
| `userId` | `Int` | Foreign key to `User.id` |
| `user` | `User` | Belongs-to relationship |

One user can have many notes. A note belongs to one user.

### Role enum

The Prisma schema defines:

```prisma
enum Role {
  USER
  ADMIN
}
```

New users receive `USER` by default. Roles are stored in PostgreSQL and are copied into the JWT when the user registers or logs in.

## 6. API endpoints

### Base and application routes

| Method | Route | Authentication | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | No | Returns the default app health-style message |

### Authentication routes

| Method | Route | Authentication | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/register` | No | Register a user |
| `POST` | `/api/login` | No | Log in and receive a JWT |

#### Registration body

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "StrongPass1!"
}
```

Validation rules:

- `name` must be a non-empty string
- `email` must be a valid email
- `password` must contain at least 8 characters, one lowercase letter, one uppercase letter, one number, and one symbol

#### Registration response

```json
{
  "access_token": "<jwt>"
}
```

#### Login body

```json
{
  "email": "john@example.com",
  "password": "StrongPass1!"
}
```

#### Login response

```json
{
  "access_token": "<jwt>"
}
```

The JWT payload contains the user's email, numeric user ID, and role:

- `email`: user email
- `sub`: user ID
- `role`: `USER` or `ADMIN`

The configured token lifetime is one hour.

### Testing protected endpoints in Swagger

The protected note controller is configured with Swagger bearer authentication:

1. Start the server with `npm run start:dev`.
2. Open `http://localhost:3000/api`.
3. Call `POST /api/register` or `POST /api/login`.
4. Copy the `access_token` value from the response.
5. Click **Authorize** at the top-right of Swagger UI.
6. Enter the JWT in the available bearer-auth field.
7. Click **Authorize**, then **Close**.
8. Open a protected note endpoint and click **Try it out**.

Swagger sends the JWT with each protected request in this header:

```http
Authorization: Bearer <access_token>
```

Use the following Swagger parameter fields:

- `:id` is a path parameter. Enter only the numeric note ID.
- `take` and `skip` are query parameters on `GET /api/note/all`.
- `POST /api/note/create` and `PATCH /api/note/:id` use the JSON request body.
- `count` and `delete` endpoints do not require a JSON body.

If Swagger does not show the **Authorize** button, restart the server after the Swagger configuration has changed and refresh the browser with a hard reload.

### Admin endpoint

| Method | Route | Required role | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/users` | `ADMIN` | Return the user list and total user count |

This route requires both a valid bearer JWT and an `ADMIN` role claim. New accounts are assigned `USER` by default, and registration does not accept a role field. To use the admin endpoint, promote the account through a trusted database/admin operation, then log in again and use the newly issued token in Swagger's **Authorize** dialog. A token issued before the role change still contains the old role and will receive `403 Forbidden`.

### Protected note routes

All note routes require:

```http
Authorization: Bearer <jwt>
```

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/note/create` | Create a note for the authenticated user |
| `GET` | `/api/note/all?take=10&skip=0` | List the authenticated user's notes |
| `GET` | `/api/note/count` | Count all notes owned by the authenticated user |
| `GET` | `/api/note/:id` | Read one owned note |
| `PATCH` | `/api/note/:id` | Update one owned note |
| `DELETE` | `/api/note/:id` | Delete one owned note |

#### Create note body

```json
{
  "title": "My note",
  "content": "Note content"
}
```

Both fields must be non-empty strings.

#### Update note body

Both fields are optional because `UpdateNoteDto` is generated as a partial type:

```json
{
  "title": "Updated title",
  "content": "Updated content"
}
```

`take` and `skip` are optional on `GET /api/note/all`. The implementation defaults `take` to `10` and `skip` to `0`.

## 7. Authentication and authorization behavior

- Passwords are hashed with bcrypt using a cost factor of 10.
- `AuthModule` registers a globally available JWT module.
- JWT signing and verification use `JWT_SECRET`.
- `AuthGuard` requires the `Authorization` header in `Bearer <token>` format.
- The verified JWT payload is attached to `request.user`.
- The user ID is read from `payload.sub`.
- The current role used for authorization is read from `payload.role`; `RolesGuard` does not query Prisma for the role.
- `Roles(...roles)` marks a route or controller with the roles allowed to access it.
- `RolesGuard` allows unrestricted routes, requires a `sub` claim, requires a `role` claim, and rejects roles that are not in the required role list.
- Note list operations filter by `userId`.
- Read and update operations verify that the note belongs to the authenticated user.
- Delete operations include `userId` in the Prisma delete filter.

Unauthenticated or invalid JWT requests return `401 Unauthorized`. Notes belonging to another user return `403 Forbidden` for read/update operations.

Authenticated users without the required JWT role return `403 Forbidden`. A JWT that is missing `sub` or `role` is rejected with `401 Unauthorized`.

Example role metadata:

```typescript
@Roles('ADMIN')
@UseGuards(AuthGuard, RolesGuard)
@Get('admin-resource')
getAdminResource() {
  // ...
}
```

Note: the role encoded in the JWT remains unchanged until the user logs in or registers again. If a database role is changed, existing tokens should be revoked or the application should use a short token lifetime and reissue tokens after role updates.

## 8. Environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=3000
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma |
| `JWT_SECRET` | Yes | Used to sign and verify JWT access tokens |
| `PORT` | No | HTTP port; defaults to `3000` |

Do not commit real database credentials or JWT secrets.

## 9. Setup and installation

### Prerequisites

- Node.js
- npm
- PostgreSQL

### Install dependencies

```powershell
npm install
```

### Configure the database

Set `DATABASE_URL` and `JWT_SECRET` in `.env`, then generate the Prisma client and apply migrations:

```powershell
npx prisma generate
npx prisma migrate deploy
```

For local migration development:

```powershell
npx prisma migrate dev
```

To inspect the database in a browser:

```powershell
npx prisma studio
```

### Start the application

Development:

```powershell
npm run start:dev
```

Normal start:

```powershell
npm run start
```

Build and production output:

```powershell
npm run build
npm run start:prod
```

After startup:

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api`

## 10. Prisma configuration

`prisma/schema.prisma` declares a PostgreSQL datasource and generates a Prisma client into `generated/prisma`.

`prisma7.config.ts` provides:

- the Prisma schema path
- the migration directory
- `DATABASE_URL` for the datasource

Migration files are stored in `prisma/migrations`. The migration history includes initial user setup, note table creation, note title field changes, removal of a prior unique constraint, and addition of the `Role` enum and `User.role` field.

## 11. Testing

Run unit tests:

```powershell
npm test
```

Run unit tests in watch mode:

```powershell
npm run test:watch
```

Run coverage:

```powershell
npm run test:cov
```

Run end-to-end tests:

```powershell
npm run test:e2e
```

Run linting:

```powershell
npm run lint
```

Format source and test files:

```powershell
npm run format
```

The repository includes service/controller and an end-to-end test shell. Several service unit tests currently only verify that a service instance can be constructed. Tests should be expanded with mocked Prisma and JWT dependencies for authentication, JWT role claims, role guards, and note ownership behavior.

## 12. Available npm scripts

| Script | Command purpose |
| --- | --- |
| `start` | Start NestJS once |
| `start:dev` | Start with file watching |
| `start:debug` | Start in debug/watch mode |
| `start:prod` | Run compiled `dist/main` |
| `build` | Compile the NestJS project |
| `deploy` | Run the NestJS deployment command |
| `lint` | Run oxlint |
| `format` | Format TypeScript source and test files |
| `test` | Run unit tests once |
| `test:watch` | Run unit tests in watch mode |
| `test:cov` | Generate unit test coverage |
| `test:e2e` | Run Vitest end-to-end tests |

## 13. Current implementation considerations

The following implementation details should be understood before extending or deploying the project:

- Login password verification now uses `await bcrypt.compare(...)`.
- JWT and database configuration are required at startup, with `JWT_SECRET` and `DATABASE_URL` loaded through environment variables.
- Role authorization depends on the `role` claim present in the JWT. Existing tokens issued before role claims were added will not pass routes protected by `RolesGuard` until the user obtains a new token.
- Note read/update operations first load the note without a `userId` filter, then perform an ownership check. For stronger query-level isolation, add `where: { id, userId }`.
- Delete currently catches every Prisma error and maps it to `404 Not Found`, which can hide unexpected database failures.
- Existing unit tests have constructor-only coverage and may not exercise real controller or service behavior.
- The end-to-end test currently expects `Hello World!`, while `AppService` currently returns `Hello World happy coding sdk!`; this mismatch should be corrected in the test or service.
- The Swagger UI is registered at `/api`, while authentication routes are also under `/api/register` and `/api/login`. Swagger routes and API routes are handled separately in the same path namespace.

## 14. Suggested future enhancements

- Add refresh tokens or a shorter access-token strategy
- Add logout/token revocation
- Add user profile endpoints
- Add note search and sorting
- Add note pagination metadata
- Add rate limiting
- Add structured logging and NestJS Observe
- Add CORS configuration
- Add integration tests for authentication and note ownership
- Add stronger delete error handling
- Add a database migration CI workflow
