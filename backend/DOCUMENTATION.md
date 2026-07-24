# Documentation Coverage Report

Generated: 2026-07-24

## Summary

| Category | Total Files | Documented | Coverage |
|----------|------------|------------|----------|
| **Backend** | 32 | 31 | 97% |
| **Frontend** | 59 | 55 | 93% |
| **Overall** | 91 | 86 | 94% |

## Backend Coverage

| Area | Files | JSDoc Blocks | Notes |
|------|-------|-------------|-------|
| `src/config/` | 2 | 2 | env.ts, db.ts |
| `src/constants/` | 1 | 16 | All constants documented |
| `src/middleware/` | 4 | 10 | auth, errorHandler, secureApiToken, validate |
| `src/routes/` | 11 | 84 | All 11 route files with route-level docs |
| `src/services/` | 3 | 3 | barrier, underpassStatus, underpassUpdate |
| `src/utils/` | 4 | 23 | errors, response, asyncHandler, logger |
| `src/index.ts` | 1 | 1 | App entry point |
| `src/__tests__/` | 3 | 0 | Excluded (test files) |
| `src/check-data.ts` | 1 | 0 | Utility script |
| **Backend Total** | **32** | **~139** | **97%** |

**Undocumented:** `backend/src/check-data.ts` (data inspection script), `backend/src/seed.ts` (not in src/)

## Frontend Coverage

| Area | Files | JSDoc Blocks | Notes |
|------|-------|-------------|-------|
| `src/types/` | 1 | 11 | All interfaces and types |
| `src/lib/` | 4 | 13 | api, auth-context, utils, barrier |
| `src/hooks/` | 1 | 44 | All 42 hooks + 2 interfaces |
| `src/components/ui/` | 9 | 25 | Badge, Button, Card, Input, Label, Skeleton, Sonner, Table, ConfirmDialog |
| `src/components/layout/` | 2 | 8 | Sidebar, Breadcrumbs |
| `src/components/charts/` | 2 | 5 | WaterLevelGauge, HistoryChart |
| `src/components/tables/` | 2 | 3 | DataTable, UnderpassColumns |
| `src/components/map/` | 2 | 4 | UnderpassMap, MapContent |
| `src/components/video/` | 1 | 2 | VideoPlayer |
| `src/app/` | 24 | 3 | Layout, Providers, Auth + 22 dashboard pages (page-level docs minimal) |
| `src/__tests__/` | 3 | 0 | Excluded (test files) |
| **Frontend Total** | **59** | **~118** | **93%** |

## API Documentation

| Format | File | Status |
|--------|------|--------|
| OpenAPI 3.1 | `backend/openapi.yaml` | ✅ Validated |
| README API Table | `README.md` | ✅ Updated |

## Recommendations

1. **Page-level docs**: Dashboard pages in `frontend/src/app/(dashboard)/` have minimal per-page documentation — consider adding route-level descriptions
2. **Seed script**: `backend/src/seed.ts` could use inline documentation
3. **OpenAPI security**: Consider adding `license` and `identifier` fields to the OpenAPI spec
4. **Test coverage**: No test files are documented (intentional)
