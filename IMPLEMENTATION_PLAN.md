# CineMatch — Full-Stack Implementation Plan

> Based on SRS v2.0 (August 15, 2026)
> Design: Brutalism aesthetic · Beige-anchored color palette · No emojis

---

## Table of Contents

1. [Goal](#goal)
2. [Decisions Required](#decisions-required)
3. [Color Palette — Brutalism + Beige](#color-palette--brutalism--beige)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [Architecture Diagram](#architecture-diagram)
7. [Phase 0 — Scaffolding & Infrastructure](#phase-0--scaffolding--infrastructure)
8. [Phase 1 — Backend: Auth Module](#phase-1--backend-auth-module)
9. [Phase 2 — Backend: Movie Module (TMDB)](#phase-2--backend-movie-module-tmdb)
10. [Phase 3 — Backend: User-Interaction Modules](#phase-3--backend-user-interaction-modules)
11. [Phase 4 — Backend: Social Features](#phase-4--backend-social-features)
12. [Phase 5 — Backend: Recommendation Engine](#phase-5--backend-recommendation-engine)
13. [Phase 6 — Backend: Notifications](#phase-6--backend-notifications)
14. [Phase 7 — Backend: Subscriptions & Payments](#phase-7--backend-subscriptions--payments)
15. [Phase 8 — Backend: Admin Module](#phase-8--backend-admin-module)
16. [Phase 9 — Frontend: Foundation](#phase-9--frontend-foundation)
17. [Phase 10 — Frontend: Design System (Brutalism Components)](#phase-10--frontend-design-system-brutalism-components)
18. [Phase 11 — Frontend: Pages](#phase-11--frontend-pages)
19. [Phase 12 — Frontend: Route Protection & Auth Flow](#phase-12--frontend-route-protection--auth-flow)
20. [Phase 13 — Cross-Cutting Concerns](#phase-13--cross-cutting-concerns)
21. [Phase 14 — Testing](#phase-14--testing)
22. [Implementation Order Summary](#implementation-order-summary)
23. [Verification Plan](#verification-plan)
24. [Key Design Decisions](#key-design-decisions)

---

## Goal

Build **CineMatch** — a full-stack, production-quality personalized movie recommendation web platform — from scratch. Zero dummy data: every layer (DB to API to Frontend) is wired with real data from TMDB and a live PostgreSQL database. The frontend follows a **brutalism design aesthetic** anchored in a **beige color palette** with no emojis anywhere in the UI.

---

## Decisions Required

> The following decisions are defaulted below. Override any before implementation begins.

| # | Decision | Default |
|---|---|---|
| 1 | Payment Gateway | **Razorpay** (India-first, INR support) |
| 2 | Rating Scale | **1–5 stars** (half-star precision) |
| 3 | Email Provider | **Resend** (dev simplicity; swap to SendGrid for prod) |
| 4 | Object Storage | **Cloudinary** (avatar uploads + transforms) |
| 5 | Deployment | **Render** (backend) + **Vercel** (frontend) |
| 6 | Dark/Light Toggle | **Beige palette only** — no dark mode |
| 7 | Onboarding Quiz | **Always skippable** |
| 8 | Admin Panel | **Same frontend app**, `/admin` route, ADMIN-role gated |

---

## Color Palette — Brutalism + Beige

| CSS Token | Hex | Usage |
|---|---|---|
| `--beige` | `#F5F0E8` | Primary background (page surface) |
| `--beige-dark` | `#E8DFD0` | Card surfaces, input backgrounds |
| `--sand` | `#C9B99A` | Borders (light), dividers, muted text |
| `--charcoal` | `#1A1A1A` | Primary text, card borders |
| `--ink` | `#0D0D0D` | Headings, navbar text |
| `--rust` | `#B84B2E` | Primary CTA buttons, error states, accents |
| `--rust-dark` | `#8C3520` | Button hover states |
| `--olive` | `#4A5240` | Secondary text, genre tags, badges |
| `--cream` | `#FAF7F2` | Hero sections, modal backgrounds |
| `--black` | `#000000` | Hard drop-shadows (brutalism) |

### Brutalism Design Rules

- **Borders**: 3–4px solid `#1A1A1A` on all cards, inputs, and buttons
- **Shadows**: `4px 4px 0px #000` hard shadows — no blur radius
- **Border radius**: `0px` everywhere (no rounding)
- **Typography**: Playfair Display serif for headings · IBM Plex Mono for body · Space Grotesk for UI labels
- **Labels**: UPPERCASE for section titles and category tags
- **No gradients**: flat fills only
- **No glass effects**: solid opaque backgrounds only

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| **Frontend** | React 18 + Vite + TypeScript | SPA; fast hot reload |
| **State (server)** | TanStack Query v5 | Caching, background refetch, optimistic updates |
| **State (client)** | Zustand | Auth store, UI store |
| **Styling** | Tailwind CSS v4 + CSS Variables | Utilities + design tokens |
| **Backend** | Node.js + Express + TypeScript | REST API |
| **ORM** | Prisma v5 | Type-safe queries, versioned migrations |
| **Database** | PostgreSQL 16 | ACID compliance for payments |
| **Cache** | Redis 7 (Upstash for prod) | Movie cache, rec cache, rate limiting |
| **Queue** | BullMQ (Redis-backed) | Async rec refresh + email jobs |
| **Auth** | JWT HS256 + httpOnly cookies | Access token (15m) + refresh token (7d) |
| **Validation** | Zod | Shared schemas between FE and BE |
| **Email** | Resend + React Email | Transactional templates |
| **Payments** | Razorpay | Checkout modal + webhooks + subscriptions |
| **Storage** | Cloudinary | Avatar images |
| **Testing** | Vitest + Supertest + Playwright | Unit + Integration + E2E |
| **Linting** | ESLint + Prettier | Enforced in CI |

---

## Project Structure

```
cinematch/
├── backend/
│   ├── src/
│   │   ├── config/           # env, database, redis
│   │   ├── middleware/       # auth, rbac, rateLimit, errorHandler
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── movies/       # TMDB integration
│   │   │   ├── ratings/
│   │   │   ├── watchlist/
│   │   │   ├── favorites/
│   │   │   ├── recommendations/
│   │   │   ├── friends/
│   │   │   ├── notifications/
│   │   │   ├── subscriptions/
│   │   │   ├── payments/     # Webhook handler
│   │   │   └── admin/
│   │   ├── services/         # email, storage, cache
│   │   ├── jobs/             # BullMQ workers
│   │   ├── utils/            # jwt, hash, pagination
│   │   └── app.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seeds/
│   ├── tests/
│   └── package.json
│
├── frontend/
│   ├── public/
│   │   └── placeholder-poster.jpg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/       # Button, Input, Modal, Toast, Skeleton, Badge, ConfirmDialog
│   │   │   ├── movies/       # MovieCard, MovieGrid, TrailerPreview, HeroSection
│   │   │   ├── auth/
│   │   │   ├── social/
│   │   │   ├── subscription/
│   │   │   ├── admin/
│   │   │   └── notifications/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── contexts/
│   │   ├── services/         # Typed Axios API client modules
│   │   ├── store/            # Zustand stores
│   │   └── styles/
│   └── package.json
│
└── docker-compose.yml        # Local dev: PostgreSQL + Redis
```

---

## Architecture Diagram

```
Client (Vercel)
  React 18 SPA — Vite + TypeScript — Brutalism/Beige UI
      |
      | HTTPS REST + httpOnly Cookie
      v
Backend (Render)
  Express REST API — Node.js + TypeScript
  BullMQ Workers — Rec Refresh · Email · TMDB Sync
      |
      +---> PostgreSQL 16 (Read/Write)
      +---> Redis / Upstash (Cache + Rate Limits + Queue)
      +---> TMDB API (Movie Metadata)
      +---> Razorpay (Orders + Webhooks)
      +---> Resend (Transactional Email)
      +---> Cloudinary (Avatar Storage)
      ^
      | Webhooks
  Razorpay
```

---

## Phase 0 — Scaffolding & Infrastructure

### [NEW] docker-compose.yml (root)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: cinematch_dev
      POSTGRES_USER: dev
      POSTGRES_PASSWORD: devpassword
    ports: ["5432:5432"]
    volumes: [postgres_data:/var/lib/postgresql/data]
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
volumes:
  postgres_data:
```

### [NEW] backend/prisma/schema.prisma

All 19 tables from SRS Section 8:

```
Enums:   UserRole · UserStatus · SubscriptionStatus · PaymentStatus
         FriendRequestStatus · VisibilityLevel · PaymentGateway

Models:  users · subscription_plans · subscriptions
         payment_transactions · payment_webhook_events
         movies · genres · movie_genres
         ratings · favorites · watchlist · watch_history
         friendships · friend_requests · blocks
         notifications · user_preferences · recommendations
         audit_logs · refresh_tokens
```

All primary keys: `@default(uuid())`. All timestamps: `DateTime @db.Timestamptz`.

### [NEW] backend/.env.example

```env
NODE_ENV=development
PORT=4000
FRONTEND_URL=http://localhost:5173

DATABASE_URL=postgresql://dev:devpassword@localhost:5432/cinematch_dev
REDIS_URL=redis://localhost:6379

JWT_ACCESS_SECRET=<256-bit random>
JWT_REFRESH_SECRET=<256-bit random>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

TMDB_API_KEY=<TMDB Bearer token>
TMDB_BASE_URL=https://api.themoviedb.org/3

RAZORPAY_KEY_ID=<public key>
RAZORPAY_KEY_SECRET=<secret key>
RAZORPAY_WEBHOOK_SECRET=<webhook secret>

RESEND_API_KEY=<api key>
EMAIL_FROM=noreply@cinematch.app

CLOUDINARY_CLOUD_NAME=<name>
CLOUDINARY_API_KEY=<key>
CLOUDINARY_API_SECRET=<secret>
```

### [NEW] backend/prisma/seeds/

- `genres.seed.ts` — inserts all TMDB genre IDs and names
- `plans.seed.ts` — Free (Rs.0) / Basic (Rs.99/mo) / Premium (Rs.199/mo)
- `admin.seed.ts` — creates one admin user for development

---

## Phase 1 — Backend: Auth Module

Covers FR-AUTH-001 through FR-AUTH-010.

### [NEW] auth.validator.ts

```typescript
export const registerSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().email(),
  password: z.string()
    .min(8)
    .regex(/[A-Z]/, 'Must contain uppercase')
    .regex(/[0-9]/, 'Must contain number')
    .regex(/[!@#$%^&*]/, 'Must contain special char'),
  confirmPassword: z.string()
}).refine(d => d.password === d.confirmPassword, {
  message: 'Passwords must match',
  path: ['confirmPassword']
});
```

### [NEW] auth.service.ts

| Method | FR | Behavior |
|---|---|---|
| `register()` | FR-AUTH-001 | bcrypt hash (cost 12); create PENDING_VERIFICATION user; dispatch verification email job |
| `verifyEmail(token)` | FR-AUTH-002 | Validate signed JWT; set ACTIVE; mark used |
| `login(emailOrUsername, pw)` | FR-AUTH-003 | Lookup; bcrypt.compare; status check; brute-force counter; issue access + refresh tokens |
| `refresh(refreshToken)` | FR-AUTH-004 | Validate hash; rotate (revoke old, insert new) |
| `logout(refreshToken)` | FR-AUTH-005 | Revoke in DB; clear cookie |
| `forgotPassword(email)` | FR-AUTH-006 | Always 200; generate 1h reset token if email exists; dispatch email |
| `resetPassword(token, pw)` | FR-AUTH-006 | Validate token; hash pw; revoke ALL refresh tokens; mark used |
| `changePassword(userId, old, new)` | FR-AUTH-008 | Verify old; hash new; revoke other sessions |

**Token types:**
- Access token: JWT HS256, 15m TTL, payload `{ userId, role, iat, exp }`
- Refresh token: crypto random 64 bytes, stored as SHA-256 hash in `refresh_tokens`, sent as httpOnly cookie
- Email verification: signed JWT, 24h TTL
- Password reset: signed JWT, 1h TTL

**Brute-force lock:** Redis counter `login_attempts:{ip}` — after 5 failures in 15 min, set `users.locked_until`.

### [NEW] auth.middleware.ts

```typescript
// Reads role from DB on every request — never trusts JWT role claim alone
export const requireAuth = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  const payload = verifyAccessToken(token);
  const user = await prisma.users.findUnique({ where: { id: payload.userId } });
  if (!user || user.status !== 'ACTIVE') throw new UnauthorizedError();
  req.user = user;
  next();
};
```

### [NEW] rateLimit.middleware.ts

Redis-backed `rate-limiter-flexible`:
- Login: 10/IP/15min
- Register: 5/IP/hour
- Forgot-password: 3/email/hour
- General: 100/IP/min

---

## Phase 2 — Backend: Movie Module (TMDB)

Covers FR-MOV-001 through FR-MOV-004.

### [NEW] tmdb.service.ts

TMDB API client:
- Methods: `getTrending()`, `getPopular()`, `getTopRated()`, `getUpcoming()`, `getMovieById(tmdbId)`, `getCredits()`, `getVideos()`, `getSimilar()`, `searchMovies(query)`
- Redis cache: `tmdb:{endpoint}:{params}` — TTL 6h for lists, 7d for movie details
- Upserts data to local `movies` + `genres` + `movie_genres` tables
- Trailer detection: `type === 'Trailer' && site === 'YouTube'` → first result's `key`
- Failure: serve stale Redis cache; if no cache, throw `EXTERNAL_API_UNAVAILABLE`

### [NEW] movies.service.ts

```typescript
// listMovies({ category, genre_id, year, language, sort_by, page, limit })
//   -> Redis cache first; TMDB fetch + DB upsert on miss
// getMovieById(id)
//   -> local DB + genres join + cast join + trailer key
// searchMovies(query, filters)
//   -> TMDB search + merge with local platform rating data
// recordWatchHistory(userId, movieId)
//   -> insert to watch_history; enforce 100-entry cap per user
```

### [NEW] syncTmdb.job.ts

BullMQ repeatable cron every 6 hours — refreshes all 4 list categories and upserts to DB.

---

## Phase 3 — Backend: User-Interaction Modules

### [NEW] ratings/

- `POST /ratings` — create; recalculate `movies.platform_rating`; dispatch rec refresh
- `PATCH /ratings/:movieId` — update; same side effects
- `DELETE /ratings/:movieId` — remove; recalculate; dispatch rec refresh
- Duplicate: 409 `DUPLICATE_RATING`

### [NEW] watchlist/

- `POST /watchlist` — enforce free-tier 50-item cap; 409 on duplicate
- `DELETE /watchlist/:movieId`
- `GET /watchlist` — paginated with full movie data joined

### [NEW] favorites/

- `POST /favorites` — no cap; 409 on duplicate; dispatch rec refresh
- `DELETE /favorites/:movieId` — dispatch rec refresh
- `GET /favorites` — paginated

### [NEW] users/

- `GET /users/me` — profile + subscription + preferences
- `PATCH /users/me` — displayName, bio
- `POST /users/me/avatar` — Cloudinary upload (JPEG/PNG, max 5MB, server-side MIME check)
- `PATCH /users/me/password` — verify current; hash new; revoke other sessions
- `DELETE /users/me` — soft-delete; anonymize PII; cancel subscription; revoke all tokens
- `GET /users/:username` — conditional display per privacy settings
- `PATCH /users/me/preferences` — all 7 privacy toggles

---

## Phase 4 — Backend: Social Features

Covers FR-SOC-001 through FR-SOC-007.

### [NEW] friends.service.ts

| Method | Key Business Rules |
|---|---|
| `sendRequest(requester, recipient)` | Check block; check existing friendship; check pending; check 20-friend free cap; create PENDING; dispatch in-app notification |
| `acceptRequest(requestId, userId)` | Verify recipient; create canonical `friendships` row `(min(id1,id2), max(id1,id2))`; notify requester |
| `rejectRequest(requestId, userId)` | Mark REJECTED; no notification |
| `removeFriend(userId, friendId)` | Delete `friendships` row; no notification |
| `blockUser(blockerId, blockedId)` | Delete friendship; cancel pending requests; create `blocks` row |
| `getActivityFeed(userId)` | JOIN friends' rated/favorited/watchlisted; respect all privacy settings; paginated |

**Canonical friendship key:** `(min(uuid1, uuid2), max(uuid1, uuid2))` — single row for bidirectional relationship.

---

## Phase 5 — Backend: Recommendation Engine

Covers FR-REC-001 through FR-REC-007.

### [NEW] cbf.service.ts — Content-Based Filtering (MVP)

```typescript
async function computeRecommendations(userId: string): Promise<void> {
  const liked = await getRatedMovies(userId, { minRating: 4 }); // + favorited
  const disliked = await getRatedMovies(userId, { maxRating: 2 });
  const viewed = await getWatchHistory(userId);

  if (liked.length < 5) {
    await storeTrendingFallback(userId); // label: "Explore Popular Movies"
    return;
  }

  const preferenceVector = buildPreferenceVector(liked, disliked);
  const candidates = await getUnseenMovies(userId, viewed);

  const scored = candidates.map(movie => ({
    movieId: movie.id,
    score: cosineSimilarity(preferenceVector, buildMovieVector(movie)),
    category: 'FOR_YOU',
    reasonText: generateReasonText(movie, preferenceVector, liked)
  }));

  scored.sort((a, b) => b.score - a.score);

  // Compute all categories...
  await upsertRecommendations(userId, allCategories);
  await cacheRecommendations(userId, scored); // Redis TTL 6h
}
```

**Recommendation categories:**

| Category | Free | Premium |
|---|---|---|
| `FOR_YOU` | 10/day | Unlimited |
| `TRENDING_FOR_YOU` | Yes | Yes |
| `CONTINUE_EXPLORING` | Yes | Yes |
| `FRIENDS_LOVED` | Yes | Yes |
| `BECAUSE_YOU_LIKED` | 403 | Yes |
| `HIDDEN_GEMS` | 403 | Yes |

**Cache invalidation triggers:** New rating; new favorite; 6h cron for all active users.

**Manual refresh rate limit:** 5/user/hour (Redis counter).

---

## Phase 6 — Backend: Notifications

Covers FR-NOTIF-001 through FR-NOTIF-003.

### [NEW] notifications.service.ts

In-app (DB-backed), polled every 30s by frontend:
- `GET /notifications` — paginated; includes `unreadCount` in response
- `PATCH /notifications/:id/read`
- `POST /notifications/read-all`
- Auto-delete: BullMQ cron deletes entries older than 90 days

### [NEW] email.service.ts (Resend)

```
sendVerificationEmail(to, verificationUrl)
sendPasswordResetEmail(to, resetUrl)
sendSubscriptionActivatedEmail(to, plan, renewalDate)
sendPaymentFailedEmail(to, updateUrl)
sendSubscriptionCanceledEmail(to, endDate)
sendRenewalReminderEmail(to, plan, renewalDate, amount)
```

All email dispatch: async via BullMQ — email failure never blocks primary action.

---

## Phase 7 — Backend: Subscriptions & Payments

Covers FR-SUB-001 through FR-SUB-007.

### [NEW] subscriptions.service.ts

**Checkout flow:**
```
POST /subscriptions/checkout
  1. Create Razorpay Order via API
  2. Return { orderId, amount, currency, keyId } to frontend
  Frontend opens Razorpay checkout modal

POST /payments/verify (after user pays)
  1. Verify HMAC-SHA256: sha256(orderId + "|" + paymentId, keySecret)
  2. Create payment_transaction { status: PENDING }
  3. Return success — subscription activated ONLY via webhook
```

**Subscription state machine transitions:**
```
FREE        -> ACTIVE      (checkout + webhook)
ACTIVE      -> PAST_DUE   (renewal failure webhook)
ACTIVE      -> CANCELED   (user cancels)
PAST_DUE    -> ACTIVE      (retry success webhook)
PAST_DUE    -> CANCELED   (3-day grace expires, via cron)
CANCELED    -> EXPIRED    (current_period_end reached, via cron)
EXPIRED     -> FREE        (access reverted)
```

### [NEW] payments.service.ts — Webhook Handler

```typescript
async function handleRazorpayWebhook(payload, signature) {
  verifyWebhookSignature(payload, signature); // 400 if invalid

  const existing = await checkWebhookProcessed(payload.event_id);
  if (existing?.processed) return; // 200, no re-processing

  switch (payload.event) {
    case 'payment.captured':       await activateSubscription(payload); break;
    case 'payment.failed':         await setSubscriptionPastDue(payload); break;
    case 'subscription.charged':   await extendSubscriptionPeriod(payload); break;
    case 'subscription.halted':    await setSubscriptionPastDue(payload); break;
    case 'subscription.cancelled': await cancelSubscription(payload); break;
  }

  await markWebhookProcessed(payload.event_id);
}
```

`UNIQUE(gateway, event_id)` DB constraint = database-level idempotency guarantee.

---

## Phase 8 — Backend: Admin Module

Covers FR-ADMIN-001 through FR-ADMIN-005. All endpoints: `requireAuth + requireRole('ADMIN')`.

| Endpoint | Behavior |
|---|---|
| `GET /admin/dashboard` | Total users, active subscribers, MRR, failed payments, recent audit actions |
| `GET /admin/users` | Paginated; searchable by email/username; filterable by status |
| `PATCH /admin/users/:id/suspend` | Set SUSPENDED; revoke all refresh tokens; write audit log |
| `PATCH /admin/users/:id/unsuspend` | Set ACTIVE; write audit log |
| `DELETE /admin/users/:id` | Soft-delete; anonymize PII; cancel subscription; write audit log |
| `GET /admin/subscriptions` | Filterable by status/plan/date |
| `GET /admin/payments` | All transactions, paginated |
| `GET /admin/audit-logs` | Immutable, filterable, read-only |

**Every mutating action writes to `audit_logs`:**
```typescript
await prisma.audit_logs.create({
  data: {
    admin_id: req.user.id,
    action_type: 'USER_SUSPENDED',
    target_entity: 'users',
    target_id: targetUserId,
    metadata: { reason: req.body.reason, previous_status: 'ACTIVE' },
    ip_address: req.ip,
  }
});
```

**Guard:** Admins cannot suspend or delete other admin accounts.

---

## Phase 9 — Frontend: Foundation

### [NEW] globals.css

```css
:root {
  --beige:      #F5F0E8;
  --beige-dark: #E8DFD0;
  --sand:       #C9B99A;
  --charcoal:   #1A1A1A;
  --ink:        #0D0D0D;
  --rust:       #B84B2E;
  --rust-dark:  #8C3520;
  --olive:      #4A5240;
  --cream:      #FAF7F2;
  --black:      #000000;

  --font-heading: 'Playfair Display', Georgia, serif;
  --font-body:    'IBM Plex Mono', 'Courier New', monospace;
  --font-ui:      'Space Grotesk', system-ui, sans-serif;

  --border:       3px solid var(--charcoal);
  --border-heavy: 4px solid var(--ink);
  --shadow:       4px 4px 0px var(--black);
  --shadow-hover: 6px 6px 0px var(--black);
  --radius:       0px;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: var(--beige); color: var(--charcoal); font-family: var(--font-body); }
h1, h2, h3, h4, h5, h6 { font-family: var(--font-heading); color: var(--ink); }
```

### [NEW] api.client.ts (Axios)

- `baseURL`: `import.meta.env.VITE_API_BASE_URL`
- Request interceptor: attach `Authorization: Bearer <accessToken>` from Zustand store
- Response interceptor: on 401 -> attempt `POST /auth/refresh` -> retry -> on second 401, clear auth + redirect `/login`

### [NEW] AuthContext.tsx

- Silent token refresh on mount (restores session from httpOnly cookie)
- Access token kept in memory only — never localStorage

### [NEW] auth.store.ts (Zustand)

```typescript
interface AuthStore {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  clearAuth: () => void;
}
```

### [NEW] ui.store.ts (Zustand)

```typescript
interface UIStore {
  activeTrailerMovieId: string | null; // Only one trailer active at a time
  setActiveTrailer: (id: string | null) => void;
  toasts: Toast[];
  addToast: (toast: Toast) => void;
  removeToast: (id: string) => void;
}
```

---

## Phase 10 — Frontend: Design System (Brutalism Components)

All components: 0px border-radius, hard shadows, beige palette.

### [NEW] Button.tsx

```
Variants:
  primary   — rust bg, charcoal border, hard shadow, white text
  secondary — beige bg, charcoal border, hard shadow, charcoal text
  ghost     — transparent, charcoal border, no shadow
  danger    — rust-dark bg (destructive actions)

States:
  loading   — spinner replaces label, button disabled
  disabled  — reduced opacity, no shadow

Hover: translate(-2px, -2px) + shadow grows to 6px 6px 0px black
```

### [NEW] Input.tsx

```
beige-dark background; 3px solid charcoal border; 0px radius
Focus: rust border + rust box-shadow
Error: rust border + error message below
```

### [NEW] Modal.tsx

- Cream background; 4px solid charcoal border; 8px 8px 0px black shadow
- Close on Escape + click-outside; focus trap for accessibility

### [NEW] Toast.tsx

- Fixed top-right; 3px solid charcoal border; hard shadow
- success (olive accent) / error (rust) / info (sand)
- 4-second auto-dismiss; ARIA live region

### [NEW] Skeleton.tsx

- Matches exact shape of target component
- Shimmer animation: --beige to --sand to --beige

### [NEW] MovieCard.tsx

```
poster fills card (aspect-ratio 2/3)
3px solid charcoal border; 4px 4px 0 black shadow
hover overlay: title (Playfair Display), rating badge (rust bg), genre tags (olive bg)
genre tags: uppercase charcoal text

Desktop hover:
  1. Card expands (scale 1.05)
  2. 800ms timer starts for TrailerPreview
  3. Cursor leaves before 800ms -> no preview

Mobile tap: navigate to /movies/:id
```

### [NEW] TrailerPreview.tsx

```
Global singleton: only one active at a time (via ui.store.ts)

Lifecycle:
  1. Mouse enters -> start 800ms timer
  2. Cursor leaves before 800ms -> cancel, no iframe
  3. 800ms -> check network (skip on 2G), check has_trailer
  4. Create YouTube iframe: ?autoplay=1&mute=1&controls=0
  5. Loading spinner while iframe loads
  6. Cursor leaves -> destroy iframe, restore poster
  7. Unmute button (top-right) -> toggles volume

Failure handling:
  - iframe fails -> 3s timeout -> restore poster, no error shown
  - has_trailer === false -> skip entirely
  - Browser blocks muted autoplay -> restore poster
```

### [NEW] StarRating.tsx

```
5 stars; half-star precision (10 clickable zones)
Hover preview; current user rating highlighted
Platform average displayed below
Auth-gated: tooltip "Log in to rate" for guests
Keyboard navigable; aria-label on each zone
```

### [NEW] NotificationBell.tsx

```
Icon-only button in navbar
Unread count badge (hidden when 0)
Click opens dropdown with latest 5 notifications
"View all" link -> /notifications
useQuery with refetchInterval: 30000 (30 seconds)
```

---

## Phase 11 — Frontend: Pages

All pages use real API data. No mock data anywhere.

### [NEW] LandingPage.tsx (/)

- Hero: full-width cream section; large Playfair Display headline; 2 CTA buttons
- Featured movie row: real trending data from `GET /movies?category=trending`
- "Why CineMatch": 3 brutalist value-prop cards (no emojis)
- Pricing preview: real plan data from `GET /subscriptions/plans`

### [NEW] RegisterPage.tsx (/register)

- Brutalist stacked form (username, email, password, confirm password)
- Real-time password strength indicator (same Zod schema as backend)
- Submit -> "Check your email" success state (no redirect)

### [NEW] LoginPage.tsx (/login)

- emailOrUsername + password
- Account locked: countdown timer from `retryAfter` response field
- ACCOUNT_NOT_VERIFIED: "Resend verification email" button

### [NEW] OnboardingPage.tsx (post-first-login)

- Genre multi-select (min 3 required; real genres from `GET /genres`)
- Optional: rate 3–5 starter movies
- Skip button -> `quiz_completed = false`

### [NEW] HomePage.tsx (/home)

- Sticky navbar: search input, notification bell (badge), avatar dropdown
- Hero banner: first trending movie backdrop
- Movie rows (horizontal scroll + nav controls):
  - Trending / Popular / Top Rated (all users)
  - Recommended for You (auth; label "Explore Popular Movies" if cold-start)
  - Continue Exploring / Your Friends Loved (auth)
- Skeleton placeholders while loading

### [NEW] MovieDetailPage.tsx (/movies/:id)

- Full TMDB backdrop header (w1280)
- Poster + metadata: title, year, runtime, language, genres, TMDB rating, platform rating
- Synopsis, director, cast (horizontal scroll)
- YouTube trailer embed (click-to-play, not autoplay)
- StarRating widget (auth-gated with tooltip)
- Watchlist / Favorites buttons (auth-gated)
- Similar movies row
- Watch history auto-recorded on mount (auth only)

### [NEW] SearchPage.tsx (/search)

- Auto-focused search bar; 300ms debounce
- Filter sidebar: genre multi-select, year range, rating min, language, sort
- Paginated grid (guests: page 1 only)
- Empty state: "No movies found for '[query]'"

### [NEW] RecommendationsPage.tsx (/recommendations)

- Tabs: FOR YOU / TRENDING FOR YOU / CONTINUE EXPLORING / FRIENDS LOVED
- Premium-locked tabs (BECAUSE YOU LIKED / HIDDEN GEMS): lock icon + upgrade CTA
- Explainability text per card (Premium only)
- Refresh button (rate-limited 5/hour)

### [NEW] WatchlistPage.tsx (/watchlist)

- Movie grid with Remove button per card
- Free-tier capacity banner: "X / 50 movies" with upgrade CTA
- Sort: Date Added / Title / Rating
- Empty state with Browse CTA

### [NEW] FavoritesPage.tsx (/favorites)

- Same layout as Watchlist; no capacity cap

### [NEW] ProfilePage.tsx (/profile | /users/:username)

- Own: avatar, username, displayName, bio, stats, Edit link
- Others: conditional display per privacy; relationship buttons; mutual friends count

### [NEW] FriendsPage.tsx (/friends)

- Tabs: Friends / Requests / Blocked
- User search bar at top
- Friends: Remove button per card
- Requests: Accept/Reject (received), Cancel (sent)
- Blocked: Unblock button

### [NEW] PricingPage.tsx (/pricing)

- 3-column plan comparison (real data from `GET /subscriptions/plans`)
- Current plan highlighted "YOUR PLAN"
- Subscribe -> Razorpay checkout modal

### [NEW] BillingPage.tsx (/billing)

- Subscription status banner (plan, renewal date, status)
- Cancel Subscription with confirmation dialog
- Transaction table: date, plan, amount, status, invoice link

### [NEW] SettingsPage.tsx (/settings)

- Account: email, username, Change Password link
- Profile: displayName, bio, avatar upload
- Privacy: all 7 toggles (real `PATCH /users/me/preferences`)
- Notification Preferences
- Danger Zone: Delete Account -> password re-entry modal

### [NEW] AdminDashboardPage.tsx (/admin)

- Stats cards: Total Users / Active Subscribers / MRR / Payment Failures
- User table: search, filter by status, Suspend/Delete with confirmation + reason field
- Subscription list, payment transactions list
- Audit log viewer: filterable, read-only

---

## Phase 12 — Frontend: Route Protection & Auth Flow

### [NEW] useAuth.ts

```typescript
useRequireAuth()       // redirects to /login if not authenticated
useRequireRole('ADMIN') // redirects to /home if wrong role
useSubscriptionGate(feature) // redirects to /pricing if feature requires premium
```

**Route guard table:**

| Route | Guard |
|---|---|
| `/`, `/movies/:id`, `/search` | Public |
| `/watchlist`, `/favorites`, `/recommendations` | requireAuth |
| `/friends`, `/notifications`, `/settings`, `/billing` | requireAuth |
| `/admin` | requireAuth + requireRole('ADMIN') |
| `/login`, `/register` | Redirect to /home if authenticated |

---

## Phase 13 — Cross-Cutting Concerns

### Security middleware (app.ts)

```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      frameSrc: ["https://www.youtube.com"], // trailer embeds
      imgSrc: ["'self'", "https://image.tmdb.org", "https://res.cloudinary.com", "data:"],
    }
  },
  hsts: { maxAge: 31536000, includeSubDomains: true }
}));
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
```

### Error handler

Maps all errors to `{ success: false, error: { code, message, details } }`. Never exposes stack traces in production.

### Health check

```
GET /api/v1/health
-> { "status": "ok", "db": "connected", "cache": "connected", "uptime": 86400 }
```

### Logging

`pino` — structured JSON in production, pretty-print in development.
Never logs: passwords, tokens, secrets, card data, full webhook payloads.

---

## Phase 14 — Testing

### Unit Tests (Vitest)

| Test | Validates |
|---|---|
| `bcrypt.hash` + `bcrypt.compare` | Password hashing |
| JWT generation + expiry | Token lifecycle |
| Refresh token rotation | Old revoked, new issued |
| CBF `cosineSimilarity()` | Returns expected scores |
| Webhook HMAC verification | Valid + invalid signatures |
| Zod schemas | All validators reject/accept correctly |

### Integration Tests (Supertest + test DB)

| Flow | Assertions |
|---|---|
| Register -> verify -> login -> refresh -> logout | Full auth lifecycle |
| Duplicate email/username | 409 response codes |
| Brute-force 5 failures | 429 on 5th attempt |
| Subscription checkout -> verify -> webhook activate | Subscription ACTIVE |
| Duplicate webhook event | 200, no re-processing |
| Admin suspend -> user login | 403 ACCOUNT_SUSPENDED |
| Free user watchlist at 50 items | 403 WATCHLIST_LIMIT_EXCEEDED |
| Premium rec category for free user | 403 SUBSCRIPTION_REQUIRED |

### End-to-End Tests (Playwright)

| Scenario | Priority |
|---|---|
| Register -> verify email -> login -> browse movies | Must Have |
| Hover movie card -> trailer at 800ms, muted | Must Have |
| Rate 5+ movies -> rec refresh -> personalized results | Must Have |
| Subscribe (Razorpay test) -> webhook -> premium access | Must Have |
| Friend request -> accept -> activity feed | Should Have |
| Admin suspend -> user cannot login | Should Have |
| Cancel subscription -> premium retained until period end | Should Have |

---

## Implementation Order Summary

| Phase | Area | Key Output | Depends On |
|---|---|---|---|
| 0 | Infrastructure | Docker, Prisma schema, env, seeds | — |
| 1 | Auth | Register, login, JWT, refresh, logout, reset | Phase 0 |
| 2 | Movies/TMDB | Movie list, detail, search, trailer, 6h sync | Phase 0 |
| 3 | User interactions | Ratings, watchlist, favorites, profile, avatar | Phase 1–2 |
| 4 | Social | Friends, blocks, activity feed | Phase 1–3 |
| 5 | Recommendations | CBF engine, BullMQ jobs, caching | Phase 2–4 |
| 6 | Notifications | In-app + email templates | Phase 1–5 |
| 7 | Payments | Razorpay checkout, webhooks, state machine | Phase 1, 6 |
| 8 | Admin | Dashboard, user mgmt, audit logs | Phase 1–7 |
| 9 | FE Foundation | Axios client, AuthContext, Zustand | Phase 1 |
| 10 | FE Design System | All brutalism components | Phase 9 |
| 11 | FE Pages | All 20 pages wired to real APIs | Phase 9–10 |
| 12 | FE Route Guards | Auth/role/subscription protection | Phase 11 |
| 13 | Cross-cutting | Security headers, error handler, logging, health | All |
| 14 | Testing | Unit + Integration + E2E | All |

---

## Verification Plan

### Automated Tests

```bash
# Start infrastructure
docker compose up -d

# Backend: migrate + seed
cd backend
npx prisma migrate dev
npx prisma db seed

# Unit tests
npx vitest run --coverage

# Integration tests
npx vitest run tests/integration --reporter=verbose

# Frontend: component tests
cd ../frontend
npx vitest run

# E2E (requires full stack running)
cd ..
npx playwright test --reporter=html
```

### Manual Verification Checklist

- [ ] Register -> receive real email -> verify -> login
- [ ] TMDB data loads on home page (real movie posters, titles, ratings)
- [ ] Trailer hover: 800ms delay; muted autoplay; unmute button; single active preview
- [ ] Trailer hover: leave before 800ms -> no preview loads
- [ ] Movie without trailer: no spinner, no error, static clickable card
- [ ] Rate 5+ movies -> rec refresh -> personalized results appear (not trending)
- [ ] Subscribe via Razorpay test mode -> webhook -> ACTIVE subscription
- [ ] Duplicate webhook event -> no double activation
- [ ] Free user at 50 watchlist items -> 403 with upgrade prompt
- [ ] Hidden Gems tab -> 403 for free; visible for premium
- [ ] Admin suspend -> suspended user gets 403 on login
- [ ] All brutalism rules: no border-radius, hard shadows, beige palette, UPPERCASE labels
- [ ] No emojis anywhere in the UI
- [ ] Mobile (2-col grid, hamburger nav), tablet, desktop all work
- [ ] Keyboard navigation; modals trap focus; Escape closes
- [ ] Rate limit: trigger 429 on auth endpoints; Retry-After header present
- [ ] TMDB API key not visible in frontend network requests or source code

---

## Key Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Rec engine language | Node.js (MVP) | Single repo; Python microservice is Phase 2 |
| Access token storage | Memory only (Zustand) | No XSS via localStorage |
| Refresh token storage | httpOnly cookie | XSS-safe; CSRF mitigated with SameSite=Strict |
| Friendship canonical key | (min(id1,id2), max(id1,id2)) | Single DB row for bidirectional relationship |
| TMDB sync strategy | On-demand + 6h background cron | Freshness vs TMDB rate limits |
| Rec cache | Redis TTL 6h + DB persistent | Fast reads; survives Redis restart |
| Email dispatch | Async via BullMQ | Failure never blocks primary user action |
| Webhook idempotency | DB UNIQUE(gateway, event_id) + pre-check | Database-level guarantee |
| Role verification | DB lookup every request | Prevents stale JWT role bypass |
| TMDB key exposure | Backend only | Never in frontend source, responses, or logs |
