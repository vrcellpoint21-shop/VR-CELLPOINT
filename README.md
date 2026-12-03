# VRCELL POINT

Mobile Spare Parts E-Commerce Platform (B2C + B2B).

## Tech Stack
- **Mobile App**: React Native, Expo, TypeScript, Zustand, TanStack Query (`apps/mobile`)
- **Admin Panel & Backend API**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Next.js API Route Handlers (`apps/admin`)
- **Database**: PostgreSQL + Prisma ORM
- **External Integrations**: Cloudinary, Cashfree, Firebase Cloud Messaging

## Quick Start
1. Copy `.env.example` to `.env` (and `apps/admin/.env`) and configure PostgreSQL and service credentials.
2. Install dependencies in `apps/admin` and `apps/mobile`.
3. Run `npm run dev:admin` for the admin panel & API server.
4. Run `npm run dev:mobile` for the Expo mobile application.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for system architecture details.
