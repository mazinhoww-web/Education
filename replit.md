# Lista Escolar - School Materials Platform

## Overview

Lista Escolar is a Brazilian school materials management platform that helps parents find and organize school supply lists by school and grade level. Users can search for schools by postal code (CEP), view material lists organized by grade, track prices, and access affiliate purchase links. The platform includes an admin interface for managing schools and materials, along with analytics for tracking purchases and shares.

**Architecture Philosophy**: Built as a functional MVP with architecture prepared to evolve into a complete B2C/B2B/B2B2C educational demand intelligence and purchasing infrastructure platform.

## User Preferences

Preferred communication style: Simple, everyday language (Portuguese).

## CSV Import

The platform is designed to import school data from CSV files using `tsx server/seed.ts import path/to/schools.csv`. CSV columns can use English or Portuguese names (name/nome, city/cidade, etc). The seed script includes automatic slug generation, CEP cleaning, and batch importing with conflict handling.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom CSS variables for theming
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful JSON API under `/api/*` routes
- **Development Mode**: Vite middleware for HMR during development
- **Production Mode**: Static file serving from built assets

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with type-safe schema definitions
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit for schema push (`npm run db:push`)
- **Validation**: Zod schemas generated from Drizzle schema via drizzle-zod

### Key Data Entities
- **Schools**: Educational institutions with location data (CEP, address, city, state)
- **Grades**: Education levels from Infantil through Ensino Médio
- **Material Categories**: Organization for school supplies
- **Material Lists**: Year-specific versioned lists linking schools and grades (supports version history)
- **Material Items**: Individual supplies with pricing, affiliate links, and substitution support
- **Internal Events**: Unified event tracking (search, school_view, buy_click, share, cart_add, cart_remove, checkout_start)
- **Substitution Rules**: Rules for item substitution by category with price limits and brand constraints

### Frontend Hooks
- **useEventTracker**: Track user events (trackSearch, trackSchoolView, trackBuyClick, trackShare, trackCartAdd, trackCartRemove, trackCheckoutStart)
- **useCart**: Shopping cart with localStorage persistence (add, remove, updateQuantity, clear, getCheckoutData)

### API Endpoints
- `POST /api/events/internal` - Track internal events with validated types
- `POST /api/materials/:schoolId/:gradeId/:year/new-version` - Create new list version (clones items)
- `GET /api/materials/:schoolId/:gradeId/:year/history` - Get version history
- `GET /api/items/:id/substitutes` - Get substitute items based on category/rules

### School Portal (B2B)
- `/portal` - Protected area for schools to manage their lists
- `GET /api/portal/school` - Get current user's school data
- `GET /api/portal/lists` - Get school's material lists
- `PATCH /api/portal/lists/:listId/official` - Toggle official status
- Authentication via Replit Auth (Google, GitHub, email)
- Users linked to schools via `school_users` table with roles (admin, editor, viewer)

### Official Lists
- Lists can be marked as "official" by school admins/editors
- Badge "Lista Oficial" displayed on public school page
- Only authenticated school users can mark lists as official

### Analytics & Aggregations
- `GET /api/analytics/top-items-by-school` - Top clicked items aggregated by school
- `GET /api/analytics/top-items-by-region` - Top clicked items aggregated by state/city
- `GET /api/analytics/grade-engagement` - Engagement metrics by grade (total events, buy clicks, cart adds, shares)
- `GET /api/brands/dashboard` - Aggregated demand dashboard for brands (no personal data)

### Brands Dashboard (/marcas)
- Public read-only dashboard showing aggregated demand intelligence
- Total demand (buy clicks + cart adds)
- Demand by state and education level
- Top categories and most requested items
- No personal data exposed - only aggregate metrics

### Project Structure
```
├── client/           # React frontend application
│   ├── src/
│   │   ├── components/ui/  # shadcn/ui components
│   │   ├── pages/          # Route components
│   │   ├── hooks/          # Custom React hooks
│   │   └── lib/            # Utilities and query client
├── server/           # Express backend
│   ├── index.ts      # Server entry point
│   ├── routes.ts     # API route definitions
│   ├── storage.ts    # Database access layer
│   └── vite.ts       # Dev server integration
├── shared/           # Shared code between client/server
│   └── schema.ts     # Drizzle database schema
└── migrations/       # Database migrations
```

### Build Process
- Development: `npm run dev` runs Express with Vite middleware
- Production build: Custom esbuild script bundles server, Vite builds client
- Server bundles common dependencies for faster cold starts

## External Dependencies

### Database
- **PostgreSQL**: Primary database accessed via `DATABASE_URL` environment variable
- **connect-pg-simple**: Session storage for Express sessions

### UI Framework
- **Radix UI**: Accessible primitive components (dialogs, dropdowns, forms, etc.)
- **Lucide React**: Icon library
- **Embla Carousel**: Carousel functionality
- **react-day-picker**: Date picker component
- **cmdk**: Command palette component
- **vaul**: Drawer component

### Data Processing
- **csv-parse**: CSV file parsing for data import
- **date-fns**: Date manipulation utilities

### Form Handling
- **react-hook-form**: Form state management
- **@hookform/resolvers**: Zod resolver for form validation

### Development Tools
- **Replit Vite plugins**: Development banner, cartographer, runtime error overlay
- **Custom meta images plugin**: OpenGraph image URL management for deployments