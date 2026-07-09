# Underpass MERN

Smart underpass barrier monitoring & control system migrated from Laravel to MERN.

## Stack

- **Frontend:** Next.js 16 + TypeScript + Shadcn UI + TanStack Query + TanStack Table
- **Backend:** Express.js + TypeScript + Mongoose
- **Database:** MongoDB

## Getting Started

```bash
# Install dependencies
npm run install:all

# Start both frontend and backend
npm run dev
```

Backend runs on `http://localhost:4000`  
Frontend runs on `http://localhost:3000`

## Structure

```
underpass-mern/
├── backend/           # Express API
│   └── src/
│       ├── config/    # DB, env config
│       ├── constants/ # BARRIER_STATUS_MAP, water level thresholds
│       ├── middleware/ # JWT auth, secure API token
│       ├── models/    # Mongoose schemas (underpasses, history, etc.)
│       ├── routes/    # auth, iot, barrier, underpasses
│       └── services/  # barrier status logic, status checker cron
├── frontend/          # Next.js app
│   └── src/
│       ├── app/       # App Router pages
│       ├── components/# Shadcn UI + custom components
│       ├── hooks/     # TanStack Query hooks
│       ├── lib/       # API client, auth context
│       └── types/     # TypeScript interfaces
```

## API Endpoints

### Auth
- `POST /api/register` - Register
- `POST /api/login` - Login
- `GET /api/me` - Get current user
- `GET /api/logout` - Logout

### Underpasses
- `GET /api/underpasses` - List all
- `GET /api/underpasses/:id` - Get one
- `POST /api/underpasses` - Create (SuperAdmin)
- `PUT /api/underpasses/:id` - Update
- `DELETE /api/underpasses/:id` - Soft delete
- `GET /api/underpasses/:id/history` - History with pagination

### IoT Webhooks (Device → Server)
- `POST /update-underpass` - Legacy
- `POST /update-underpass-new` - MAC-based
- `POST /update-underpass-new-v2` - Secure (X-API-Key header)
- `POST /ota-status-update` - OTA status
- `POST /calibrate-status-update` - Calibrate
- `POST /lidar-calibrate-status-update` - LiDAR calibrate
- `POST /update-device-mac` - MAC binding

### Barrier Control (Device Polling)
- `GET /get-barrier-status/:device_id` - Poll by device_id
- `GET /get-barrier-status-new/:mac_id` - Poll by mac_id
- `GET /get-manual-barrier-status/:mac_id` - Poll (null action)
- `POST /clear-manual-barrier-status` - Acknowledge command
- `POST /change-barrier` - Admin trigger (auth)

## Domain Logic

See `AGENTS.md` in the source Laravel repo for the complete domain reference.
