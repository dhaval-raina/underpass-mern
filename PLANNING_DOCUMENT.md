# Epic Planning Document: Codebase Review — HLD & UI Improvement Suggestions

---

## 1. Epic Overview

**Purpose:** Review the existing Underpass MERN codebase and produce actionable recommendations for architecture (HLD), security, code quality, and UI/UX improvements.

**User Value:** A more maintainable, secure, and visually polished system with consistent APIs, proper error handling, input validation, and an intuitive dashboard experience.

**Scope (Included):**
- Backend: error handling, input validation, response standardization, security hardening, code cleanup
- Frontend: missing UI states, new pages (CRUD forms), dashboard enhancements, data visualization
- Infrastructure: testing strategy, consistent patterns documentation

**Scope (Excluded):**
- No database schema modifications to existing tables/columns
- No WebSocket/real-time (polling only)
- No Stripe/payment features (will be removed)
- No wallet_balance features (will be removed)

**Key Constraints:**
- No changes to existing DB columns/tables (new tables only if critical)
- Keep backward compatibility on all legacy IoT endpoints
- IoT devices use public HTTP — security must be additive without breaking existing devices

---

## 2. Epic Goals & Success Metrics

**Primary Goal:** Transform the codebase from a migrated Laravel-to-MERN prototype into a production-grade, maintainable application.

| Metric | Target |
|--------|--------|
| API consistency | 100% of endpoints use standardized response envelope |
| Input validation | 100% of routes with request body validation |
| Error handling | 0 raw error objects leaked to client |
| Test coverage | 70%+ branch coverage on critical paths (auth, barrier, underpass CRUD) |
| UI completeness | All loading/empty/error states handled |
| Dead code removed | Stripe, wallet_balance, empty directories |

---

## 3. Requirements Summary

### Functional Requirements
- Standardized API response format across all 23 endpoints
- Centralized error handling with custom AppError classes
- Zod-based request validation on all write routes
- Rate limiting on auth routes (login/register)
- Input sanitization on IoT write endpoints (no breaking existing devices)
- Remove Stripe references (env vars, Prisma field, unused code)
- Remove wallet_balance references (Prisma field, response payloads)
- Add underpass CRUD forms (Create/Edit pages)
- Add users management page (SuperAdmin only)
- Add water level gauge component
- Add history chart using Recharts (already installed)
- Add search/filter to dashboard table
- Add confirmation dialog for barrier control
- Add breadcrumb navigation
- Persist sidebar collapse state
- Add dark mode toggle in header

### Non-Functional Requirements
- Polling interval for dashboard auto-refresh: 30 seconds (configurable)
- All API responses return within 500ms p95
- Error messages must never expose stack traces in production
- Frontend must handle 401, 403, 404, 500 gracefully

### Edge Cases
- IoT device sends malformed JSON — log but don't crash
- Underpass with no slaves — hide Dual Barriers card
- User with expired token on page load — redirect to /auth
- History endpoint with invalid date range — return empty result
- Barrier command for offline underpass — notify user
- Mobile responsiveness on dashboard grid

---

## 4. Risk Assessment

| Change | Scope | Dependencies | Risk | Rationale |
|--------|-------|-------------|------|-----------|
| Centralized error handler | 15+ route files | New middleware file | **Low** | Mechanical refactor, no logic change |
| Zod input validation | 10+ route handlers | New middleware + schemas | **Low** | Additive, existing behavior unchanged |
| API response standardization | All 23 endpoints | Frontend API consumer updates | **Medium** | Must coordinate frontend changes |
| Rate limiting on auth | 2 routes | New package | **Low** | Additive, no breaking change |
| Remove Stripe/wallet_balance | Schema + routes + types | No DB migration needed | **Low** | Backend + frontend coordinated removal |
| IoT security hardening | 7 endpoints | New auth middleware optional | **Medium** | Must NOT break existing devices in field |
| Create/Edit underpass forms | 2 new pages + components | Existing hooks can be reused | **Medium** | First form implementation in codebase |
| Users management page | New page + API endpoints | Needs new backend routes | **Medium** | Requires new SuperAdmin endpoints |
| Recharts chart integration | 2 new components | Recharts already installed | **Low** | Library is a dependency already |
| Search/filter on table | DataTable enhancement | No backend changes | **Low** | Client-side filtering only |
| Confirmation dialogs | New shared component | None | **Low** | Reusable pattern |
| Dashboard auto-refresh | Hook enhancement | Polling interval config | **Low** | TanStack Query refetchInterval |
| Mobile responsive audit | Layout + grid CSS | None | **Low** | CSS-only changes |

---

## 5. Current Architecture Issues & Fixes

### 5.1 Backend Issues

#### C1: No Input Validation
**Files:** `routes/auth.ts`, `routes/underpasses.ts`, `routes/iot.ts`, `routes/barrier.ts`
**Fix:** Create `middleware/validate.ts` using Zod. Define per-route schemas.
```typescript
// middleware/validate.ts
import { ZodSchema } from 'zod';
export function validate(schema: ZodSchema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: result.error.flatten() });
    }
    req.body = result.data;
    next();
  };
}
```

#### C2: Error Objects Leaked to Client
**Files:** All route files (every catch block sends raw `error`)
**Fix:** Create `utils/errors.ts` + `middleware/errorHandler.ts`
```typescript
// utils/errors.ts
export class AppError extends Error {
  constructor(public statusCode: number, message: string) { super(message); }
}

// middleware/errorHandler.ts
export function errorHandler(err, req, res, next) {
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}
```
Then create `utils/asyncHandler.ts` to wrap all async routes:
```typescript
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
```

#### C3: Unauthenticated IoT Endpoints (10 of 23 endpoints unprotected)
**Files:** `routes/iot.ts` (6 of 7 routes have no auth), `routes/barrier.ts` (5 of 5 routes — 4 have no auth)
**Constraint:** Cannot break existing IoT devices in field.
**Strategy:**
1. Add opt-in `X-API-Key` support to legacy endpoints without making it required
2. Log requests without API key for monitoring
3. Future: require API key after device firmware updates

#### C4: No Centralized Error Handler
**File:** `src/index.ts`
**Fix:** Add after all routes:
```typescript
app.use(errorHandler);
```

#### C5: Inconsistent API Response Format (5+ patterns)
**Patterns found:**
- `{ data: [...] }` — underpasses list
- `{ data: {...}, message: "..." }` — create/update
- `{ success: true }` — IoT endpoints
- `{ message: "..." }` — auth errors
- `{ error: "...", details: {...} }` — barrier errors
- `{ status: "ok", timestamp }` — health

**Fix:** Create `utils/response.ts`:
```typescript
export function success(res, data, message?, pagination?) { ... }
export function created(res, data, message?) { ... }
export function paginated(res, data, pagination) { ... }
export function fail(res, message, status = 500) { ... }
```
**Standard envelope:** `{ success: boolean, data?: T, message?: string, pagination?: Pagination, error?: string }`

#### C6: JWT_EXPIRES_IN Not Read From Env
**File:** `routes/auth.ts:11` hardcodes `7 * 24 * 60 * 60`
**Fix:** Read from env:
```typescript
// config/env.ts — add:
JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

// routes/auth.ts:
function signToken(userId: number): string {
  return jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}
```

#### C7: No Rate Limiting
**Fix:**
```bash
npm install express-rate-limit
```
```typescript
// src/index.ts
import rateLimit from 'express-rate-limit';
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { success: false, message: 'Too many attempts' } });
app.use('/api/login', authLimiter);
app.use('/api/register', authLimiter);
```

### 5.2 Frontend Issues

#### F1: Route Protection is Client-Side Only
**File:** `frontend/src/app/(dashboard)/layout.tsx`
**Risk:** Flash of unprotected content before JS loads
**Fix:** Add `middleware.ts`:
```typescript
// frontend/src/middleware.ts
import { NextResponse } from 'next/server';
export function middleware(request) {
  const token = request.cookies.get('token')?.value;
  if (!token && request.nextUrl.pathname !== '/auth') {
    return NextResponse.redirect(new URL('/auth', request.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next|auth).*)'] };
```
Note: Requires token to be set in cookies on login (in addition to localStorage).

#### F2: No Error UI Branches for React Query
**Files:** All pages — missing `isError` state handling
**Fix:** Add error UI to pages:
```typescript
if (isError) {
  return (
    <div className="text-center py-12">
      <p className="text-destructive">Failed to load data</p>
      <Button onClick={() => refetch()} variant="outline" className="mt-4">Retry</Button>
    </div>
  );
}
```

#### F3: "Remember Me" is Non-Functional
**File:** `frontend/src/app/auth/page.tsx`
**Fix:** When unchecked, store token in sessionStorage instead of localStorage (clears on tab close).

#### F4: Sidebar Collapse State Lost on Refresh
**File:** `frontend/src/components/layout/sidebar.tsx:28`
**Fix:** Use `useState(() => localStorage.getItem('sidebar-collapsed') === 'true')` and persist on toggle.

#### F5: No Create/Edit Underpass UI
**Missing:** CRUD forms exist in hooks but no UI
**New File:** `frontend/src/app/(dashboard)/underpasses/new/page.tsx` and `frontend/src/app/(dashboard)/underpasses/[id]/edit/page.tsx`
**Pattern:** Use Dialog/Modal for create, separate page for edit. React Hook Form + Zod for validation.

#### F6: No Users Management Page
**Missing:** Users navigation link exists in sidebar but route 404s
**New Files:** `frontend/src/app/(dashboard)/users/page.tsx` (list), `frontend/src/app/(dashboard)/users/[id]/page.tsx` (edit)

#### F7: Water Level as Text Only
**File:** `frontend/src/app/(dashboard)/[id]/page.tsx:173`
**Fix:** Create `components/ui/water-level-gauge.tsx` — color-coded progress bar (green < 40%, yellow 40-70%, red > 70%).

#### F8: No History Chart
**File:** Recharts is installed but unused
**New Component:** `frontend/src/components/charts/water-level-chart.tsx`
**Placement:** Underpass detail page, above history table.

#### F9: No Search/Filter on Dashboard Table
**File:** `frontend/src/app/(dashboard)/page.tsx`
**Fix:** Add filter input + zone/ward dropdowns above DataTable. Client-side filtering via `useMemo`.

#### F10: No Confirmation Dialog for Barrier Control
**File:** `frontend/src/app/(dashboard)/[id]/page.tsx:222-236`
**Fix:** Add AlertDialog from shadcn before sending barrier command.

#### F11: No Breadcrumbs
**Fix:** Add breadcrumb component to layout. Shows: Dashboard > Underpass Name for detail pages.

---

## 6. UI/UX Improvement Plan

### 6.1 Dashboard Page

| Current | Improvement | Effort |
|---------|-------------|--------|
| 4 static stat cards | Add mini sparkline charts + trend arrows | 2 days |
| Basic DataTable | Add search input, zone/ward filter dropdowns, column toggle | 2 days |
| No auto-refresh | Add `refetchInterval: 30000` to `useUnderpasses()` | 0.5 day |
| No error state | Add error banner + retry button | 0.5 day |
| Default empty state text | Add illustration + "Add first underpass" CTA | 1 day |

### 6.2 Underpass Detail Page

| Current | Improvement | Effort |
|---------|-------------|--------|
| Text water level | Color-coded gauge bar | 1 day |
| Table-only history | Add Recharts line chart + date range picker | 2 days |
| Raw barrier buttons | Add confirmation dialog + feedback | 1 day |
| Numeric slave status | Show Open/Closed labels from BARRIER_STATUS_MAP | 0.5 day |
| RTSP URL text | Add video player component (HLS.js) — optional | 2 days |

### 6.3 Missing Pages

| Page | Components Needed | Effort |
|------|-------------------|--------|
| Create Underpass | Form with all fields, zone/ward dropdown, map picker | 3 days |
| Edit Underpass | Pre-filled form, reusable from create | 2 days |
| Users List | DataTable with role badges, search | 2 days |
| User Detail/Edit | Form with role selector, status toggle | 1 day |
| Settings | Profile info, password change | 1 day |

### 6.4 Navigation & Layout

| Current | Improvement | Effort |
|---------|-------------|--------|
| Sidebar state lost | Persist to localStorage | 0.5 day |
| No breadcrumbs | Add breadcrumb component | 1 day |
| No user menu | Add top bar with avatar + dropdown | 1 day |
| Theme toggle in Toaster only | Add toggle button in sidebar/topbar | 1 day |
| No global search | Add search bar in top bar (not MVP) | Future |

---

## 7. Testing Strategy

### Backend Testing (Vitest)
| Area | Target | Files |
|------|--------|-------|
| Auth routes | 90% branch | Register, login, auth middleware |
| Underpass CRUD | 80% branch | List, get, create, update, soft-delete |
| Barrier logic | 90% | isStatusClosed, isUnderpassClosed, computeWaterLevel |
| IoT endpoints | 70% | Update underpass, OTA, calibration |
| Middleware | 95% | authenticate, requireRole, validate, errorHandler |

### Frontend Testing (Vitest + Testing Library)
| Area | Target | Files |
|------|--------|-------|
| Auth context | 90% | login, logout, token persistence |
| Hooks | 80% | Query/mutation success and error paths |
| Login form | 85% | Validation, submission, error display |
| DataTable | 80% | Loading, empty, sorted, paginated states |
| Underpass detail | 70% | Barrier control, status display |

### Test File Convention
```
backend/src/__tests__/routes/auth.test.ts
frontend/src/__tests__/hooks/use-underpasses.test.tsx
frontend/src/__tests__/components/data-table.test.tsx
```

### Available Patterns
- Backend: Vitest + Supertest for API integration tests
- Frontend: Vitest + @testing-library/react + MSW for API mocking
- Fixtures: Factory functions for Underpass, User, etc.

---

## 8. Implementation Phases

### Phase 1 — Security & Quality (Week 1)

| Task | Files | Risk | Effort |
|------|-------|------|--------|
| Centralized error handler | `utils/errors.ts`, `middleware/errorHandler.ts`, `utils/asyncHandler.ts` | Low | 1 day |
| Zod input validation | `middleware/validate.ts` + schemas per route | Low | 2 days |
| Fix JWT_EXPIRES_IN env | `config/env.ts`, `routes/auth.ts` | Low | 0.5 day |
| Rate limiting on auth | `npm i express-rate-limit`, `src/index.ts` | Low | 0.5 day |
| Standardize API responses | `utils/response.ts` + update all routes | Med | 3 days |
| Remove Stripe/wallet_balance | Schema comment, env removal, response cleanup | Low | 0.5 day |
| Remove dead code | Empty dirs, unused imports | Low | 0.5 day |

### Phase 2 — Testing (Week 2)

| Task | Effort |
|------|--------|
| Backend: Vitest setup + first test (barrier service) | 1 day |
| Backend: Auth route tests | 1 day |
| Backend: Underpass CRUD tests | 1 day |
| Frontend: Vitest + Testing Library setup | 1 day |
| Frontend: Auth context tests | 1 day |
| Frontend: Hook tests | 1 day |

### Phase 3 — UI Enhancement (Week 3)

| Task | Effort |
|------|--------|
| Add error/retry UI to pages | 1 day |
| Water level gauge component | 1 day |
| History chart (Recharts) | 1.5 days |
| Dashboard search/filter | 1 day |
| Confirmation dialog for barrier | 0.5 day |
| Remember me implementation | 0.5 day |
| Sidebar collapse persistence | 0.5 day |
| Breadcrumbs | 1 day |

### Phase 4 — Missing Pages (Week 4)

| Task | Effort |
|------|--------|
| Create Underpass form page | 2 days |
| Edit Underpass form page | 1.5 days |
| Users management page | 2 days |
| Dark mode toggle in header | 0.5 day |
| Dashboard auto-refresh (poll 30s) | 0.5 day |

### Phase 5 — Hardening (Week 5)

| Task | Effort |
|------|--------|
| Backend: Add immutable request logging (pino) | 1 day |
| Frontend: Mobile responsive audit + fixes | 2 days |
| Frontend: Add global search (stretch) | 2 days |
| Backend: IoT endpoint monitoring (log unmatched requests) | 1 day |

---

## 9. Code Cleanup Summary

### Remove
| Item | Reason |
|------|--------|
| `User.wallet_balance` | Not required |
| `User.stripe_customer_id` | Stripe not needed |
| `env.ts` unused vars | `STRIPE_KEY`, `STRIPE_SECRET` |
| `recharts` from frontend deps | Only if no charting planned — KEEP if adding charts |
| Empty `backend/src/controllers/` | Remove directory |
| Empty `backend/src/types/` | Remove directory |
| `npm run seed` script | Points to non-existent file |

### Refactor — Duplicate IoT Logic
The three `update-underpass*` endpoints share ~90% identical code. Extract shared logic:
```typescript
// services/underpassUpdate.ts
export async function handleUnderpassUpdate(device, data) {
  // ... shared update + history + log logic
}
```

---

## 10. Patterns to Follow

| Pattern | Reference File |
|---------|---------------|
| TanStack Query hook conventions | `frontend/src/hooks/use-underpasses.ts` |
| shadcn UI compound components | `frontend/src/components/ui/card.tsx` |
| DataTable with loading/empty states | `frontend/src/components/tables/data-table.tsx` |
| Skeleton loading matching layout | `frontend/src/app/(dashboard)/[id]/page.tsx:80-91` |
| Auth context + hook pattern | `frontend/src/lib/auth-context.tsx` |
| Axios request/response interceptors | `frontend/src/lib/api.ts` |
| Badge variant from status mapping | `frontend/src/types/index.ts` BARRIER_STATUS_MAP |
| Protected layout with auth guard | `frontend/src/app/(dashboard)/layout.tsx` |

---

## 11. Open Questions

| Question | Decision Needed By |
|----------|-------------------|
| Should we add a `notification_preferences` table (new DB table allowed)? | Phase 5 |
| What is the target mobile breakpoint? 768px? | Phase 5 |
| Who manages IoT device firmware updates (to add API key support)? | Phase 5 |
| Should the history chart show all data or configurable range? | Phase 3 |
| Any preferred color scheme for water level gauge (green/yellow/red)? | Phase 3 |

---

## 12. File Change Summary

### Backend Files Modified
| File | Change |
|------|--------|
| `src/index.ts` | Add rate limiter, global error handler |
| `src/config/env.ts` | Add JWT_EXPIRES_IN, remove STRIPE vars |
| `src/middleware/auth.ts` | No change |
| `src/middleware/validate.ts` | **NEW** — Zod validation middleware |
| `src/middleware/errorHandler.ts` | **NEW** — Global error handler |
| `src/utils/response.ts` | **NEW** — Response helpers |
| `src/utils/errors.ts` | **NEW** — AppError class |
| `src/utils/asyncHandler.ts` | **NEW** — Async route wrapper |
| `src/routes/auth.ts` | Add Zod validation, fix JWT expiry, remove wallet_balance |
| `src/routes/underpasses.ts` | Add Zod validation, use response helpers |
| `src/routes/iot.ts` | Extract shared logic, add optional API key logging |
| `src/routes/barrier.ts` | Add Zod validation, use response helpers |
| `src/services/underpassUpdate.ts` | **NEW** — Shared IoT update logic |

### Frontend Files Modified
| File | Change |
|------|--------|
| `src/app/(dashboard)/page.tsx` | Add error state, search/filter, auto-refresh |
| `src/app/(dashboard)/[id]/page.tsx` | Add chart, gauge, confirmation dialog |
| `src/components/layout/sidebar.tsx` | Persist collapse, add theme toggle |
| `src/lib/api.ts` | No change |
| `src/lib/auth-context.tsx` | Add remember me support (sessionStorage) |
| `src/components/tables/data-table.tsx` | Add filter slot prop |
| `src/hooks/use-underpasses.ts` | Add auto-refresh interval |
| `src/types/index.ts` | Remove wallet_balance, stripe |

### Frontend Files Created
| File | Description |
|------|-------------|
| `src/middleware.ts` | Server-side auth guard |
| `src/components/ui/water-level-gauge.tsx` | Color-coded gauge |
| `src/components/charts/water-level-chart.tsx` | Recharts line chart |
| `src/components/ui/confirm-dialog.tsx` | Reusable confirmation |
| `src/components/layout/breadcrumbs.tsx` | Breadcrumb nav |
| `src/components/layout/user-menu.tsx` | User avatar dropdown |
| `src/app/(dashboard)/underpasses/new/page.tsx` | Create form |
| `src/app/(dashboard)/underpasses/[id]/edit/page.tsx` | Edit form |
| `src/app/(dashboard)/users/page.tsx` | Users list |
| `src/app/(dashboard)/users/[id]/page.tsx` | User edit |
| `src/app/(dashboard)/layout.tsx` (update) | Add breadcrumbs |

---

## 13. Acceptance Criteria

- [ ] All 23 endpoints return standardized `{ success, data, message, pagination?, error? }` envelope
- [ ] No raw error objects exposed in any response
- [ ] All write routes have Zod validation
- [ ] Auth routes rate-limited (max 20 attempts / 15 min)
- [ ] Remove Stripe and wallet_balance from code, schema docs, env
- [ ] All pages show loading, empty, error, and success states
- [ ] Dashboard underpass table has search + zone filter
- [ ] Underpass detail page has water level gauge + history chart
- [ ] Barrier control has confirmation dialog
- [ ] Create/Edit Underpass forms functional
- [ ] Users management page functional (SuperAdmin)
- [ ] Sidebar collapse persists across refresh
- [ ] "Remember me" persists token in localStorage; unchecked uses sessionStorage
- [ ] Test coverage: backend 70%+, frontend 60%+
- [ ] Backend integration tests for auth, underpass CRUD, barrier control
- [ ] Dark mode toggle visible and functional in sidebar
- [ ] All legacy IoT endpoints remain backward-compatible
- [ ] No new DB migrations required
