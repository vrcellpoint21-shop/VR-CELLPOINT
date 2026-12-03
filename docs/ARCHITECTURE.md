# VRCELL POINT – System Architecture

## 1. Overview
VRCELL POINT is a B2C + B2B Mobile Spare Parts E-Commerce Platform consisting of:
- **Admin Panel & Backend API (`apps/admin`)**: Next.js (App Router, TypeScript, Tailwind CSS, shadcn/ui) + Next.js API Route Handlers + PostgreSQL + Prisma ORM.
- **Customer Mobile Application (`apps/mobile`)**: React Native + Expo + TypeScript + Zustand + TanStack Query.
- **Shared Contracts (`packages/shared`)**: Shared domain constants, enums, and brand tokens.

## 2. Folder Structure
```text
vrcell-point/
├── apps/
│   ├── admin/          # Next.js App Router (Admin UI + REST API Route Handlers + Prisma)
│   └── mobile/         # React Native + Expo Android/iOS customer application
├── packages/
│   └── shared/         # Shared TypeScript constants, types, and brand tokens
├── docs/               # Architecture, ERD, API, and deployment documentation
├── .env.example        # Environment variable template
└── package.json        # Root workspace scripts
```

## 3. Core Architectural Rules
1. **Single Backend**: All business logic, pricing resolution, inventory reservation, payment verification, and RBAC live in `apps/admin/src/app/api/**` (Next.js API Route Handlers).
2. **Database**: PostgreSQL 17 with Prisma ORM. No SQLite, no MongoDB, no separate Express server.
3. **B2C vs B2B Security**:
   - Wholesale prices are never returned to unapproved customers.
   - Pricing resolution order: Customer-specific override → Customer-group price → Standard B2C/B2B price.
   - Checkout blocks if no valid, non-expired price exists.
4. **Inventory Integrity**:
   - `availableStock = totalStock - reservedStock - unavailableStock` (damaged/held).
   - Stock reservations and deductions execute inside PostgreSQL transactions (`prisma.$transaction`) to prevent overselling.
5. **External Services**:
   - **Cloudinary**: Product images & B2B verification documents.
   - **Cashfree**: Online payments & server-verified webhooks.
   - **Firebase Cloud Messaging (FCM)**: Order & promotional push notifications.
