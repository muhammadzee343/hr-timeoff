# ExampleHR — Time-Off Module

A Next.js 14 frontend for managing time-off requests with optimistic updates, HCM reconciliation, and a full Storybook state matrix.

---

## Quick Start

```bash
# 1. Install dependencies
pnpm install        # or: npm install

# 2. Run the dev server (includes mock HCM endpoints)
pnpm dev            # → http://localhost:3000

# 3. Run Storybook
pnpm storybook      # → http://localhost:6006

# 4. Run all tests
pnpm test

# 5. Run tests with coverage
pnpm test:coverage
```

---

## Project Structure

```
examplehr/
│
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout — Providers + Nav
│   ├── page.tsx                  # Root → redirects to /dashboard
│   ├── providers.tsx             # QueryClient + Zustand setup
│   ├── dashboard/page.tsx        # Employee time-off dashboard
│   ├── approvals/page.tsx        # Manager approval queue
│   └── api/hcm/                  # Mock HCM route handlers
│       ├── _store.ts             # In-memory HCM state (singleton)
│       ├── balances/batch/       # GET  /api/hcm/balances/batch
│       ├── balance/[empId]/[locId]/ # GET + POST single cell
│       └── admin/anniversary/    # POST — trigger anniversary bonus
│
├── components/
│   ├── balance/
│   │   ├── BalanceCard.tsx       # Main balance display widget
│   │   ├── BalanceCard.stories.tsx
│   │   └── BalanceCard.test.tsx
│   ├── manager/
│   │   ├── ApprovalCard.tsx      # Manager review + approve/deny
│   │   ├── ApprovalCard.stories.tsx
│   │   └── ApprovalCard.test.tsx
│   ├── request/
│   │   ├── RequestForm.tsx       # Time-off request form
│   │   ├── RequestForm.stories.tsx
│   │   ├── RequestForm.test.tsx
│   │   └── RequestModal.tsx      # Modal wrapper for RequestForm
│   └── shared/
│       └── ReconcileWarningBanner.tsx  # Anniversary/mismatch banner
│
├── lib/
│   ├── hcm-client.ts             # HCM API adapter (fetch wrapper)
│   ├── query-keys.ts             # Centralized React Query key factory
│   ├── reconcile.ts              # Pure reconciliation logic (unit-tested)
│   ├── use-balances.ts           # Balance hooks (batch + single cell)
│   ├── use-submit-request.ts     # Mutation: optimistic submit + rollback
│   └── use-approvals.ts          # Manager hooks: list + resolve
│
├── store/
│   └── ui-store.ts               # Zustand: pending mutations, warnings, modal
│
├── types/
│   └── hcm.ts                    # All TypeScript types
│
├── tests/
│   ├── setup.ts                  # Vitest + jest-dom setup
│   └── integration/
│       ├── reconcile.test.ts     # Unit tests for pure reconcile logic
│       └── request-lifecycle.test.ts  # Full lifecycle integration tests
│
├── .storybook/
│   ├── main.ts
│   └── preview.ts
│
├── vitest.config.ts
├── tailwind.config.js
└── next.config.js
```

---

## Pages

| Route | View | Description |
|-------|------|-------------|
| `/dashboard` | Employee | Balance cards per location, request modal, dev tools |
| `/approvals` | Manager | Pending requests list, expand for live balance + approve/deny |

---

## Mock HCM API Endpoints

All endpoints are Next.js Route Handlers co-located in `app/api/hcm/`.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hcm/balances/batch?employeeId=X` | Full balance corpus for one employee |
| GET | `/api/hcm/balance/:empId/:locId` | Real-time single cell read |
| POST | `/api/hcm/balance/:empId/:locId` | Debit (body: `{ days: number }`) |
| POST | `/api/hcm/admin/anniversary?empId=X&bonus=5` | Trigger anniversary credit |
| GET | `/api/requests` | List pending requests (manager) |
| POST | `/api/requests` | Submit a time-off request |
| POST | `/api/requests/:reqId/resolve` | Approve or deny (body: `{ resolution, managerId }`) |

### Fault Injection Headers

Pass these request headers to simulate failure modes:

| Header | Value | Effect |
|--------|-------|--------|
| `x-hcm-fault` | `silent-wrong` | HTTP 200 with inflated balance (+1) |
| `x-hcm-fault` | `conflict` | HTTP 409 Conflict |
| `x-hcm-fault` | `drop` | Never responds (timeout simulation) |
| `x-hcm-delay` | `5000` | Delays response by N milliseconds |

---

## Storybook Story Matrix

Every meaningful UI state is captured as a Storybook story with `play()` interaction tests:

### BalanceCard (`Balance/BalanceCard`)
- ⏳ Loading — skeleton placeholder
- ✅ Loaded / Nominal
- 🟡 Stale (amber) — 30–120s old
- 🔴 Stale (red) — >120s, refresh button shown
- ⏳ Optimistic Pending — adjusted balance + spinner overlay
- ↩️ Optimistic Rolled Back — original balance restored + error
- ❌ HCM Rejected (Insufficient Balance)
- ⚡ HCM Conflict
- ⚠️ HCM Silent Wrong — mismatch banner + re-fetch CTA
- 🎉 Balance Refreshed Mid-Session (anniversary)
- 🚫 Zero Balance — submit disabled

### RequestForm (`Request/RequestForm`)
- 📝 Idle — Ready to Submit
- 🚫 Zero Balance — submit disabled
- ⏳ Submitting
- ✅ Submitted Successfully
- ❌ HCM Rejected (Insufficient)
- ⚡ HCM Conflict
- ⏱️ HCM Timeout
- ⚠️ Validation Errors on Submit
- 🚫 Days Exceed Balance

### ApprovalCard (`Manager/ApprovalCard`)
- 📋 Collapsed (default)
- ✅ Expanded — Fresh Balance
- 🔴 Expanded — Stale Balance (approve disabled)
- ⏳ Loading Balance
- 🔄 Approving (in flight)
- ✅ Approved
- ❌ Denied
- 🖱️ Full Approve Interaction

---

## Test Coverage

| Layer | Tool | Target |
|-------|------|--------|
| Unit — reconcile logic | Vitest | `lib/reconcile.ts` — all event types |
| Component — render states | Vitest + RTL | All UI states for each component |
| Storybook interactions | `@storybook/test` | Submit, approve, rollback flows |
| Integration — lifecycle | Vitest | Full request → optimistic → HCM → resolve |

---

## Seed Data (Demo Users)

| Employee | Location | Available |
|----------|----------|-----------|
| emp-1 (Alice Johnson) | New York | 15 days |
| emp-1 (Alice Johnson) | San Francisco | 10 days |
| emp-2 | New York | 8 days |
| emp-3 | Chicago | 20 days |

A seeded pending request from Alice (emp-1) for New York is pre-loaded for the manager view.

---

## Key Design Decisions

See `ExampleHR_TRD.docx` for the full Technical Requirements Document covering:
- Optimistic (employee) vs pessimistic (manager) update rationale
- Cache invalidation strategy
- Reconciliation protocol for mid-session balance changes
- Silent-wrong detection
- Alternatives considered (RTK Query, SWR, SSE vs polling)
