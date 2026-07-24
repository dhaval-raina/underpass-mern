# Underpass MERN

Smart underpass barrier monitoring & control system — migrated from Laravel to MERN stack. Manages real-time IoT data for flood barriers, water levels, LiDAR sensors, and cameras across multiple underpass locations with zone/ward organization, role-based access, OTA firmware updates, MAC binding, and RTSP video streaming.

## Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16 + React 19 + TypeScript |
| **Backend** | Express.js + TypeScript |
| **Database** | MySQL (Prisma ORM) |
| **UI** | Tailwind CSS v4 + shadcn/ui (base-nova) |
| **State** | TanStack Query + TanStack Table |
| **Auth** | JWT + bcryptjs + Supabase JWKS |
| **Charts** | Recharts |
| **Maps** | Leaflet + React-Leaflet |
| **Video** | hls.js |
| **Forms** | Zod validation |
| **Icons** | Lucide React |
| **Animations** | Framer Motion |
| **Logging** | Pino |
| **Scheduling** | node-cron |
| **Testing** | Vitest + Supertest + Testing Library |

## Getting Started

```bash
# Install dependencies
npm run install:all

# Start both frontend and backend
npm run dev
```

Backend runs on `http://localhost:4000`  
Frontend runs on `http://localhost:3000`

### Setup

1. Configure `backend/.env` (DB connection, JWT secret, Supabase JWKS URL)
2. Configure `frontend/.env.local` (NEXT_PUBLIC_API_URL, Supabase keys)
3. Run database migrations: `cd backend && npx prisma migrate dev`
4. Seed data (optional): `cd backend && npm run seed`

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start both servers concurrently |
| `npm run dev:backend` | Backend dev server (tsx watch) |
| `npm run dev:frontend` | Frontend dev server (next dev) |
| `npm run build` | Build both (tsc + next build) |
| `npm run install:all` | Install deps in both packages |

### Backend

| Script | Description |
|---|---|
| `npm run dev` | Dev server with hot-reload |
| `npm run build` | TypeScript compile |
| `npm run start` | Production start |
| `npm run seed` | Seed database |
| `npm run test` | Run tests |
| `npm run test:watch` | Watch mode |

### Frontend

| Script | Description |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Production start |
| `npm run lint` | ESLint |
| `npm run test` | Run tests |
| `npm run test:watch` | Watch mode |

## Structure

```
underpass-mern/
├── backend/                  # Express + Prisma API
│   ├── prisma/
│   │   └── schema.prisma     # MySQL schema (7 models)
│   ├── public/
│   │   ├── ota/              # OTA firmware uploads
│   │   ├── streams/          # HLS video segments
│   │   └── uploads/          # File uploads
│   ├── openapi.yaml          # OpenAPI 3.1 spec (all endpoints)
│   ├── DOCUMENTATION.md      # Coverage report
│   └── src/
│       ├── index.ts          # App entry, routes, cron, rate limiting
│       ├── seed.ts           # DB seed
│       ├── config/           # DB (Prisma client), env config
│       ├── constants/        # Barrier status maps, thresholds
│       ├── middleware/       # JWT auth, error handler, API key, validation
│       ├── routes/           # 11 route files
│       ├── services/         # Barrier logic, cron status checker, IoT update
│       ├── utils/            # Async handler, errors, logger, response
│       └── __tests__/        # Integration tests
├── frontend/                 # Next.js 16 App Router
│   └── src/
│       ├── app/
│       │   ├── layout.tsx    # Root layout (Inter font, Providers)
│       │   ├── providers.tsx # Theme + QueryClient + Auth + Toaster
│       │   ├── globals.css   # Tailwind v4 + shadcn theme vars
│       │   ├── auth/         # Login page
│       │   └── (dashboard)/  # Auth pages (layout, stats, CRUD, map, etc.)
│       ├── components/
│       │   ├── ui/           # shadcn primitives (badge, button, card, table, etc.)
│       │   ├── layout/       # Sidebar, breadcrumbs
│       │   ├── charts/       # History chart, water level gauge
│       │   ├── tables/       # Data table, underpass columns
│       │   ├── map/          # Leaflet map components
│       │   └── video/        # HLS video player
│       ├── hooks/            # TanStack Query hooks (40+ queries/mutations)
│       ├── lib/              # API client (Axios), auth context, utils
│       ├── types/            # TypeScript interfaces
│       └── __tests__/        # Component/unit tests
```

## UI Configuration

The frontend uses **shadcn/ui (base-nova)** with Tailwind CSS v4 and CSS variables for theming.

### Theme

- **CSS Variables** in `globals.css` using `oklch` color space
- **Dark mode** via `.dark` class toggled by `next-themes`
- **Base color:** Neutral
- **System font:** Inter (from `next/font/google`)

### Component Library

Configured via `components.json`:
```json
{
  "style": "base-nova",
  "rsc": true,
  "tailwind": {
    "config": "",
    "css": "src/app/globals.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "hooks": "@/hooks",
    "lib": "@/lib",
    "ui": "@/components/ui"
  }
}
```

### Core Libraries

| Package | Purpose |
|---|---|
| `tailwind-merge` + `clsx` | Class merging via `cn()` utility |
| `tw-animate-css` | Tailwind animation plugin |
| `framer-motion` | React animations |
| `lucide-react` | Icons |
| `sonner` | Toast notifications |
| `@base-ui/react` | Accessible UI primitives |
| `class-variance-authority` | Component variants |

### Adding shadcn Components

```bash
cd frontend
npx shadcn@latest add button card table dialog form
```

## API Reference

A complete **OpenAPI 3.1** specification is available at [`backend/openapi.yaml`](backend/openapi.yaml).

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/register` | - | Register new user |
| POST | `/api/login` | - | Login |
| GET | `/api/me` | JWT | Current user |
| GET | `/api/logout` | JWT | Logout |

### Profile
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/profile` | JWT | Get profile |
| PUT | `/api/profile` | JWT | Update profile |
| POST | `/api/profile/avatar` | JWT | Upload avatar |
| POST | `/api/profile/change-password` | JWT | Change password |

### Underpasses
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/underpasses` | JWT | List all |
| GET | `/api/underpasses/:id` | JWT | Get one |
| POST | `/api/underpasses` | JWT+SA | Create |
| PUT | `/api/underpasses/:id` | JWT+SA | Update |
| DELETE | `/api/underpasses/:id` | JWT+SA | Soft delete |
| GET | `/api/underpasses/:id/history` | JWT | History (paginated) |
| GET | `/api/underpasses/:id/chart-data` | JWT | Chart data (resampled) |
| GET | `/api/underpasses/error-history/list` | JWT | Error history |

### Zones
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/zones` | JWT | List zones |
| POST | `/api/zones` | JWT+SA | Create zone |
| PUT | `/api/zones/:id` | JWT+SA | Update zone |
| DELETE | `/api/zones/:id` | JWT+SA | Delete zone |

### Wards
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/wards` | JWT | List wards |
| GET | `/api/wards/by-zone/:zone_id` | JWT | By zone |
| POST | `/api/wards` | JWT+SA | Create ward |
| PUT | `/api/wards/:id` | JWT+SA | Update ward |
| DELETE | `/api/wards/:id` | JWT+SA | Delete ward |

### Users
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/users` | JWT | List users (paginated) |
| GET | `/api/users/underpass-list` | JWT | Underpass list for forms |
| GET | `/api/users/:id` | JWT | Get user |
| POST | `/api/users` | JWT+SA | Create user |
| PUT | `/api/users/:id` | JWT+SA | Update user |
| DELETE | `/api/users/:id` | JWT+SA | Soft delete |
| POST | `/api/users/:id/toggle-active` | JWT+SA | Toggle active |

### MAC Binding
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/mac-binding` | JWT+SA | List bindings |
| POST | `/api/mac-binding/bind` | JWT+SA | Bind MAC to underpasses |
| POST | `/api/mac-binding/remove` | JWT+SA | Remove binding |
| DELETE | `/api/mac-binding/macdevice/:id` | JWT+SA | Delete MAC device |

### OTA
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/ota` | JWT | List OTA data |
| POST | `/api/ota/upload` | JWT+SA | Upload firmware |
| POST | `/api/ota/reset/:id` | JWT+SA | Reset OTA status |
| POST | `/api/ota/calibrate` | JWT+SA | Set/reset calibration |
| POST | `/api/ota/lidar-calibrate` | JWT+SA | Set/reset LiDAR cal |

### Streaming
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/stream/start` | JWT | Start RTSP→HLS stream |
| POST | `/api/stream/heartbeat` | JWT | Keep-alive heartbeat |
| POST | `/api/stream/stop` | JWT | Stop stream |
| GET | `/api/stream/status/:underpassId/:cameraId` | JWT | Stream status |

### IoT Webhooks (Device → Server, no JWT)
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/update-underpass` | - | Legacy sensor update |
| POST | `/update-underpass-new` | - | MAC-based update |
| POST | `/update-underpass-new-v2` | X-API-Key | Secured update |
| POST | `/ota-status-update` | - | OTA firmware status |
| POST | `/calibrate-status-update` | - | Calibration status |
| POST | `/lidar-calibrate-status-update` | - | LiDAR cal status |
| POST | `/update-device-mac` | - | Register device MAC |

### Barrier Control (Device Polling, no JWT)
| Method | Path | Description |
|---|---|---|
| GET | `/get-barrier-status/:device_id` | Poll by device_id |
| GET | `/get-barrier-status-new/:mac_id` | Poll by mac_id |
| GET | `/get-manual-barrier-status/:mac_id` | Poll (read-only) |
| POST | `/clear-manual-barrier-status` | Acknowledge command |
| POST | `/change-barrier` | Admin trigger (JWT) |

## Domain Logic

### Barrier Status Flow
1. IoT device sends sensor data via webhook (water level, barrier status, camera)
2. Cron job (`* * * * *`) checks status thresholds and auto-closes barriers at danger levels
3. Admin can manually trigger barrier open/close via `POST /change-barrier`
4. Device polls `GET /get-barrier-status-new/:mac_id` for pending commands
5. Device acknowledges via `POST /clear-manual-barrier-status`

### Roles
- **SuperAdmin** — Full system access, user management
- **Admin** — Underpass CRUD, barrier control, dashboard access

## Database Models (Prisma + MySQL)

- `User` — Auth & profiles (with wallet/system fields)
- `Underpass` — Underpass locations with sensors, barriers, camera
- `UnderpassHistory` — Time-series sensor readings
- `BarrierManualControl` — Pending barrier commands
- `Zones` / `Ward` — Geographic organization
- `Camera` — RTSP camera configs
- `Macdevice` — IoT device MAC bindings

## Environment Variables

### Backend (`backend/.env`)
```
DATABASE_URL=mysql://root:@localhost:3306/mobile_underpass
JWT_SECRET=your-secret
SUPABASE_JWKS_URL=https://your-project.supabase.co/.well-known/jwks.json
SUPABASE_ISSUER=https://your-project.supabase.co/auth/v1
STRIPE_SECRET_KEY=sk-...  (to be removed)
```

### Frontend (`frontend/.env.local`)
```
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```
