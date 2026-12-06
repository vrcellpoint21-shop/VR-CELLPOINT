# VRCELL POINT — Comprehensive Audit Report

**Date:** 2025  
**Project:** VRCELL POINT — Mobile Spare Parts E-Commerce Platform (B2C + B2B)  
**Scope:** Full codebase audit across `apps/admin`, `apps/mobile`, and `packages/shared`

---

## Executive Summary

VRCELL POINT is a structurally sound, mid-stage product with a Next.js 16 backend serving both an admin panel and a REST API for a React Native / Expo mobile client. The architecture is clean and the most critical business logic — pricing secrecy, inventory reservation, payment webhook verification, and B2B access control — is implemented correctly. The project is production-capable once six high-priority gaps are closed.

**Top strengths:** transactional inventory, server-side price resolution, JWT separation between admin and customers, Zod input validation throughout, and a complete RBAC seed.

**Top risks:** the forgot-password endpoint resets passwords without any identity verification; several admin write routes skip the `requireAdminSession` guard; the OTP is embedded in a JWT sent back to the client (server-side storage never happens); the dashboard and reports load unbounded table scans; and the support module stores all ticket data in a single `AppSetting` JSON blob that will degrade at scale.

---

## 1. Project Structure & Architecture

### Layout

```
vrcell-point/
├── apps/
│   ├── admin/      Next.js 16 App Router — admin UI + REST API + Prisma
│   └── mobile/     React Native + Expo 58 — customer iOS/Android app
├── packages/
│   └── shared/     Brand colours, enum constants, type aliases
├── docs/
│   └── ARCHITECTURE.md
├── .env.example
└── package.json    Root workspace scripts
```

### Tech Stack

| Layer | Technology |
|---|---|
| Admin / API | Next.js 16.5.0, React 19, TypeScript 5, Tailwind CSS 4, shadcn/ui |
| ORM | Prisma 7 with `@prisma/adapter-pg` (driver adapter pattern) |
| Database | PostgreSQL 17 |
| Auth | `jose` 6 (HS256 JWT), `bcryptjs` 3 |
| Validation | Zod 4 |
| Payments | Cashfree PG |
| Notifications | Firebase Cloud Messaging (FCM) |
| Images | Cloudinary |
| Mobile | Expo 58, React Native 0.88, TanStack Query 5, Zustand 5 |
| Tests | Vitest 3 (both apps) |

### Architectural Decisions — Assessment

- **Single backend** (Next.js API routes) serving both the admin panel and mobile app is correct for this scale and avoids drift between two API surfaces.
- **Prisma driver adapter** (`PrismaPg`) is used instead of the default Prisma connector. This is a production-ready pattern for connection pooling but adds operational complexity — the adapter must be kept in sync with Prisma major versions.
- The global Prisma singleton in `src/lib/prisma.ts` uses a `Proxy` to defer client creation until the first DB call; this is correct for serverless/Edge environments.
- **`packages/shared`** duplicates every enum constant that already exists in `@prisma/client`. It is used only by `apps/mobile` and adds a synchronisation burden — if the Prisma schema enum changes, `packages/shared/src/index.ts` must be updated manually.

---

## 2. Database Schema

### Models

The schema covers 24 models across 7 domains:

| Domain | Models |
|---|---|
| Auth / Identity | `AdminUser`, `Role`, `Permission`, `RolePermission`, `Customer`, `CustomerAddress` |
| Catalog | `Category`, `Brand`, `MobileBrand`, `MobileModel`, `Product`, `ProductImage`, `ProductCompatibility` |
| Pricing | `CustomerSpecificPrice`, `Coupon` |
| Inventory | `Inventory`, `StockMovement` |
| Commerce | `Cart`, `CartItem`, `WishlistItem`, `Order`, `OrderItem`, `OrderStatusHistory` |
| Payments | `Payment`, `PaymentWebhookLog` |
| Platform | `Banner`, `Notification`, `AppSetting`, `AuditLog`, `B2BApplication`, `B2BDocument` |

### Strengths

- Price snapshots on `OrderItem` (`productNameSnapshot`, `skuSnapshot`, `unitPrice`) protect historical order integrity if the product is later edited.
- `customerTypeSnapshot` on `Order` correctly captures the customer's type at purchase time.
- `StockMovement` provides a complete audit trail with `balanceAfter`, `referenceType`, and `referenceId` for every stock change.
- `PaymentWebhookLog` stores every inbound webhook with `signatureValid`, enabling post-incident audit.
- The `@@unique([customerId, productId])` on `CartItem` and `WishlistItem` prevents duplicates at the DB level.

### Concerns

**Missing database indexes** — no explicit `@@index` directives exist in the schema. The following queries will perform full table scans as the data grows:

| Query | Missing Index |
|---|---|
| `order.findMany({ where: { customerId } })` | `@@index([customerId])` on `Order` |
| `payment.findUnique({ where: { gatewayOrderId } })` | Already `@unique` — OK |
| `stockMovement.findMany({ orderBy: { createdAt } })` | `@@index([createdAt])` on `StockMovement` |
| `notification.findMany({ where: { customerId } })` | `@@index([customerId])` on `Notification` |
| `auditLog.findMany({ orderBy: { createdAt } })` | `@@index([createdAt])` on `AuditLog` |
| `order.findMany({ where: { status: { in: [...] } } })` | `@@index([status])` on `Order` |
| `inventory.findMany()` for low-stock filtering | `@@index([quantity, reservedQty])` on `Inventory` |

**`AppSetting` overuse** — three separate subsystems (platform config, shipping config, support tickets) all write into `AppSetting` as a key-value JSON blob. Support tickets (`support_tickets` key) will grow unbounded in a single row; at a few hundred tickets the payload will exceed practical JSON column limits and cause performance degradation. Support tickets need a dedicated table.

**`Coupon.applicableTo`** is typed as a plain `String` in the schema (`@default("ALL")`) with application-level enum validation (`z.enum(["ALL", "B2C", "B2B"])`), but there is no DB-level constraint. A direct DB write can insert an invalid value.

**`B2BApplication.reviewedById`** is nullable and not enforced — approved/rejected applications can exist without a reviewer identity, which undermines audit integrity.

**No `@@index` on `B2BApplication.status`** — the dashboard and B2B applications list filter by status repeatedly.

**`Inventory.updatedAt` has no `@default(now())`** — the field uses only `@updatedAt`, meaning a freshly created inventory record has no initial timestamp until it is first updated. `@default(now())` should be added.

---

## 3. API Design

### Route Inventory

**Customer-facing routes** (`/api/auth/*`, `/api/b2b/*`, `/api/mobile/*`, `/api/orders/*`, `/api/payments/*`)

| Route | Methods | Purpose |
|---|---|---|
| `/api/auth/register` | POST | Customer registration (B2C + B2B) |
| `/api/auth/login` | POST | Email/mobile + password login |
| `/api/auth/refresh` | POST | Access token renewal |
| `/api/auth/otp/send` | POST | Send OTP for mobile login |
| `/api/auth/otp/verify` | POST | Verify OTP, issue tokens |
| `/api/auth/forgot-password` | POST | ⚠️ Password reset (see §6) |
| `/api/b2b/register` | POST | Submit B2B application (authenticated) |
| `/api/b2b/status` | GET | Check own B2B application status |
| `/api/mobile/home` | GET | Home feed (banners, categories, best sellers) |
| `/api/mobile/products` | GET | Product catalog with search/filter |
| `/api/mobile/cart` | GET/POST/DELETE | Cart management |
| `/api/mobile/wishlist` | GET/POST/DELETE | Wishlist management |
| `/api/mobile/profile` | GET/POST | Profile + address management |
| `/api/mobile/notifications` | GET | Customer notifications |
| `/api/orders` | GET | Customer order history |
| `/api/orders/checkout` | POST | Place order + stock reservation |
| `/api/orders/[id]/return` | POST | Initiate return/cancellation |
| `/api/payments/cashfree/initiate` | POST | Create Cashfree payment session |
| `/api/payments/cashfree/webhook` | POST | Receive Cashfree payment events |
| `/api/health` | GET | Health check |

**Admin-facing routes** (`/api/admin/*`)

| Route | Methods | Purpose |
|---|---|---|
| `/api/admin/auth/login` | POST | Admin login (cookie session) |
| `/api/admin/auth/logout` | POST | Clear session cookie |
| `/api/admin/auth/me` | GET | Current admin identity |
| `/api/admin/dashboard` | GET | KPI metrics |
| `/api/admin/products` | GET/POST/DELETE | Product CRUD |
| `/api/admin/products/import` | POST | Bulk CSV-like product import |
| `/api/admin/categories` | GET/POST/DELETE | Category management |
| `/api/admin/brands` | GET/POST/DELETE | Brand management |
| `/api/admin/models` | GET/POST | Mobile brand/model management |
| `/api/admin/inventory` | GET/POST | Stock view + adjustments |
| `/api/admin/orders` | GET/PATCH | Order list + status transitions |
| `/api/admin/orders/[id]` | GET | Order detail |
| `/api/admin/customers` | GET/PATCH | Customer list + suspend/activate |
| `/api/admin/b2b-applications` | GET | B2B application list |
| `/api/admin/b2b-applications/[id]/review` | POST | Review B2B application |
| `/api/admin/payments` | GET | Payment records + webhook logs |
| `/api/admin/pricing` | GET/PATCH | Pricing + customer overrides |
| `/api/admin/promotions` | GET/POST/DELETE | Coupon management |
| `/api/admin/reports` | GET | Business reports |
| `/api/admin/settings` | GET/PUT | Platform settings |
| `/api/admin/shipping` | GET/PUT | Shipping config |
| `/api/admin/support` | GET/POST/PATCH | Support ticket management |
| `/api/admin/roles` | GET | Role/permission listing |

### REST Conventions

- Routes are consistently pluralised and resource-oriented.
- HTTP methods are used correctly (GET for reads, POST for creation, PATCH for updates, DELETE for removal, PUT for full replacement).
- Error responses are consistently `{ error: string }`. Success responses vary (`{ order: ... }`, `{ orders: [...] }`, `{ ok: true }`) without a uniform envelope — this makes client-side error handling harder.
- 201 is returned on creation; 409 on duplicate conflict; 404 on not found; 403 on suspension. This is correct.

### Missing Endpoints

| Gap | Impact |
|---|---|
| `GET /api/orders/[id]` — customer order detail | Mobile `OrdersScreen` has no way to fetch a single order's full item list |
| `PATCH /api/mobile/profile` — update name/email | `EditProfileScreen` exists in mobile but no update API route |
| `GET /api/admin/admin-users` — list admin users | Admin role management UI has no endpoint to manage admin user accounts |
| `POST /api/admin/admin-users` — create admin user | No way to provision new admin accounts via API |
| `DELETE /api/admin/orders/[id]` or cancel endpoint | Order cancellation is done via `PATCH /api/admin/orders` with body — not RESTful |
| `GET /api/admin/audit-logs` — paginated audit log | The `AuditLogsView` UI page exists but there is no dedicated route; reports route returns only 25 |
| `POST /api/admin/pricing/overrides` — create customer-specific price | The GET returns overrides but there is no POST to create them from the admin UI |
| `DELETE /api/admin/pricing/overrides/[id]` | No way to remove customer price overrides |
| `GET /api/admin/banners` / `POST` / `DELETE` | `BannersView` UI exists but no API route for banner management |
| Coupon update (PUT/PATCH) | Coupons can be created and soft-deleted but not edited |

---

## 4. Authentication & Authorization

### Customer Auth

- **Dual-method login** (email or 10-digit mobile number) is correctly implemented with case-normalised lookup.
- **JWT pair** (access: 2h, refresh: 30d) using separate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` via `jose`'s `SignJWT`. Cross-type token usage is blocked by `tokenType` claim verification.
- **OTP flow** (`/api/auth/otp/send` + `/api/auth/otp/verify`): the 6-digit OTP is embedded in a signed JWT (`signOtpChallenge`) with a 10-minute expiry. The OTP is never stored server-side; the JWT acts as a tamper-proof envelope. This is a valid stateless pattern. The 6-digit OTP is generated with `Math.floor(100000 + Math.random() * 900000)` — `Math.random()` is not cryptographically secure; `crypto.getRandomValues()` or Node's `crypto.randomInt()` should be used instead.
- **Refresh token rotation** is not implemented — the same refresh token stays valid for 30 days with no server-side revocation mechanism. If a refresh token is compromised, there is no way to invalidate it short of changing `JWT_REFRESH_SECRET` (which invalidates all users).
- The OTP route (`/api/auth/otp/send`) returns `devOtp: otp` in non-production responses. This is intentional for development but must be verified that `NODE_ENV=production` is set in the deployment environment.

### Admin Auth

- Admin session uses a separate `ADMIN_SESSION_COOKIE` (`vrcell_admin_session`) with an HS256 JWT (12h expiry) set as `httpOnly`, `sameSite: lax`, `secure` only in production.
- The `requireAdminSession()` guard in `src/lib/admin-guard.ts` is correct — it verifies the session and checks RBAC permissions.
- `super_admin` role bypasses permission checks (`session.roleSlug !== "super_admin"`), which is intentional.

### RBAC Gaps

The `requireAdminSession()` guard is **inconsistently applied**:

| Route | Write Operations | Guard Applied |
|---|---|---|
| `GET /api/admin/products` | — | ✗ (read, acceptable) |
| `POST /api/admin/products` | Create product | ✗ **Missing** |
| `GET /api/admin/orders` | — | ✗ (read, acceptable) |
| `PATCH /api/admin/orders` | Update order status | ✗ **Missing** |
| `POST /api/admin/brands` | Create brand | ✗ **Missing** |
| `POST /api/admin/categories` | Create category | ✗ **Missing** |
| `GET /api/admin/customers` | — | ✗ (read, acceptable) |
| `PATCH /api/admin/pricing` | Update prices | ✗ **Missing** |
| `GET /api/admin/reports` | — | ✗ (read, acceptable) |
| `GET /api/admin/dashboard` | — | ✗ (read, acceptable) |

The middleware (`src/middleware.ts`) does protect all `/api/admin/*` routes from unauthenticated access (redirects to login or returns 401). The missing guards above are therefore a **privilege escalation risk within the admin panel** — any authenticated admin, regardless of role, can create products, change order statuses, or update prices without having the corresponding permission.

---

## 5. Code Quality

### Strengths

- Zod schemas are defined in lib files and reused across routes and tests — no inline ad-hoc validation.
- Business logic is correctly separated into `src/lib/` modules (`checkout.ts`, `inventory.ts`, `orders.ts`, `payments.ts`, `pricing.ts`) rather than embedded in route handlers.
- `computeCheckoutTotals`, `resolveServerUnitPrice`, `validateStockAdjustment`, and `canTransitionOrderStatus` are pure functions with deterministic behaviour, making them fully testable without DB mocks.
- `filterWholesalePriceForCustomer` enforces the wholesale price secrecy rule at the serialisation boundary — it is called in every product-listing route.
- The `Prisma.$transaction` pattern is applied correctly in all multi-step mutations (checkout, B2B review, customer suspension, inventory adjustment, webhook processing).
- TypeScript is used throughout with no `any` escape hatches in core business logic.

### Concerns

**Inconsistent error response field names** — some routes return `{ error: ... }`, others return `{ message: ... }` (e.g., `login/route.ts` and `otp/verify/route.ts` use `message` for 401/403 responses while most routes use `error`). Mobile clients must handle both keys.

**Hard-coded pagination limits** — `take: 100`, `take: 150`, `take: 60` are scattered across routes without cursor-based or offset pagination. The admin orders list is capped at 100 orders; in production with thousands of orders, this silently drops data.

**`generateOrderNumber()` collision risk** — `VR-YYMMDD-{4 random digits}` produces 9,000 possible order numbers per day. With more than a few hundred daily orders the probability of a collision is non-trivial. The `orderNumber` field has `@unique` so collisions will cause a 500 error rather than corrupt data, but the generation function should use a DB sequence or include more entropy.

**`cart` route uses `compatibility: item.product.brand.name`** — in `mobile/cart/route.ts` the `compatibility` field is set to the brand name rather than the actual `ProductCompatibility` data. This is a copy-paste shortcut that produces incorrect compatibility labels in the cart.

**`dashboard/route.ts` loads all orders** — `prisma.order.findMany({ select: { totalAmount, status, paymentStatus } })` with no `take` limit fetches every order to compute revenue. With 50,000+ orders this will be slow and memory-intensive.

**`reports/route.ts` loads all orders** — same pattern, unbounded fetch.

**`products/import/route.ts` runs N sequential transactions** — each row in a bulk import triggers a separate `prisma.$transaction`. For a 500-row import this is 500 round-trips. The route should batch inserts or use `createMany`.

**Dead/stub routes:**
- `GET /api/admin/auth/me` exists but was not read — verify it is guarded.
- `GET /api/admin/auth/logout` exists — verify it clears the cookie.
- `GET /api/mobile/notifications` exists — not read; likely functional but not verified.

---

## 6. Security Concerns

### Critical

**Unauthenticated password reset** (`/api/auth/forgot-password`) — the endpoint accepts `identifier` + `newPassword` and updates the password directly with no identity proof. There is no OTP step, no email token, no rate limit. Any actor who knows a user's email or phone number can reset their password. This is a P0 security vulnerability.

```ts
// forgot-password/route.ts — current behaviour
if (customer && parsed.data.newPassword) {
  const passwordHash = await hashPassword(parsed.data.newPassword);
  await prisma.customer.update({ ... data: { passwordHash } });
}
```

**OTP uses `Math.random()`** (`src/lib/otp.ts`) — `Math.random()` is not cryptographically secure and is predictable in some Node.js environments. Replace with:
```ts
crypto.randomInt(100000, 999999).toString()
```

### High

**Missing RBAC guards on admin write routes** (see §4) — any authenticated admin can create products, update order statuses, and change prices regardless of their assigned role.

**No rate limiting** — all authentication endpoints (`/api/auth/login`, `/api/auth/otp/send`, `/api/auth/otp/verify`, `/api/admin/auth/login`) have no request rate limiting. Brute-force and OTP enumeration attacks are possible. Rate limiting middleware (e.g., via Next.js middleware checking IP, or an upstream reverse proxy) should be added.

**No refresh token revocation** — compromised refresh tokens (30-day validity) cannot be invalidated without rotating the global `JWT_REFRESH_SECRET`.

**Webhook signature bypass in non-production** (`webhook/route.ts`):
```ts
const signatureValid = secret
  ? verifyCashfreeWebhookSignature(...)
  : process.env.NODE_ENV !== "production";
```
If `CASHFREE_WEBHOOK_SECRET` is left empty in a staging environment with `NODE_ENV=development`, all webhooks are accepted without signature verification, including forged payment success events that would confirm orders and reduce stock.

### Medium

**Admin cookie is `sameSite: lax`** — `lax` allows the cookie to be sent on top-level cross-site navigations (e.g., a link click from an attacker's page). `sameSite: strict` is safer for an admin panel.

**No CORS configuration** — there is no explicit CORS policy in `next.config.ts` or middleware. Next.js defaults allow same-origin only for API routes, but the mobile app calls these routes cross-origin. The absence of explicit CORS headers means the browser-side client (if any) may fail and also means the CORS policy has not been consciously defined.

**`fileUrl` in B2B documents defaults to a predictable path** (`/uploads/b2b/{appId}/{fileName}`):
```ts
fileUrl: doc.fileUrl ?? `/uploads/b2b/${app.id}/${doc.fileName}`,
```
No actual file upload handling is implemented — Cloudinary integration is listed in the architecture but not present in any route. Document files are referenced by URL only; a client can supply any URL.

**Secrets in `auth-security.ts` have hardcoded dev fallbacks** that are 36 characters with low entropy:
```ts
"dev-only-vrcell-access-secret-32chars"
```
These are acceptable for development but must never reach production. The `getSecretKey` function does throw in production if the env var is missing (`length >= 16` check), so this is mitigated — but the check allows a 16-character secret in production, which is below HMAC-SHA256 recommended minimums (256 bits = 32 bytes).

**OTP reuse** — a valid OTP JWT can be replayed within the 10-minute window. The token is not invalidated server-side after first use because there is no server-side state. A one-time-use guarantee requires either server-side storage or rotating the signing key per challenge.

**Input sanitisation on `specifications` (JSON) and `shippingAddress` (JSON)** — these fields accept arbitrary JSON objects without schema validation. While Prisma parameterises these safely (no SQL injection risk), malformed or oversized payloads are not rejected.

### Low

**`devOtp` leak via OTP send endpoint** — returning the OTP in the response body in development is a convenient debugging aid but should be guarded by a feature flag, not `NODE_ENV`, to prevent accidental exposure in staging.

**No `Content-Type: application/json` validation** — routes call `request.json()` without catching the JSON parse error that fires when a client sends an empty or malformed body. If `request.json()` throws (e.g., empty body), the outer `try/catch` returns a generic 500 instead of a 400.

---

## 7. Performance Considerations

### N+1 Query Risks

The checkout route's stock reservation loop iterates `resolvedItems` and calls `tx.inventory.update()` and `tx.stockMovement.create()` per item inside a transaction:
```ts
for (const item of resolvedItems) {
  await tx.inventory.update(...)
  await tx.stockMovement.create(...)
}
```
For a 20-item cart this is 40 sequential DB calls inside one transaction. For typical cart sizes (2–5 items) this is acceptable, but it should be noted as a scalability limit.

Similarly, `products/import/route.ts` iterates rows with sequential `findUnique` + `$transaction` per row — this is an O(N) round-trip pattern where a single batch upsert would do.

### Unbounded Queries

| Route | Query | Risk |
|---|---|---|
| `GET /api/admin/dashboard` | `prisma.order.findMany()` (no limit) | Full table scan on `Order` |
| `GET /api/admin/reports` | `prisma.order.findMany()` (no limit) | Full table scan on `Order` |
| `GET /api/admin/inventory` | `prisma.inventory.findMany({ take: 150 })` + `stockMovement.findMany({ take: 50 })` | Soft limit, acceptable for now |
| `GET /api/admin/orders` | `take: 100` hard cap | Silently drops orders beyond 100 |
| `GET /api/admin/products` | `take: 150` hard cap | Silently drops products beyond 150 |

### Missing Caching

There is no HTTP caching (`Cache-Control` headers), no in-memory cache, and no CDN layer documented. The home feed (`/api/mobile/home`) queries banners, categories, brands, and 24 products on every request. These are low-churn datasets that would benefit from short-lived server-side caching (e.g., Next.js `unstable_cache` or `revalidate`).

### Prisma Connection Pool

The `Pool` from `pg` is created with default settings (10 connections). No `max`, `idleTimeoutMillis`, or `connectionTimeoutMillis` are configured. Under load spikes this can exhaust the pool.

---

## 8. Missing Features & Gaps

### Incomplete Implementations

| Feature | Status |
|---|---|
| Cloudinary integration | Documented in architecture, `CLOUDINARY_*` env vars in `.env.example`, but no upload route or SDK usage exists anywhere in the codebase. Product images and B2B documents reference URLs but have no upload mechanism. |
| FCM push notifications | `FIREBASE_*` env vars present, `NotificationType` enum defined, `Notification` model in schema, but no Firebase Admin SDK usage exists. No notifications are sent on order confirmation, payment, or B2B review. |
| Email on forgot-password | The forgot-password route silently updates the password with no email/SMS proof-of-identity. No email service (SendGrid, SES, etc.) is integrated. |
| OTP SMS delivery | `generateSixDigitOtp` creates the OTP and `signOtpChallenge` creates the token, but no SMS provider (Twilio, MSG91, etc.) sends the OTP to the user. The OTP is only returned in the `devOtp` field in non-production. |
| Product image management | `ProductImage` model exists with `isPrimary`, `sortOrder`, and `altText`, but no route creates or retrieves product images. |
| Customer-specific price creation | `CustomerSpecificPrice` model and admin GET endpoint exist, but no POST route to create a price override from the admin panel. |
| Admin user management | No routes to list, create, update, or deactivate admin users — seed only creates the super admin. |
| Banner management API | `BannersView` admin UI page exists; `Banner` model exists; home feed reads banners — but no admin API route creates or manages banners. |
| Audit log pagination | `AuditLog` model and UI page exist; the reports route returns 25 logs but no dedicated paginated endpoint exists. |
| Return/refund processing | `OrderStatus.RETURNED` and `PaymentStatus.REFUNDED` are defined; `returns/route.ts` lists returned orders, but no route initiates a refund via Cashfree or processes the financial reversal. |
| Coupon editing | Coupons can be created and soft-deleted but not updated (no PATCH/PUT on the promotions route). |
| `Coupon.usedCount` increment | The checkout route applies coupons but never increments `usedCount` or checks `usageLimit`. |
| `Coupon.startsAt` / `expiresAt` check | Coupon date range fields exist on the model but checkout only checks `isActive`. An expired coupon with `isActive: true` will still be applied. |

### UI Pages Without Backend Routes

Comparing admin UI pages under `src/app/` against API routes:

| UI Page | API Route |
|---|---|
| `/audit-logs` | No dedicated `/api/admin/audit-logs` route |
| `/banners` | No `/api/admin/banners` route |
| `/warehouse` | No `/api/admin/warehouse` route (separate from `/api/admin/inventory`) |
| `/profile` (admin) | `/api/admin/auth/me` exists — likely covers this |

---

## 9. Dependencies

### Admin (`apps/admin`)

| Package | Version | Notes |
|---|---|---|
| `next` | 16.5.0 | Very recent (released ~2025); cutting-edge, may have fewer community resources |
| `@prisma/client` / `prisma` | 7.10.1 | Major version 7 is recent; `@prisma/adapter-pg` driver adapter pattern is production-ready |
| `jose` | 6.2.19 | Current; replaces the deprecated `jsonwebtoken` package correctly |
| `bcryptjs` | 3.0.3 | Current; pure-JS bcrypt with no native bindings (simpler deployment) |
| `zod` | 4.6.7 | Major version 4; note that many ecosystem libraries still target Zod 3 |
| `react` / `react-dom` | 19.3.1 | React 19; stable but very new |
| `pg` | 8.23.1 | Current |
| `lucide-react` | 1.86.0 | Current |

**Notable absences:** no `helmet`, no rate-limiting library, no email provider SDK, no Firebase Admin SDK, no Cloudinary SDK, no Sentry or error monitoring.

### Mobile (`apps/mobile`)

| Package | Version | Notes |
|---|---|---|
| `expo` | ~58.1.1 | SDK 58; current |
| `react-native` | 0.88.1 | Matches SDK 58 |
| `@tanstack/react-query` | ^5.108.4 | Current v5 |
| `zustand` | ^5.1.0 | Current v5 |
| `expo-secure-store` | ^58.0.3 | Correct SDK-matched version for token storage |
| `react-native-safe-area-context` | ^5.11.1 | Current |

**Missing:** no navigation library (`expo-router` or `react-navigation`) is listed in `package.json`. The AGENTS.md requires Expo Router but it is absent from dependencies — the mobile app has screens in `src/screens/` but no `src/app/` routing directory, suggesting Expo Router has not been set up yet. Navigation is currently undefined.

**`typescript` in mobile devDependencies is `~6.0.3`** — TypeScript 6 is a major version jump; verify compatibility with Expo 58's toolchain.

### Shared (`packages/shared`)

No external dependencies — only TypeScript type definitions and constants. This is correct.

---

## 10. Overall Health Summary

### Strengths

1. **Sound business logic foundation** — price resolution, inventory transactions, order state machine, and B2B workflow are all implemented correctly and are tested.
2. **Zod validation everywhere** — every public endpoint validates input with Zod before touching the DB, preventing injection of malformed data.
3. **Prisma transactions for all multi-step mutations** — no partial state updates; overselling is prevented at the DB level.
4. **Webhook signature verification with timing-safe comparison** — `crypto.timingSafeEqual` is used correctly in `payments.ts`.
5. **Wholesale price secrecy** — `filterWholesalePriceForCustomer` is applied at every serialisation boundary; B2C customers never receive wholesale prices.
6. **RBAC seed** — 20 fine-grained permissions, 5 roles, and a super admin are seeded idempotently.
7. **Test coverage for core logic** — auth, checkout totals, inventory guards, pricing, B2B review, and dashboard helpers are all unit-tested.

### Weaknesses

1. **No identity verification on password reset** — P0 security issue.
2. **Missing RBAC guards on admin write routes** — privilege escalation within the admin panel.
3. **No SMS, email, or push notification integration** — several user-facing flows are silent (OTP not delivered, order confirmed without notification).
4. **No Cloudinary integration** — product images and B2B documents cannot actually be uploaded.
5. **Unbounded DB queries in dashboard/reports** — will degrade linearly with order volume.
6. **Support module uses a JSON blob** — will not scale beyond a few hundred tickets.
7. **Coupon `usedCount` / date range not enforced at checkout** — coupons can be used unlimited times and past their expiry.
8. **Mobile app has no navigation library installed** — the app is not navigable as shipped.

### Recommended Priorities

| Priority | Action |
|---|---|
| P0 | Fix `forgot-password` to require OTP verification before updating the password |
| P0 | Add `requireAdminSession()` guards to all admin write routes (`POST /products`, `PATCH /orders`, `POST /brands`, `POST /categories`, `PATCH /pricing`) |
| P1 | Integrate an SMS provider (MSG91 or Twilio) for OTP delivery |
| P1 | Integrate Firebase Admin SDK for order/payment push notifications |
| P1 | Integrate Cloudinary SDK for product image and B2B document upload |
| P1 | Replace `Math.random()` in OTP generation with `crypto.randomInt()` |
| P1 | Add rate limiting to auth endpoints (at minimum `/api/auth/login`, `/api/auth/otp/send`) |
| P2 | Add database indexes on `Order.customerId`, `Order.status`, `Notification.customerId`, `StockMovement.createdAt`, `AuditLog.createdAt`, `B2BApplication.status` |
| P2 | Replace unbounded `findMany()` in dashboard and reports with aggregation queries or time-windowed scans |
| P2 | Enforce coupon `expiresAt`, `startsAt`, and `usageLimit` in the checkout route; increment `usedCount` on successful application |
| P2 | Add missing API routes: `/api/admin/banners`, `/api/admin/admin-users`, `/api/admin/audit-logs`, `GET /api/orders/[id]` (customer), `PATCH /api/mobile/profile`, customer-specific price creation |
| P2 | Install and configure `expo-router` in the mobile app |
| P3 | Move support tickets out of `AppSetting` into a dedicated `SupportTicket` DB table |
| P3 | Implement refresh token rotation or server-side token revocation |
| P3 | Add `@@index` for `Coupon.applicableTo` and change it to a DB-level enum constraint |
| P3 | Add cursor-based or offset pagination to all list endpoints |
| P3 | Configure `pg.Pool` with explicit `max`, `idleTimeoutMillis`, and `connectionTimeoutMillis` |
