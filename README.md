# Multi-Tenant SaaS Backend API

A TypeScript + Express.js multi-tenant SaaS backend platform featuring tenant & user management, JWT + Redis refresh token rotation, Google OAuth 2.0, password reset emails, Role-Based & Attribute-Based Access Control (RBAC & ABAC), Stripe checkout & subscription lifecycle management, PostgreSQL analytics functions, localized error handling (`en` / `bn`), media uploads/streaming, and OpenAPI/Swagger documentation via TSOA.

---

## Overview & Core Features

- **Multi-Tenancy:** Organization isolation via `tenants` and `tenantId` scoping across users, subscriptions, payment histories, audit logs, and ABAC policies/resources (with optional `x-tenant-id` header validation in `authMiddleware`).
- **Authentication & Session Security:**
  - Tenant-scoped login with `bcrypt` password hashing and `jsonwebtoken` access tokens (15m default).
  - Opaque refresh tokens stored in Redis (`ioredis`) with rotation, reuse detection (automatic revocation of all user tokens on reuse), and `logout` / `logout-all`.
  - Google OAuth 2.0 login and callback flow (auto-provisions a new tenant and assigns the `Head` role for first-time social users).
  - Forgot/reset password flow using Redis-backed tokens and `nodemailer` HTML emails.
- **Authorization (RBAC + ABAC):**
  - Role management (`roles`, `user_roles`) with tenant-head checks (`Head` role) on user creation, listing, and deletion.
  - Attribute-Based Access Control (`abac_policies`, `resources`, `abacMiddleware`) evaluating subject roles, resource type, action, and department (`SAME` or explicit).
- **SaaS Editions & Stripe Billing:**
  - Subscription plans (`editions`) with weekly, monthly, and yearly pricing.
  - Stripe Checkout session creation, webhook verification (`checkout.session.completed`) to activate `tenant_editions`, PostgreSQL trigger-backed `payment_status_logs`, and an hourly `node-cron` job (`PaymentCron`) that marks abandoned pending payments (>10 minutes) as `failed`.
- **Analytics & Audit Logging:**
  - PostgreSQL stored functions (`GetTenantDashboard`, `getPaymentWithHistory`) for tenant dashboard metrics and payment summaries.
  - `auditMiddleware` recording `POST`, `PUT`, and `DELETE` requests/responses into `audit_logs`.
- **Media Upload & Video Streaming:**
  - In-memory `multer` uploads (up to 10 MB, images/videos) saved to `/uploads` via `FileHelper` and tracked in `user_media`.
  - Disk-streamed heavy uploads (up to 500 MB) and HTTP `206 Partial Content` byte-range streaming.
- **Internationalization (i18n) & API Docs:**
  - `i18next` localization supporting English (`en`) and Bengali (`bn`) via `Accept-Language` header, `?lang=`, or `lang` cookie.
  - Swagger UI served at `/docs-swagger` from `src/swagger/swagger.json` (generated via `tsoa spec`).

---

## Tech Stack

| Category | Technology / Library | Purpose |
| :--- | :--- | :--- |
| **Runtime & Language** | Node.js, TypeScript (`^5.8.3`) | Type-safe backend development |
| **Web Framework** | Express (`^4.21.2`) | HTTP routing and middleware pipeline |
| **API Docs / Spec** | TSOA (`^6.6.0`), `swagger-ui-express` | Decorator-driven OpenAPI 3.0 spec generation & Swagger UI |
| **Database & ORM** | PostgreSQL (`pg`), `sequelize`, `sequelize-typescript`, `sequelize-cli` | Relational persistence, models, migrations, seeders, and SQL functions/triggers |
| **Cache & Token Store** | Redis (`ioredis`) | Refresh token rotation, password reset tokens, and tenant user caching |
| **Authentication** | `jsonwebtoken`, `bcrypt`, `cookie-parser`, `axios` | JWT access tokens, password hashing, HTTP-only cookies, Google OAuth HTTP calls |
| **Payments** | `stripe` (`^22.3.0`) | Checkout sessions, customer creation, and webhook verification |
| **DTO Mapping** | `@automapper/core`, `@automapper/classes`, `@automapper/sequelize` | Model-to-DTO response mapping |
| **File Uploads** | `multer` | Memory & disk-streaming multipart file uploads |
| **Email & Scheduling** | `nodemailer`, `node-cron` | Password reset emails and abandoned-payment cleanup cron |
| **Security & Middleware** | `cors`, `express-rate-limit` | Cross-origin configuration and global/auth rate limiting |
| **Localization** | `i18next`, `i18next-fs-backend`, `i18next-http-middleware` | Multi-language (`en`, `bn`) error/response messages |

---

## Folder Structure

```text
Tenant/
├── .gitignore                        # Git ignore rules (node_modules, dist, .env, logs)
├── .sequelizerc                      # Sequelize CLI path configuration for config/migrations/seeders/models
├── package.json                      # Dependencies, TypeScript/TSOA build and dev scripts
├── tsconfig.json                     # TypeScript compiler options (decorators enabled, outDir: ./dist)
├── tsoa.json                         # TSOA OpenAPI spec and route generation settings
├── test/
│   └── test.js                       # Standalone Node EventEmitter scratch test script
└── src/
    ├── index.ts                      # Express app bootstrap, global middleware, DB/Redis connect, cron startup
    ├── mapper.ts                     # AutoMapper configuration mapping Sequelize models to response DTOs
    ├── cacse/                        # Redis client wrapper (ioredis connection & helper methods)
    ├── config/                       # Database (Sequelize), Sequelize CLI, i18next, and Stripe configs
    ├── constants/                    # Translation key constants (LocaleKeys)
    ├── controllers/                  # TSOA-decorated controllers grouped by domain
    ├── db/                           # Sequelize models, migrations, seeders, and PostgreSQL SQL procedures
    ├── dtos/                         # Request/response DTOs and custom exception classes
    ├── errorhandler/                 # AsyncHandler wrapper and GlobalErrorHandler middleware
    ├── jobs/                         # Cron job registration and PaymentCron scheduler
    ├── locales/                      # i18next JSON translation files (en, bn)
    ├── log/                          # Placeholder logger file (currently empty)
    ├── middlewares/                  # Auth (JWT), ABAC, audit logging, rate limiters, and Multer upload middlewares
    ├── repository/                   # BaseRepo and domain-specific data access repositories
    ├── routes/                       # Express route definitions mounted under /api
    ├── services/                     # Core business logic layer (auth, billing, users, media, ABAC, analytics)
    ├── shared/                       # Shared JWT and refresh token generation/verification utility
    ├── swagger/                      # Generated OpenAPI 3.0 swagger.json specification
    ├── types/                        # Express Request type augmentation
    ├── utils/                        # FileHelper for disk writes (PdfHelper is currently empty)
    └── validation/                   # Manual user signup validation helper
```

---

## Setup Instructions

### Prerequisites
- **Node.js** (v18+ recommended)
- **PostgreSQL**
- **Redis**
- **Stripe Account** (for checkout & webhooks)
- **Google OAuth Credentials** & **SMTP Credentials** (for social login & password reset emails)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the `Tenant/` root directory using the template below (see [Environment Variables](#environment-variables)).

### 3. Run Database Migrations & Seeders
```bash
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
```

> **Note:** Also ensure the PostgreSQL function in `src/db/procedures/get_tenant_dashboard.sql` is applied if not already created by migrations.

### 4. Generate Swagger Spec (Optional)
If you modify TSOA controller decorators or DTOs:
```bash
npm run tsoa:spec
```

### 5. Run the Server
- **Development (hot-reload):**
  ```bash
  npm run dev
  ```
- **Production Build & Start:**
  ```bash
  npm run build
  npm start
  ```

Once running:
- **API Base URL:** `http://localhost:5000/api`
- **Swagger UI:** `http://localhost:5000/docs-swagger`
- **Health Check:** `http://localhost:5000/api/health`

---

## Environment Variables

Create a `.env` file in the project root with the following variables (replace placeholders with your own values):

```env
# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=tenant_db
DB_USER=postgres
DB_PASSWORD=your_db_password

# Redis
REDIS_URL=redis://127.0.0.1:6379

# JWT Authentication
JWT_SECRET=your_super_secret_jwt_key
ACCESS_TOKEN_EXPIRY=15m

# Google OAuth 2.0
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
GOOGLE_SCOPES=email profile

# SMTP Email (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_smtp_username
SMTP_PASS=your_smtp_password
SMTP_FROM=noreply@example.com

# Stripe Payments
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret
```

---

## API Endpoint Summary

All API routes are mounted under `/api` (with `/api` protected by `globalRateLimiter`).

### System
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Root API status check |
| `GET` | `/api/health` | Public | Server health check with timestamp |
| `GET` | `/docs-swagger` | Public | Interactive Swagger UI documentation |

### Auth (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/google` | Public | Redirects to Google OAuth consent screen |
| `GET` | `/api/auth/google/callback` | Public | Handles Google OAuth callback and redirects to frontend with tokens |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticates user with `tenantName`, `email`, `password`; sets JWT & refresh cookies |
| `POST` | `/api/auth/refresh-token` | Public (Rate-limited) | Rotates refresh token and issues new access/refresh tokens |
| `POST` | `/api/auth/logout` | JWT | Revokes current refresh token and clears auth cookies |
| `POST` | `/api/auth/logout-all` | JWT | Revokes all active refresh tokens for the user |
| `POST` | `/api/auth/forgot-password` | Public | Sends a 1-hour password reset email if account exists |
| `GET` | `/api/auth/validate-reset-token` | Public | Validates a password reset token (`?token=...`) |
| `POST` | `/api/auth/reset-password` | Public | Resets user password using a valid reset token |

### Users (`/api/users`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/users/createuserwithtenant` | Public (Rate-limited) | Creates a user under an existing `tenantId` |
| `GET` | `/api/users/getallusers` | JWT + Audit | Lists all users |
| `GET` | `/api/users/getuserbyid/:id` | JWT + Audit | Fetches a user by ID |
| `PUT` | `/api/users/updateuser/:id` | JWT + Audit | Updates a user by ID |
| `DELETE` | `/api/users/deleteuser/:id` | JWT + Audit + ABAC | Deletes a user (requires `Head` role & ABAC `delete` on `user-data`) |
| `GET` | `/api/users/getusersbytenant` | JWT + Audit | Fetches tenant users (`x-tenant-id` header required, Redis-cached, `Head` role) |
| `POST` | `/api/users/signup` | JWT + Audit | Allows a Tenant `Head` to create and assign a role to a new user in their tenant |
| `GET` | `/api/users/getusersbytenantpagination` | JWT + Audit | Paginated, searchable, and filterable tenant users (`x-tenant-id` header required) |

### Tenants (`/api/tenants`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tenants/tenantCreate` | JWT | Creates a new tenant |
| `GET` | `/api/tenants/getAllTenant` | JWT | Lists all tenants |
| `GET` | `/api/tenants/myTenant` | JWT | Gets the authenticated user's current tenant |
| `GET` | `/api/tenants/getTenantById/:id` | JWT | Gets a tenant by ID |
| `GET` | `/api/tenants/getTenantByName/:name` | JWT | Gets a tenant by name |
| `PUT` | `/api/tenants/updateTenant/:id` | JWT | Updates a tenant by ID |
| `DELETE` | `/api/tenants/deleteTenant/:id` | JWT | Deletes a tenant by ID |

### Roles (`/api/roles`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/roles` | Public | Creates a new role |
| `GET` | `/api/roles` | Public | Lists all roles |
| `GET` | `/api/roles/:id` | Public | Gets a role by ID |
| `GET` | `/api/roles/name/:name` | Public | Gets a role by name |
| `PUT` | `/api/roles/:id` | Public | Updates a role by ID |
| `DELETE` | `/api/roles/:id` | Public | Deletes a role by ID |

### Editions (`/api/editions`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/editions` | Public | Creates a subscription edition |
| `GET` | `/api/editions` | Public | Lists all editions |
| `GET` | `/api/editions/:id` | Public | Gets an edition by ID |
| `PUT` | `/api/editions/:id` | Public | Updates an edition by ID |
| `DELETE` | `/api/editions/:id` | Public | Deletes an edition by ID |

### Payments (`/api/payment`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payment/history` | JWT + Audit | Gets payment history for the authenticated user's tenant |
| `GET` | `/api/payment/subscription` | JWT + Audit | Gets the active subscription for the authenticated user's tenant |
| `POST` | `/api/payment/checkout` | JWT + Audit | Creates a Stripe Checkout session for an edition and billing cycle |
| `POST` | `/api/payment/webhook` | Stripe Signature | Handles Stripe `checkout.session.completed` webhook events |

### Analytics (`/api/analytics`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/dashboard/:tenantId` | JWT | Calls `GetTenantDashboard` SQL function (own tenant only) |
| `GET` | `/api/analytics/payment-summary/:tenantId` | JWT | Calls `getPaymentWithHistory` SQL function (own tenant only) |

### ABAC (`/api/abac`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/abac/policies` | JWT | Creates an ABAC policy (requires `Head` role) |
| `GET` | `/api/abac/policies` | JWT | Lists active ABAC policies for the authenticated user's tenant |
| `PUT` | `/api/abac/policies/:id` | JWT | Updates an ABAC policy by ID |
| `DELETE` | `/api/abac/policies/:id` | JWT | Deletes an ABAC policy by ID |
| `POST` | `/api/abac/resources` | JWT | Creates an ABAC-protected resource record |
| `GET` | `/api/abac/resources` | JWT | Lists ABAC resources for the authenticated user's tenant |

### Media & Streaming (`/api/media`, `/api/stream-media`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/media/upload` | JWT | Uploads an image/video (`photo` field, max 10 MB) to `/uploads` |
| `GET` | `/api/media/gallery` | JWT | Lists uploaded media records for the authenticated user |
| `POST` | `/api/stream-media/upload-heavy` | JWT | Disk-streams a large file (`photo` field, max 500 MB) to `/uploads` |
| `GET` | `/api/stream-media/play/:fileName` | JWT | Streams a file with HTTP `206 Partial Content` byte-range support |
