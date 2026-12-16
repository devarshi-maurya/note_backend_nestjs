# NestJS Notes Backend - Project Details

## 1. Project overview

This is a REST API for email-first user registration, login, password recovery, and managing private notes. It uses:

- NestJS 12 for the HTTP application
- TypeScript with ESM modules
- Prisma 7 ORM
- PostgreSQL
- JWT bearer authentication
- Role-based authorization
- bcrypt for password hashing
- Nodemailer for registration and password-reset email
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
| Email delivery | `nodemailer` |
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
│   │   ├── auth.controller.ts     # Registration, login, and password recovery routes
│   │   ├── auth.service.ts        # Authentication and one-time-token flows
│   │   ├── auth.guard.ts          # JWT route protection
│   │   ├── auth.module.ts         # JWT and auth module setup
│   │   ├── constants.ts           # JWT secret configuration
│   │   ├── token.util.ts          # Secure random tokens and SHA-256 hashing
│   │   └── dto/
│   │       ├── register.dto.ts    # Email-only registration payload
│   │       ├── complete-registration.dto.ts
│   │       ├── resend-registration-link.dto.ts
│   │       ├── forgot-password.dto.ts
│   │       ├── reset-password.dto.ts
│   │       └── login.dto.ts       # Login payload validation
│   ├── mail/
│   │   ├── mail.module.ts         # Reusable email module
│   │   └── mail.service.ts        # Nodemailer SMTP delivery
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
| `emailVerifiedAt` | `DateTime?` | Set when email-link registration is completed; nullable for existing accounts |
| `passwordResetToken` | `PasswordResetToken?` | Optional one-to-one active reset token |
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

Existing users are not backfilled as verified by the migration. `emailVerifiedAt` remains `NULL` for those accounts, and login does not currently require this field to be set.

### PendingRegistration

| Field | Type | Rules |
| --- | --- | --- |
| `id` | `Int` | Primary key, auto-increment |
| `email` | `String` | Unique normalized email; no user account exists yet |
| `tokenHash` | `String` | Unique SHA-256 hash; raw token is not stored |
| `expiresAt` | `DateTime` | Expiry checked by the API |
| `createdAt` / `updatedAt` | `DateTime` | Creation and update timestamps |

This table does not store a name or password. It is deleted when registration completes successfully.

### PasswordResetToken

| Field | Type | Rules |
| --- | --- | --- |
| `id` | `Int` | Primary key, auto-increment |
| `tokenHash` | `String` | Unique SHA-256 hash; raw token is not stored |
| `userId` | `Int` | Unique foreign key; one active reset token per user |
| `expiresAt` | `DateTime` | Expiry checked by the API |
| `createdAt` | `DateTime` | Creation timestamp |

The row is replaced when another reset is requested and deleted when the password reset succeeds.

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
| `POST` | `/api/register` | No | Start email-first registration and send a link |
| `POST` | `/api/complete-registration` | No | Create the user using a valid registration token |
| `POST` | `/api/resend-registration-link` | No | Rotate and resend a pending registration link |
| `POST` | `/api/forgot-password` | No | Request a password-reset link |
| `POST` | `/api/reset-password` | No | Change an existing user's password using a reset token |
| `POST` | `/api/login` | No | Log in and receive a JWT |

#### Start registration: `POST /api/register`

```json
{
  "email": "john@example.com"
}
```

The email is trimmed and lowercased before database operations. If it is not already registered, the backend creates or rotates a pending-registration token and emails a link to the frontend. The response is generic and does not include the token:

```json
{
  "message": "If this email can be registered, a registration link will be sent."
}
```

For an already-registered email, no pending registration or email is created, but the same response is returned.

#### Complete registration: `POST /api/complete-registration`

Copy the token from the registration email's frontend link and submit it with the user's name and password:

```json
{
  "token": "<raw-registration-token>",
  "name": "John Doe",
  "password": "StrongPass1!"
}
```

The password must contain at least 8 characters, one lowercase letter, one uppercase letter, one number, and one symbol. Name must be non-empty and at most 100 characters. The request must not include an email or role; the email is taken from the pending-registration row and role defaults to `USER`.

On success, the user is created with `emailVerifiedAt` set, the pending-registration row is consumed, and no JWT is issued:

```json
{
  "message": "Registration completed successfully. Please log in."
}
```

Invalid, expired, or previously used tokens are rejected. A duplicate registered email returns a conflict response.

The global validation pipe rejects request properties not declared by the endpoint DTO, such as a client-supplied `email` or `role` in this completion request.

#### Resend registration link: `POST /api/resend-registration-link`

```json
{
  "email": "john@example.com"
}
```

When a pending registration exists, its token hash and expiry are rotated before a replacement email is sent. The old token is invalidated. No link is sent for a registered account or for an email without a pending registration. Email requests are rate limited; `429` responses include the remaining cooldown or rate-window wait in the response message.

#### Forgot password: `POST /api/forgot-password`

```json
{
  "email": "john@example.com"
}
```

If the account exists, the backend creates or replaces that user's separate password-reset token and emails a reset link. If it does not exist, no token is created. Both cases return the same response:

```json
{
  "message": "If an account exists with this email, a password-reset link will be sent."
}
```

#### Reset password: `POST /api/reset-password`

```json
{
  "token": "<raw-reset-token>",
  "password": "NewStrongPass1!"
}
```

The password must meet the same strength policy as registration. On success, the existing user's password is replaced with a bcrypt hash, the reset token is consumed, and no JWT is issued. The user must log in again. Invalid, expired, or used tokens are rejected.

The global validation pipe rejects extra request properties such as `email` or `userId`.

#### Login: `POST /api/login`

```json
{
  "email": "john@example.com",
  "password": "StrongPass1!"
}
```

The response preserves the existing access-token contract:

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
3. Complete email-first registration if needed: call `POST /api/register`, open the email link, and submit its token, name, and password to `POST /api/complete-registration`.
4. Call `POST /api/login` and copy the `access_token` value from its response. Registration completion does not issue a JWT.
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

Create a local `.env` file in the project root. Do not commit real database, JWT, or SMTP credentials:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=3000
FRONTEND_URL=http://localhost:5173
MAIL_HOST=
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=
MAIL_PASSWORD=
MAIL_FROM="Notes App <no-reply@example.com>"
REGISTRATION_TOKEN_EXPIRY_MINUTES=15
PASSWORD_RESET_TOKEN_EXPIRY_MINUTES=15
AUTH_EMAIL_COOLDOWN_SECONDS=60
AUTH_EMAIL_MAX_REQUESTS_PER_WINDOW=3
AUTH_EMAIL_RATE_WINDOW_MINUTES=15
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma |
| `JWT_SECRET` | Yes | Used to sign and verify JWT access tokens |
| `PORT` | No | HTTP port; defaults to `3000` |
| `FRONTEND_URL` | No | Base URL used to construct emailed registration and reset links; defaults to `http://localhost:5173` |
| `MAIL_HOST` | For email delivery | SMTP server hostname |
| `MAIL_PORT` | No | SMTP port; defaults to `587` |
| `MAIL_SECURE` | No | Set to `true` for implicit TLS (commonly port `465`); otherwise `false` (commonly port `587`) |
| `MAIL_USER` / `MAIL_PASSWORD` | Provider-dependent | SMTP authentication credentials; if `MAIL_USER` is set, `MAIL_PASSWORD` is required |
| `MAIL_FROM` | For email delivery | Sender address accepted by the SMTP provider |
| `REGISTRATION_TOKEN_EXPIRY_MINUTES` | No | Registration-link lifetime; defaults to 15 minutes |
| `PASSWORD_RESET_TOKEN_EXPIRY_MINUTES` | No | Password-reset-link lifetime; defaults to 15 minutes |
| `AUTH_EMAIL_COOLDOWN_SECONDS` | No | Minimum cooldown between email requests for the same address; defaults to 60 seconds |
| `AUTH_EMAIL_MAX_REQUESTS_PER_WINDOW` | No | Maximum email requests in the configured window; defaults to 3 |
| `AUTH_EMAIL_RATE_WINDOW_MINUTES` | No | Email-request rate-limit window; defaults to 15 minutes |

Configure SMTP values with your email provider. For local development, a mail catcher can be used. The current rate-limit state is kept in application memory; it is not shared between multiple server instances.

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

Migration files are stored in `prisma/migrations`. The migration history includes initial user setup, note table creation, note title field changes, removal of a prior unique constraint, addition of the `Role` enum and `User.role` field, and the additive email-registration/password-reset migration `20261216084405_add_email_registration_and_password_reset`.

The latest migration adds nullable `User.emailVerifiedAt` and creates the `PendingRegistration` and `PasswordResetToken` tables. Existing user rows are preserved; their `emailVerifiedAt` remains `NULL`.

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

The repository includes service/controller test files and an end-to-end test shell. The authentication unit test files are basic constructor tests and do not comprehensively test the email registration, token, or password-reset behavior. Automated tests should use mocked Prisma and mail dependencies rather than sending real email.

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

## 13. Current authentication implementation considerations

- `POST /api/register` starts registration only. It does not create a `User` or return an access JWT.
- Registration and password-reset tokens are generated from 32 random bytes. Only their SHA-256 hashes are stored in the separate token tables; the raw tokens are included in emailed frontend links.
- Registration completion creates the account with the email from `PendingRegistration`, sets `emailVerifiedAt`, uses the database's default `USER` role, and consumes the pending row in a Prisma transaction.
- Password reset updates the existing account's bcrypt password hash and consumes its `PasswordResetToken` row in a Prisma transaction. It does not create a user or issue a JWT.
- Email link lifetimes default to 15 minutes. Expiry is checked when a token is submitted. Expired rows are not automatically cleaned up; scheduled cleanup remains a follow-up.
- Email delivery requires valid SMTP configuration. If delivery fails, the token record remains stored so it can be rotated/retried; the request returns a service-unavailable error.
- The email-request cooldown and window limit are stored in process memory. They are not shared across instances and reset when the application restarts; use shared storage or infrastructure rate limiting for a multi-instance production deployment.
- Existing accounts are not automatically marked verified, and login does not currently enforce `emailVerifiedAt`.
- Password reset does not revoke already-issued access JWTs. They remain valid until their one-hour expiry because there is no access-token revocation/session store.
- Login password verification uses `await bcrypt.compare(...)`; successful JWTs contain `email`, numeric `sub`, and `role`.
- JWT and database settings use `JWT_SECRET` and `DATABASE_URL`. Keep secrets in local `.env` or a deployment secret manager, never in source control.
- Role authorization depends on the `role` claim in the JWT. After changing a user's database role, that user must log in again to receive a token with the updated role.
- Note read/update operations verify ownership, and delete queries include the authenticated `userId`. The existing note and admin features remain separate from the new public authentication routes.
- The end-to-end test currently expects `Hello World!`, while `AppService` returns `Hello World happy coding sdk!`; that pre-existing test/service mismatch remains.
- Swagger UI is mounted at `/api`; API routes are also under `/api`, including the authentication endpoints listed above.

## 14. Suggested future enhancements

- Add refresh tokens or a shorter access-token strategy
- Add logout/token revocation
- Add user profile endpoints
- Add note search and sorting
- Add note pagination metadata
- Replace in-memory email-request throttling with shared/distributed rate limiting for multi-instance deployments
- Add structured logging and NestJS Observe
- Add CORS configuration
- Add integration tests for authentication and note ownership
- Add stronger delete error handling
- Add a database migration CI workflow
