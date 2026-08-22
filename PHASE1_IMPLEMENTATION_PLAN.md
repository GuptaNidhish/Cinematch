# CineMatch — Phase 1 Implementation Plan

**Version:** 1.0  
**Date:** August 21, 2026  
**Scope:** Auth · Onboarding Quiz · Vector DB (Qdrant) Recommendations · Home Grid · Hover Trailer · Vector Search · Navbar  
**Out of Scope (deferred):** Social features · Subscriptions/Payments · Admin Dashboard · Notifications

---

## Table of Contents

1. [Architecture Strategy: Dedicated Vector DB (Qdrant) vs SRS §27.8](#1-architecture-strategy-dedicated-vector-db-qdrant-vs-srs-278)
2. [Tech Stack — Phase 1](#2-tech-stack--phase-1)
3. [Phased Build Order](#3-phased-build-order)
4. [Database & Vector Schema — Phase 1](#4-database--vector-schema--phase-1)
5. [API Endpoints — Phase 1](#5-api-endpoints--phase-1)
6. [Movie Embedding & Vector Ingestion Strategy](#6-movie-embedding--vector-ingestion-strategy)
7. [Vector DB (Qdrant): Setup, Indexing, and Query Workflow](#7-vector-db-qdrant-setup-indexing-and-query-workflow)
8. [Navbar Design Rationale](#8-navbar-design-rationale)
9. [Open Questions You Must Decide Before Coding Begins](#9-open-questions-you-must-decide-before-coding-begins)

---

## 1. Architecture Strategy: Dedicated Vector DB (Qdrant) vs SRS §27.8

> **This is the central architectural decision for scaling to 500,000–1,000,000 movies and preparing for Phase 2 Hybrid Recommendations.**

### What the SRS originally recommended (§27.8)

| Phase | SRS Approach | Reason given |
|---|---|---|
| MVP | Node.js weighted-scoring CBF module (in-process) | "CBF is weighted scoring — no ML library needed; avoids polyglot complexity" |
| Phase 2 | Python FastAPI microservice | Needed for matrix factorization (Collaborative Filtering via Surprise) |

### The Vector DB (Qdrant) Architecture

Instead of in-process keyword scoring (SRS) or overloading PostgreSQL's buffer cache with 1M vector index pages (`pgvector`), we use a dedicated, cloud-native Vector Database: **Qdrant**.

```
Browser → Node.js API (Express + Prisma)
              ├── Read/Write OLTP: Auth, Ratings, Watchlist, Movie Details → PostgreSQL
              ├── Fast Cache: Recommendations, Sessions, Rate Limits → Redis
              └── Vector Search & Filter: Cosine Similarity, Top-K, Exclusions → Qdrant Vector DB
```

### Why Vector DB (Qdrant) is the Superior Choice for 5–10 Lakh Movies

1. **Dedicated Vector Indexing & Memory Offloading**:
   - 1,000,000 vectors of 384 dimensions require ~2GB of RAM for an HNSW graph. In `pgvector`, this directly competes with PostgreSQL’s table cache and transactions. In Qdrant, vectors and payloads are memory-mapped on SSD/RAM in a specialized vector engine with scalar quantization support.
2. **Integrated Single-Pass Payload Filtering**:
   - Qdrant allows filtering by metadata (e.g., exclude already rated movie IDs, filter by genre or minimum release year) *during* the graph traversal, rather than inefficient pre/post-filtering.
3. **Atomic Upserts & Instant Ingestion**:
   - When new movies are synced from TMDB, they are immediately upserted via REST/gRPC API. Unlike FAISS, there is zero index rebuild downtime.
4. **Seamless Phase 2 Hybrid Expansion**:
   - In Phase 2, when collaborative filtering (Two-Tower / Matrix Factorization) is introduced, the Python ML training pipeline can directly interact with Qdrant to generate candidates or store user/item dual embeddings without any architectural overhaul of the primary database.

---

---

## 2. Tech Stack — Phase 1

Following SRS §27 except where noted.

| Layer | Choice | SRS Alignment |
|---|---|---|
| **Frontend** | React 18 + Vite + TypeScript + React Router v6 | ✅ SRS §27.1 |
| **UI / Styling** | Tailwind CSS + shadcn/ui | ✅ Consistent with dark-mode aesthetic |
| **Server state** | TanStack Query (React Query v5) | ✅ SRS §27.6 |
| **Client state** | Zustand | ✅ SRS §27.6 |
| **Backend** | Node.js + Express + TypeScript | ✅ SRS §27.2 |
| **ORM / Primary DB** | Prisma + PostgreSQL 16 (OLTP only) | ✅ SRS §27.3 & §27.5 |
| **Vector Database** | **Qdrant** (Docker locally, Managed Cloud in prod) + `@qdrant/js-client-rest` SDK | ⚠️ **Modern Vector Architecture** — scalable to 1M+ vectors without taxing PostgreSQL |
| **Embedding Pipeline** | Python batch worker (`sentence-transformers`) OR Node.js ONNX (`@xenova/transformers`) | ⚠️ **New — not in SRS** — batch encodes metadata into 384-dim vectors |
| **Cache / Rate Limits** | Redis (Upstash in prod, Docker locally) | ✅ SRS §14.2 |
| **Email** | Nodemailer + Ethereal (dev), SendGrid (prod) | ✅ SRS §27.7 |
| **Avatar storage** | Cloudinary (free tier) | ✅ SRS §27.9 |
| **Hosting** | Vercel (frontend) + Render/Railway (Node backend + PostgreSQL) + Qdrant Cloud + Upstash Redis | ✅ Production-ready architecture |
| **Validation** | Zod (backend) | ✅ SRS D-008 |
| **Password hashing** | bcrypt, cost factor 12 | ✅ SRS §13.1 |
| **JWT** | HS256, access 15 min, refresh 7 days | ✅ SRS A-005/006, D-### Step 1 — Project Scaffold & Infra

**What:** Monorepo structure (`/frontend`, `/backend`, `/jobs`), Docker Compose (Postgres + Redis + Qdrant), environment variable templates, Prisma schema for Phase 1 tables, ESLint + Prettier, health check endpoint.

**Docker Compose includes:**
```yaml
services:
  postgres:
    image: postgres:16
    ports: ["5432:5432"]
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
  qdrant:
    image: qdrant/qdrant:latest
    ports: ["6333:6333", "6334:6334"]
    volumes:
      - ./qdrant_data:/qdrant/storage
```

**Testable:** `GET /api/v1/health` returns `{ status: "ok", db: "connected", cache: "connected", vectorDb: "connected" }`.

---

### Step 2 — Auth

**What:** Register, email verification, login, JWT (access + refresh), refresh rotation, logout, forgot/reset password, rate limiting on auth endpoints. Follows SRS FR-AUTH-001 through FR-AUTH-006 and FR-AUTH-010 fully.

**Key behaviors from SRS to preserve:**
- bcrypt cost 12; passwords never in responses or logs.
- Registration returns HTTP 201; does NOT issue access token until email verified.
- Login issues access token in body + refresh token in `httpOnly` cookie.
- Refresh token rotation: each use issues a new one and revokes the old; revoked-token reuse triggers all-session revocation (SRS BR-008).
- Lockout after 5 consecutive failures in 15 min → 15-min lock (SRS BR-004).
- `POST /auth/forgot-password` always returns HTTP 200 regardless of whether email exists (SRS §13.12).

**Testable:** Full registration → verify → login → refresh → logout integration test.

---

### Step 3 — TMDB Ingestion & Movie Cache

**What:** A background sync job that pulls Trending (weekly), Popular, Top-Rated from TMDB and upserts into the PostgreSQL `movies` table. Also populates `genres`, `movie_genres`, `movie_cast`, `movie_keywords`. Stores `trailer_key` and sets `has_trailer`.

**Testable:** After running the ingestion job, `GET /api/v1/movies?category=trending` returns ≥ 10 movies with valid poster paths and `has_trailer` flags.

---

### Step 4 — Embedding Generation & Qdrant Upsert (Batch Pipeline)

**What:** An embedding worker (Python with `sentence-transformers` for high throughput on 500k–1M records, or Node.js `@xenova/transformers`) that encodes movie metadata into 384-dimensional vectors and upserts them directly into the Qdrant `movies` collection.

**Composite Text Input:**
```
{title}. {overview}. Genres: {genre1}, {genre2}. 
Cast: {actor1}, {actor2}, {actor3}. Director: {director}. 
Keywords: {kw1}, {kw2}, {kw3}. Year: {release_year}. 
Language: {original_language}.
```

**Qdrant Point Structure:**
```json
{
  "id": "movie_uuid_here",
  "vector": [0.024, -0.019, 0.088, ...],
  "payload": {
    "tmdb_id": 157336,
    "title": "Interstellar",
    "genres": [18, 878],
    "release_year": 2014,
    "popularity": 145.2,
    "original_language": "en"
  }
}
```

**Testable:** In Qdrant Web UI (or via `GET http://localhost:6333/collections/movies`), collection shows `points_count` matching ingested movies.

---

### Step 5 — Vector Search Service Layer (Node.js)

**What:** Initialize `@qdrant/js-client-rest` in the Node.js backend to provide high-performance similarity search and recommendation primitives.

```typescript
// backend/src/services/vectorSearch.service.ts
import { QdrantClient } from '@qdrant/js-client-rest';

const qdrant = new QdrantClient({ url: process.env.QDRANT_URL || 'http://localhost:6333' });

export async function findSimilarByVector(
  vector: number[],
  topK: number = 20,
  excludeMovieIds: string[] = []
) {
  return await qdrant.search('movies', {
    vector,
    limit: topK,
    filter: excludeMovieIds.length > 0 ? {
      must_not: [{ has_id: excludeMovieIds }]
    } : undefined
  });
}

export async function findSimilarByMovieId(
  movieId: string,
  topK: number = 20
) {
  return await qdrant.recommend('movies', {
    positive: [movieId],
    limit: topK
  });
}
```

**Testable:** Calling `findSimilarByMovieId(interstellarId)` returns top 20 science-fiction/drama movies with cosine scores > 0.70.

---

### Step 6 — Onboarding Preference Quiz

**What:** After first login (when `quiz_completed = false`), user selects top genres, actors, era, and tone.
1. The backend queries representative vectors matching the selected criteria from Qdrant.
2. Calculates the centroid (mean vector), normalizes it, and saves it in `user_preference_vectors`.
3. Calls Qdrant with this user vector to pre-compute the first batch of recommendations.

**Testable:** Completing the quiz saves `user_preferences` and populates personalized recommendations immediately.

---

### Step 7 — Recommendation Serving Endpoint

**What:** `GET /api/v1/recommendations`
1. Check Redis cache (`recommendations:{userId}`).
2. If cache miss:
   - Retrieve user preference vector from PostgreSQL.
   - Query Qdrant with `findSimilarByVector(userVector, 20, ratedMovieIds)`.
   - Hydrate returned IDs with movie metadata from PostgreSQL / Redis.
   - Cache results in Redis (TTL 6h).
3. Return top-20 recommended movies to client.

**Testable:** `GET /recommendations?category=FOR_YOU` returns personalized movie list in < 20ms.

---

### Step 8 — Home Page Movie Grid (Frontend)

**What:** Renders horizontal rows: Trending, Popular, Top Rated, and the personalized "Recommended for You" row for authenticated users with skeleton loading states.

---

### Step 9 — Hover-to-Trailer

**What:** 800ms debounce hover on movie cards autoplays muted YouTube trailer preview directly inside the card (FR-MOV-004).

---

### Step 10 — Vector Search ("Similar to this movie")

**What:**
1. User types in search bar → `GET /search/movies?q={query}` (searches PostgreSQL metadata).
2. User selects a movie → `GET /movies/:id/similar` calls Qdrant's `recommend()` API with target movie point ID.
3. Renders instant semantic matches in a "More Like This" row.

**Testable:** Searching "Inception" and selecting it returns movies with semantically similar embeddings (Sci-Fi, mind-bending thrillers), not just title keyword matches.

---

### Step 11 — Supporting Pages (Frontend)

In order of dependency:

1. **Watchlist page** (`/watchlist`) — requires auth, CRUD for watchlist items.
2. **Favorites page** (`/favorites`) — requires auth, CRUD, feeds recommendation signals.
3. **Movie Detail page** (`/movies/:id`) — poster, metadata, trailer embed, similar movies row, watchlist/favorite/rating buttons (auth-gated with tooltip for guests).
4. **Ratings** — 1–5 stars widget on movie detail page; triggers recommendation cache invalidation.
5. **Profile panel** — avatar + username + basic info accessible from navbar avatar click.
6. **Settings page** (`/settings`) — profile edit (display name, bio, avatar upload), password change.

---

## 4. Database Schema — Phase 1 Only

Trimmed from SRS §8.1 — includes only what Phase 1 features require. Out-of-scope tables (subscriptions, payments, friends, notifications, admin) are **excluded**.

### `users`

Identical to SRS §8.1. All columns included; they are all needed for auth, profile, and the quiz flag.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | `gen_random_uuid()` |
| `username` | VARCHAR(30) UNIQUE | 3–30 chars, alphanumeric + underscore |
| `email` | VARCHAR(255) UNIQUE | validated format |
| `password_hash` | VARCHAR(255) | bcrypt cost 12 |
| `display_name` | VARCHAR(100) | nullable |
| `bio` | TEXT | max 500 chars, nullable |
| `avatar_url` | TEXT | nullable |
| `role` | ENUM('USER','ADMIN') | default 'USER' |
| `status` | ENUM('PENDING_VERIFICATION','ACTIVE','SUSPENDED','DELETED') | default 'PENDING_VERIFICATION' |
| `email_verified` | BOOLEAN | default false |
| `email_verified_at` | TIMESTAMPTZ | nullable |
| `failed_login_count` | INTEGER | default 0 |
| `locked_until` | TIMESTAMPTZ | nullable |
| `quiz_completed` | BOOLEAN | default false — Phase 1 critical |
| `last_login_at` | TIMESTAMPTZ | nullable |
| `created_at` | TIMESTAMPTZ | NOW() |
| `updated_at` | TIMESTAMPTZ | NOW() |
| `deleted_at` | TIMESTAMPTZ | nullable |

**Indexes:** `email`, `username`, `status`

---

### `refresh_tokens`

Identical to SRS §8.1. Required for refresh rotation and logout.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK → users | |
| `token_hash` | VARCHAR(255) | SHA-256 hash of the raw token |
| `expires_at` | TIMESTAMPTZ | |
| `revoked_at` | TIMESTAMPTZ | nullable |
| `created_at` | TIMESTAMPTZ | |

---

### `email_verification_tokens` *(not in SRS §8.1 explicitly)*

> SRS described the flow but did not define this table. Phase 1 needs it.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK → users | |
| `token_hash` | VARCHAR(255) | SHA-256 of the raw token sent in email |
| `expires_at` | TIMESTAMPTZ | NOW() + 24h |
| `used_at` | TIMESTAMPTZ | nullable — set on first use |
| `created_at` | TIMESTAMPTZ | |

---

### `password_reset_tokens` *(not in SRS §8.1 explicitly)*

> Same rationale as above.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK → users | |
| `token_hash` | VARCHAR(255) | |
| `expires_at` | TIMESTAMPTZ | NOW() + 1h |
| `used_at` | TIMESTAMPTZ | nullable |
| `created_at` | TIMESTAMPTZ | |

---

### `movies`

From SRS §8.1 — full table used.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tmdb_id` | INTEGER UNIQUE | TMDB movie ID |
| `title` | VARCHAR(500) | |
| `original_title` | VARCHAR(500) | nullable |
| `overview` | TEXT | synopsis, used in embedding |
| `poster_path` | TEXT | TMDB path; prefix with `https://image.tmdb.org/t/p/w500` |
| `backdrop_path` | TEXT | nullable |
| `release_date` | DATE | nullable |
| `runtime` | INTEGER | minutes, nullable |
| `original_language` | VARCHAR(10) | ISO code |
| `tmdb_rating` | DECIMAL(3,1) | nullable |
| `tmdb_vote_count` | INTEGER | nullable |
| `platform_rating` | DECIMAL(3,2) | CineMatch aggregate, nullable initially |
| `has_trailer` | BOOLEAN | default false |
| `trailer_key` | VARCHAR(255) | YouTube key, nullable |
| `popularity` | DECIMAL(10,3) | TMDB popularity score |
| `is_adult` | BOOLEAN | default false |
| `cached_at` | TIMESTAMPTZ | last TMDB sync time |
| `created_at` | TIMESTAMPTZ | |

**Indexes:** `tmdb_id` (UNIQUE), `popularity DESC`, `release_date`, `title`

---

### `genres`

From SRS §8.1. Seeded from `GET /genre/movie/list` at startup.

| Column | Type |
|---|---|
| `id` | INTEGER PK (TMDB genre ID) |
| `name` | VARCHAR(100) |

---

### `movie_genres`

From SRS §8.1. Junction table.

| Column | Type |
|---|---|
| `movie_id` | UUID FK → movies |
| `genre_id` | INTEGER FK → genres |

**PK:** `(movie_id, genre_id)`

---

### `movie_cast` *(new — not in SRS §8.1)*

> **Deviation:** SRS did not define a dedicated cast table. Phase 1 needs this for (a) onboarding quiz actor typeahead and (b) embedding construction.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `movie_id` | UUID FK → movies | |
| `person_tmdb_id` | INTEGER | TMDB person ID |
| `name` | VARCHAR(255) | Actor or director name |
| `role` | ENUM('ACTOR','DIRECTOR') | |
| `character_name` | VARCHAR(255) | nullable (directors have no character) |
| `order` | INTEGER | billing order for actors |
| `created_at` | TIMESTAMPTZ | |

**Indexes:** `movie_id`, `name` (for typeahead search), `person_tmdb_id`

---

### `movie_keywords` *(new — not in SRS §8.1)*

> Needed for embedding construction and mood/tone quiz mapping.

| Column | Type | Notes |
|---|---|---|
| `movie_id` | UUID FK → movies | |
| `keyword` | VARCHAR(255) | TMDB keyword string |

**PK:** `(movie_id, keyword)`

---

### `movie_embeddings` *(Vector DB Collection: `movies` in Qdrant)*

> **Architectural Note:** In the Vector DB approach, movie vectors and search payloads are stored directly in **Qdrant** in the `movies` collection to keep PostgreSQL pure OLTP. If a local reference is desired in PostgreSQL, a lightweight reference table can be kept:

| Column | Type | Notes |
|---|---|---|
| `movie_id` | UUID PK FK → movies | 1:1 with movies |
| `qdrant_point_id` | UUID | Matching point ID in Qdrant |
| `model_version` | VARCHAR(100) | e.g. `all-MiniLM-L6-v2-v1` |
| `embedded_at` | TIMESTAMPTZ | Timestamp vector was synced to Qdrant |

---

### `user_preferences`

From SRS §8.1 — extended for Phase 1 quiz fields.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID UNIQUE FK → users | |
| `preferred_genres` | INTEGER[] | Array of genre IDs from quiz |
| `preferred_languages` | TEXT[] | nullable — reserved for future use |
| `preferred_cast` | TEXT[] | Names from quiz question 2 |
| `preferred_era` | VARCHAR(20) | e.g. `'1990s'`, `'any'` |
| `preferred_moods` | TEXT[] | e.g. `['feel-good', 'thrilling']` |
| `updated_at` | TIMESTAMPTZ | |

> **Deviation:** SRS §8.1 only had `preferred_genres` and `preferred_languages`. Phase 1 adds `preferred_cast`, `preferred_era`, `preferred_moods` for the 4-question quiz.

---

### `user_preference_vectors` *(PostgreSQL Cache Table)*

> Stores the user's latest computed dense preference vector (float array / JSONB) in PostgreSQL for fast retrieval and cache invalidation before querying Qdrant.

| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID PK FK → users | |
| `vector` | JSONB / FLOAT4[] | 384-dim normalized float array representing user profile |
| `signal_count` | INTEGER | Number of signals (ratings + favorites) used to build this vector |
| `updated_at` | TIMESTAMPTZ | Invalidated when new ratings/favorites arrive |

---

### `ratings`

From SRS §8.1, unchanged.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK → users | |
| `movie_id` | UUID FK → movies | |
| `rating` | DECIMAL(2,1) | 1.0–5.0 (per SRS D-001 recommendation) |
| `created_at` | TIMESTAMPTZ | |
| `updated_at` | TIMESTAMPTZ | |

**Constraints:** `UNIQUE(user_id, movie_id)` · **Indexes:** `user_id`, `movie_id`

---

### `favorites`

From SRS §8.1, unchanged.

| Column | Type |
|---|---|
| `id` | UUID PK |
| `user_id` | UUID FK → users |
| `movie_id` | UUID FK → movies |
| `created_at` | TIMESTAMPTZ |

**Constraints:** `UNIQUE(user_id, movie_id)` · **Index:** `user_id`

---

### `watchlist`

From SRS §8.1, unchanged.

| Column | Type |
|---|---|
| `id` | UUID PK |
| `user_id` | UUID FK → users |
| `movie_id` | UUID FK → movies |
| `created_at` | TIMESTAMPTZ |

**Constraints:** `UNIQUE(user_id, movie_id)` · **Index:** `user_id`

---

### `recommendations`

From SRS §8.1. Phase 1 uses `category = 'FOR_YOU'` only.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK → users | |
| `movie_id` | UUID FK → movies | |
| `category` | VARCHAR(100) | `'FOR_YOU'` in Phase 1 |
| `score` | DECIMAL(5,4) | Cosine similarity score from Qdrant search |
| `reason_movie_id` | UUID FK → movies | nullable — for Phase 2 explainability |
| `reason_text` | TEXT | nullable |
| `computed_at` | TIMESTAMPTZ | |

**Indexes:** `(user_id, category)`, `computed_at`

---

### `watch_history`

From SRS §8.1. Recorded when a user visits a movie detail page.

| Column | Type |
|---|---|
| `id` | UUID PK |
| `user_id` | UUID FK → users |
| `movie_id` | UUID FK → movies |
| `viewed_at` | TIMESTAMPTZ |

**Retention:** 100 most recent per user (SRS A-016). **Indexes:** `user_id`, `viewed_at`

---

### Tables explicitly excluded from Phase 1

| Table | Reason deferred |
|---|---|
| `subscriptions` | Payments out of scope |
| `subscription_plans` | Payments out of scope |
| `payment_transactions` | Payments out of scope |
| `payment_webhook_events` | Payments out of scope |
| `friendships` | Social out of scope |
| `friend_requests` | Social out of scope |
| `blocks` | Social out of scope |
| `notifications` | Notifications out of scope |
| `audit_logs` | Admin out of scope |

---

## 5. API Endpoints — Phase 1

Base URL: `/api/v1`  
Auth convention: `Authorization: Bearer <access_token>` (SRS §9)  
Error format: follows SRS §9.14 exactly.

### 5.1 Auth (SRS §9.1 — included in full)

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/auth/register` | No | SRS FR-AUTH-001 |
| POST | `/auth/verify-email` | No | SRS FR-AUTH-002 |
| POST | `/auth/resend-verification` | No | SRS FR-AUTH-002 fallback |
| POST | `/auth/login` | No | SRS FR-AUTH-003 |
| POST | `/auth/logout` | Yes | SRS FR-AUTH-005 |
| POST | `/auth/refresh` | No (cookie) | SRS FR-AUTH-004 |
| POST | `/auth/forgot-password` | No | SRS FR-AUTH-006 |
| POST | `/auth/reset-password` | No | SRS FR-AUTH-006 |

---

### 5.2 Users (subset of SRS §9.2)

| Method | Endpoint | Auth | Phase 1 Need |
|---|---|---|---|
| GET | `/users/me` | Yes | Profile panel in navbar |
| PATCH | `/users/me` | Yes | Settings — display name, bio |
| POST | `/users/me/avatar` | Yes | Settings — avatar upload |
| PATCH | `/users/me/password` | Yes | Settings — password change |
| GET | `/users/me/preferences` | Yes | Onboarding quiz — pre-fill if returning |
| PATCH | `/users/me/preferences` | Yes | Onboarding quiz — save answers |

> **Excluded from Phase 1:** `DELETE /users/me`, `GET /users/search`, `GET /users/:username` (social features not yet needed).

---

### 5.3 Onboarding *(new — not in SRS §9)*

> **Deviation:** SRS §9 referenced `POST /onboarding/preferences` only in the traceability matrix. Formalizing it here.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/onboarding/quiz-data` | Yes | Returns genres list + cast typeahead seed |
| POST | `/onboarding/complete` | Yes | Saves quiz answers, sets `quiz_completed = true`, triggers preference vector computation |
| POST | `/onboarding/skip` | Yes | Sets `quiz_completed = false`, routes to home with trending fallback |

---

### 5.4 Movies (subset of SRS §9.3)

| Method | Endpoint | Auth | Phase 1 Need |
|---|---|---|---|
| GET | `/movies` | No | Home page rows (trending, popular, top_rated) |
| GET | `/movies/:id` | No | Movie detail page |
| GET | `/movies/:id/similar` | No | **Vector DB-powered** — calls Qdrant `recommend()` API to find nearest movie vectors |
| GET | `/genres` | No | Genre list for onboarding quiz |

> **Deviation:** SRS §9.3 `/movies/:id/similar` was intended to proxy TMDB's similar movies. In Phase 1, this endpoint queries Qdrant's high-speed vector index for nearest semantic neighbors instead.

> **Excluded:** `GET /movies/:id/trailer` (trailer key already in movie record), `GET /movies/genre/:genreId` (deferred).

---

### 5.5 Search (subset of SRS §9.4)

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/search/movies` | No | Text search to find a movie; debounced 300ms client-side |

> **Clarification:** This returns movies for the user to *select from*. Selecting a movie then triggers `/movies/:id/similar` for Qdrant vector recommendations. This is not simple text keyword matching.

> **Excluded:** `GET /search/users` (social — deferred).

---

### 5.6 Recommendations (subset of SRS §9.5)

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/recommendations` | Yes | Returns `FOR_YOU` category; Redis-cached (TTL 6h); cold-start fallback to trending |
| POST | `/recommendations/refresh` | Yes | Triggers recompute; rate limited 5/user/hour |

> **Deviation:** SRS §9.5 listed multiple category options. Phase 1 only implements `FOR_YOU`. Other categories deferred.

---

### 5.7 Watchlist (SRS §9.6 — full)

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/watchlist` | Yes |
| POST | `/watchlist` | Yes |
| DELETE | `/watchlist/:movieId` | Yes |

Enforces 50-item limit (all Phase 1 users are "free" tier — no subscription tiers yet).

---

### 5.8 Favorites (SRS §9.7 — full)

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/favorites` | Yes |
| POST | `/favorites` | Yes |
| DELETE | `/favorites/:movieId` | Yes |

Adding a favorite triggers preference vector recomputation (async background job).

---

### 5.9 Ratings (SRS §9.8 — full)

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/ratings` | Yes |
| POST | `/ratings` | Yes |
| PATCH | `/ratings/:movieId` | Yes |
| DELETE | `/ratings/:movieId` | Yes |

Rating ≥ 4 or ≤ 2 triggers preference vector and recommendation cache invalidation.

---

### 5.10 Health

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/health` | No |

Returns: `{ status, db, cache, vectorDb, uptime }` — includes Qdrant cluster connectivity check.

---

### Endpoints excluded from Phase 1

| SRS Section | Endpoint group | Reason |
|---|---|---|
| §9.9 | All `/friends/*` | Social — deferred |
| §9.10 | All `/notifications/*` | Notifications — deferred |
| §9.11 | All `/subscriptions/*` | Payments — deferred |
| §9.12 | All `/payments/*` | Payments — deferred |
| §9.13 | All `/admin/*` | Admin — deferred |

---

## 6. Movie Embedding Strategy

### What metadata feeds the vector

Each movie's embedding is derived from a single composite text string:

```
{title}. {overview}. 
Genres: {genre_name_1}, {genre_name_2}. 
Cast: {actor_1}, {actor_2}, {actor_3}. 
Director: {director_name}. 
Keywords: {keyword_1}, {keyword_2}, ..., {keyword_N}. 
Year: {release_year}. Language: {original_language}.
```

This captures:
- **Semantic content** (overview, title) — most differentiating signal
- **Genre tags** — strongest categorical signal
- **Cast and director** — satisfies quiz question 2 and FR-REC-001
- **Keywords** — TMDB's curated thematic tags ("psychological thriller", "time travel") — critical for mood/tone similarity
- **Era and language** — helps separate temporally and culturally distinct films

### When it happens

| Trigger | Action |
|---|---|
| Manual seed (once, after initial TMDB ingest) | Run `generateEmbeddings.job.ts` for all movies in DB |
| Daily cron (after TMDB sync job) | Generate embeddings for any movies added since last run |
| Movie detail first-access (on-demand) | If movie fetched from TMDB on-demand and embedding is missing, queue generation; serve trending fallback until embedding is ready |

### Embedding freshness

Embeddings do **not** need regeneration when TMDB ratings update. The text content (overview, cast, keywords) is essentially static once a movie is released. Regenerate only when:
- The embedding model changes (bump `model_version` in `movie_embeddings`).
- TMDB significantly updates overview or keywords for a movie (rare — manual trigger).

---

## 7. Vector DB (Qdrant): Setup, Indexing, and Query Workflow

### Collection Setup

Initialize the `movies` collection in Qdrant with Cosine distance:

```typescript
// backend/src/scripts/initQdrant.ts
import { QdrantClient } from '@qdrant/js-client-rest';

const client = new QdrantClient({ url: process.env.QDRANT_URL || 'http://localhost:6333' });

async function setupCollection() {
  const collections = await client.getCollections();
  const exists = collections.collections.some(c => c.name === 'movies');
  
  if (!exists) {
    await client.createCollection('movies', {
      vectors: {
        size: 384, // all-MiniLM-L6-v2 dimension
        distance: 'Cosine'
      },
      optimizers_config: {
        default_segment_number: 2
      },
      hnsw_config: {
        m: 16,
        ef_construct: 100,
        full_scan_threshold: 10000
      }
    });

    // Create payload index for fast category / exclusion filtering
    await client.createPayloadIndex('movies', {
      field_name: 'genres',
      field_schema: 'integer'
    });
    await client.createPayloadIndex('movies', {
      field_name: 'release_year',
      field_schema: 'integer'
    });
  }
}
```

---

### Ingestion & Point Upserting

Each movie vector is upserted with its associated metadata payload:

```typescript
// Example batch upsert
await client.upsert('movies', {
  wait: true,
  points: batch.map(movie => ({
    id: movie.id, // Movie UUID
    vector: movie.embedding, // 384 float numbers
    payload: {
      tmdb_id: movie.tmdb_id,
      title: movie.title,
      genres: movie.genre_ids,
      release_year: new Date(movie.release_date).getFullYear(),
      popularity: movie.popularity,
      original_language: movie.original_language
    }
  }))
});
```

---

### Core Query Primitives (Node.js SDK)

#### 1. User Recommendations (Vector Search + Exclusions)
```typescript
export async function getRecommendations(
  userVector: number[],
  excludeMovieIds: string[],
  topK: number = 20
) {
  const response = await client.search('movies', {
    vector: userVector,
    limit: topK,
    filter: excludeMovieIds.length > 0 ? {
      must_not: [{ has_id: excludeMovieIds }]
    } : undefined,
    with_payload: true
  });
  return response.map(hit => ({
    movieId: hit.id as string,
    score: hit.score,
    payload: hit.payload
  }));
}
```

#### 2. "Similar to this Movie" (Native Recommend API)
```typescript
export async function getSimilarMovies(
  movieId: string,
  topK: number = 20
) {
  const response = await client.recommend('movies', {
    positive: [movieId],
    limit: topK,
    with_payload: true
  });
  return response.map(hit => ({
    movieId: hit.id as string,
    score: hit.score,
    payload: hit.payload
  }));
}
```

---

### Scalability & Memory Management for 5–10 Lakh Movies

- **Memory Efficiency**: 1M points × 384 dimensions in fp32 ≈ 1.5 GB raw vectors. Qdrant supports **Scalar Quantization (int8)**, reducing RAM footprint to ~400 MB with negligible precision loss.
- **On-Disk Payload Storage**: Store raw text and auxiliary payloads on disk while keeping HNSW index in RAM for sub-5ms latency.
- **Live Incremental Updates**: Daily TMDB cron runs `client.upsert()`, which incorporates new vectors in real-time without locking queries.

---

### Environments

| Environment | Qdrant Setup |
|---|---|
| **Local Dev** | Runs in Docker Compose (`qdrant/qdrant:latest`) on `localhost:6333` |
| **Production** | Managed **Qdrant Cloud** cluster (Free 1GB cluster or Dedicated) OR self-hosted container on Railway/Render |

---

## 8. Navbar Design Rationale

Required: Logo, avatar (profile panel), Watchlist link. Proposed additions below with justification.

### Proposed Phase 1 Navbar

```
[CineMatch Logo]    [___ Search movies ___]    [Watchlist]    [Ratings ★]    [Avatar ▼]
```

| Element | Justification for Phase 1 |
|---|---|
| **Logo** | Navigation anchor — required. |
| **Search bar (center)** | Search is a core Phase 1 feature (Step 10) and the entry point for vector-search recommendations. Center placement is the most discoverable position (matches SRS §11.3 authenticated nav). |
| **Watchlist link** | Required by prompt. Also a key recommendation signal — users should easily access and manage it. |
| **Ratings (★)** | Shortcut to the user's rated movies. Justified for Phase 1 **specifically** because ratings are the **primary input to recalculate the user preference vector** — the more movies a user rates, the better their vector profile becomes and the more accurately Qdrant surfaces similar content. |
| **Avatar dropdown** | Required by prompt. Shows display name, avatar, email; links to Settings and Logout. Profile editing lives in `/settings`, not the dropdown. |

### Not included in Phase 1 navbar

| Element | Reason |
|---|---|
| Notification bell | Notifications out of scope |
| Friends link | Social out of scope |
| Theme toggle | In `/settings` for Phase 1; promote to navbar in Phase 2 |
| Upgrade/subscription badge | Payments out of scope |

---

## 9. Open Questions You Must Decide Before Coding Begins

---

### Q1 — Embedding Model & Batch Worker Runtime

**Choice:** Local batch worker using Python `sentence-transformers` (fastest for 500k–1M records) vs Node.js ONNX (`@xenova/transformers`)?

**Recommendation:** Use a standalone Python script / batch worker with `sentence-transformers` for bulk encoding (500k–1M records take advantage of GPU/multiprocessing), then stream points directly into Qdrant. The main backend remains Node.js Express.

---

### Q2 — Qdrant Hosting Mode for Production

**Choice:** Managed **Qdrant Cloud** (Free 1GB cluster for development, managed scaling) vs **Self-hosted Docker container** on Render/Railway/DigitalOcean?

**Recommendation:** Start with Qdrant Cloud Free Tier for development and staging, or run Qdrant via Docker Compose locally. Transition to a dedicated cloud cluster when movie count crosses 500,000.

---

### Q3 — Search Scope: Local DB Only or TMDB API Proxy?

**Question:** Should `GET /search/movies?q={query}` search only the locally ingested movies, or proxy to TMDB's search API (full catalogue)?

**Recommendation:** Search local PostgreSQL catalogue for Phase 1. This guarantees that any selected movie already has an embedded vector in Qdrant for instant "Similar Movies" recommendations.

---

### Q4 — Rating Scale: 1–5 or 1–10?

**Recommendation (SRS D-001):** 1–5 stars. Standard, intuitive UX. Rating $\ge 4.0$ provides positive signal weight, $\le 2.0$ provides negative penalty when updating user vector.

---

### Q5 — Watchlist Limit: Enforce 50 in Phase 1?

**Recommendation:** Enforce the 50-item limit now (SRS A-012) to match future free tier specifications without requiring data migrations later.

---

### Q6 — Onboarding Quiz Route & Experience

**Recommendation:** Full-page onboarding route (`/onboarding`) shown after first login with an explicit "Skip for now" button.

---

*End of Phase 1 Implementation Plan*

