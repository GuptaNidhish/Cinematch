# CineMatch — Phase 1 Implementation Plan

**Version:** 1.0  
**Date:** August 21, 2026  
**Scope:** Auth · Onboarding Quiz · FAISS-backed Recommendations · Home Grid · Hover Trailer · Vector Search · Navbar  
**Out of Scope (deferred):** Social features · Subscriptions/Payments · Admin Dashboard · Notifications

---

## Table of Contents

1. [Architecture Deviation: FAISS vs SRS §27.8](#1-architecture-deviation-faiss-vs-srs-278)
2. [Tech Stack — Phase 1](#2-tech-stack--phase-1)
3. [Phased Build Order](#3-phased-build-order)
4. [Database Schema — Phase 1 Only](#4-database-schema--phase-1-only)
5. [API Endpoints — Phase 1](#5-api-endpoints--phase-1)
6. [Movie Embedding Strategy](#6-movie-embedding-strategy)
7. [FAISS Index: Build, Store, Reload](#7-faiss-index-build-store-reload)
8. [Navbar Design Rationale](#8-navbar-design-rationale)
9. [Open Questions You Must Decide Before Coding Begins](#9-open-questions-you-must-decide-before-coding-begins)

---

## 1. Architecture Deviation: FAISS vs SRS §27.8

> **This is the single most structurally significant decision in Phase 1. Read this section first.**

### What the SRS originally recommended (§27.8)

| Phase | SRS Approach | Reason given |
|---|---|---|
| MVP | Node.js weighted-scoring CBF module (in-process) | "CBF is weighted scoring — no ML library needed; avoids polyglot complexity" |
| Phase 2 | Python FastAPI microservice | Needed for matrix factorization (Collaborative Filtering via Surprise) |

### What you're asking for instead

Use **FAISS similarity search over precomputed movie embeddings** as the recommendation engine starting in Phase 1.

### What this implies — explicitly

**1. You now have a Python service in Phase 1, not Phase 2.**

FAISS is a C++ library with a Python binding (`faiss-cpu` / `faiss-gpu`). It has no stable Node.js binding suitable for production. This means you must introduce a **Python FastAPI microservice** now. The SRS called this "polyglot complexity" it wanted to defer — you are choosing to take on that complexity in Phase 1. That's fine, but you should know it upfront.

**2. The Node.js backend does not talk to FAISS directly.**

The main Node.js/Express backend will call the Python service over HTTP (internal network). Concretely:

```
Browser → Node.js API (Express)
              ↓ internal HTTP POST /recommend
         Python FastAPI (FAISS service)
              ↓ reads
         FAISS index file + movie_embeddings table in PostgreSQL
```

The Python service is not user-facing. It accepts internal requests only (no JWT, no CORS — network-level isolation is sufficient for Phase 1).

**3. Embeddings must be generated before the FAISS index can be built.**

The SRS-recommended CBF worked on raw TMDB metadata (genres, cast keywords) at score time. FAISS requires dense float vectors upfront, generated offline as a batch job. This adds a data pipeline step that the SRS did not include:

```
TMDB ingest → store metadata in PostgreSQL → embedding generation batch job
→ store vectors in movie_embeddings table → build FAISS index → serve queries
```

**4. The user preference vector must also be a dense float vector.**

Instead of a weighted keyword overlap score (SRS §FR-REC-002), you build a **user vector** by taking a weighted average of the embedding vectors of movies the user has liked (rating ≥ 4, or favorited), downweighting vectors of movies they disliked (rating ≤ 2). This vector is then used as the query to FAISS.

For onboarding quiz cold-start (no ratings yet): construct the user vector from the genre/cast/era preferences they selected, by finding the centroid of embeddings of representative movies for those preferences (e.g. top-rated movies in each selected genre).

**5. The "similar movies" search feature is trivially supported.**

When the user searches and selects a movie, you simply use that movie's stored embedding as the FAISS query vector. This is the same lookup path, just with a movie vector instead of a user vector. No extra work required.

**6. JWT signing algorithm: use HS256 for Phase 1 (per SRS D-003).**

The SRS recommends RS256 when a Python microservice is added. However, since the Python service is internal-only (not user-facing and not validating JWTs), HS256 remains appropriate for Phase 1. Upgrade to RS256 when the Python service needs to validate user identity independently (Phase 2 with collaborative filtering).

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
| **ORM** | Prisma | ✅ SRS §27.5 |
| **Database** | PostgreSQL 16 | ✅ SRS §27.3 |
| **Cache / Rate Limits** | Redis (Upstash in prod, Docker locally) | ✅ SRS §14.2 |
| **Email** | Nodemailer + Ethereal (dev), SendGrid (prod) | ✅ SRS §27.7 |
| **FAISS Recommendation Service** | **Python 3.11 + FastAPI + faiss-cpu** | ⚠️ **DEVIATION from SRS §27.8** — Python service introduced in Phase 1, not Phase 2 |
| **Embeddings** | `sentence-transformers` (all-MiniLM-L6-v2) or OpenAI `text-embedding-3-small` | ⚠️ **New — not in SRS** — see §6 below |
| **FAISS index** | `IndexFlatIP` (inner product / cosine after normalization) | ⚠️ **New — not in SRS** |
| **Avatar storage** | Cloudinary (free tier) | ✅ SRS §27.9 |
| **Hosting** | Vercel (frontend) + Render (Node backend) + Render/Railway (Python service) + Upstash Redis | ✅ SRS §27.9 + Python service added |
| **Validation** | Zod (backend) | ✅ SRS D-008 |
| **Password hashing** | bcrypt, cost factor 12 | ✅ SRS §13.1 |
| **JWT** | HS256, access 15 min, refresh 7 days | ✅ SRS A-005/006, D-003 |

---

## 3. Phased Build Order

Each step is independently testable before the next depends on it.

### Step 1 — Project Scaffold & Infra

**What:** Monorepo structure (`/frontend`, `/backend`, `/ml-service`), Docker Compose (Postgres + Redis), environment variable templates, Prisma schema for Phase 1 tables, ESLint + Prettier, health check endpoint.

**Testable:** `GET /api/v1/health` returns `{ status: "ok", db: "connected", cache: "connected" }`.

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

**What:** A Node.js cron/job that pulls Trending (weekly), Popular, Top-Rated from TMDB and upserts into the `movies` table. Also populates `genres`, `movie_genres`, `movie_cast` (new Phase 1 table), `movie_keywords` (new). Stores `trailer_key` and sets `has_trailer`. On-demand fetch for individual movies on first detail-page access.

**TMDB data fetched per movie:**
- `GET /movie/{id}` — core metadata
- `GET /movie/{id}/credits` — cast (top 5) + director
- `GET /movie/{id}/videos` — trailer key (filter `type=Trailer`, `site=YouTube`, take first)
- `GET /movie/{id}/keywords` — keyword list

**Cache strategy (per SRS §12.1):**
- Re-fetch from TMDB if `cached_at` is older than 7 days.
- Trending/popular/top-rated lists refreshed every 6 hours by background job.
- TMDB key lives only in backend env vars. Never exposed to frontend.

**Testable:** After running the ingestion job, `GET /api/v1/movies?category=trending` returns ≥ 10 movies with valid poster paths and `has_trailer` flags.

---

### Step 4 — Embedding Generation (Python Batch Job)

**What:** A Python script (`/ml-service/scripts/generate_embeddings.py`) that reads all movies from PostgreSQL and generates a fixed-dimension float vector for each, storing them in the `movie_embeddings` table.

**What feeds the embedding vector:**

Each movie's text representation is constructed as a structured string before embedding:

```
{title}. {overview}. Genres: {genre1}, {genre2}. 
Cast: {actor1}, {actor2}, {actor3}. Director: {director}. 
Keywords: {kw1}, {kw2}, {kw3}. Year: {release_year}. 
Language: {original_language}.
```

This single string is passed to the sentence-transformer model (or OpenAI API), producing a 384-dim (MiniLM) or 1536-dim (OpenAI) L2-normalized float32 vector.

**Embedding model choice (see §9 — Open Questions for the final decision):**

| Model | Cost | Speed | Quality | Infra |
|---|---|---|---|---|
| `all-MiniLM-L6-v2` (local) | Free | Fast | Good for English | Runs in Python service — no external API |
| `text-embedding-3-small` (OpenAI) | ~$0.02/1M tokens | Fast | Higher | Requires OpenAI API key + cost |

**Recommendation:** Start with `all-MiniLM-L6-v2` (zero marginal cost, runs locally, 384 dims is more than sufficient for CBF). Switch to OpenAI if recommendation quality is unsatisfactory.

**When it runs:**
- Initial run: manually triggered after TMDB ingestion populates movies.
- Subsequent runs: triggered by a background job after new movies are ingested (daily, after the TMDB sync job).
- Movies without embeddings are excluded from FAISS queries (fallback: return trending movies).

**Testable:** After running, `movie_embeddings` table has one row per movie with a non-null `embedding` column.

---

### Step 5 — FAISS Index Build & Python FastAPI Service

**What:** The Python FastAPI service that (a) loads the FAISS index at startup, (b) exposes a single internal `/recommend` endpoint, and (c) exposes a `/similar` endpoint.

**See §7 for full FAISS detail.** At minimum, testable by:
- `POST /recommend` with a query vector → returns list of `{tmdb_id, score}`.
- `POST /similar` with a `movie_id` → returns list of `{tmdb_id, score}`.

---

### Step 6 — Onboarding Preference Quiz

**What:** After first login (when `quiz_completed = false`), frontend presents the quiz before routing to home. Answers are saved to `user_preferences` and a preference vector is computed and stored in `user_preference_vectors`.

**Quiz questions (4 questions):**

| # | Question | Input type | Used for |
|---|---|---|---|
| 1 | Favorite genres | Multi-select (min 1, from TMDB genre list) | Genre weights in preference vector |
| 2 | Favorite actors/directors | Free-text typeahead against `movie_cast` table | Cast/director weights |
| 3 | Preferred era | Single-select: Pre-1980 / 1980s / 1990s / 2000s / 2010s / 2020s / Any | Decade filter + embedding weight |
| 4 | Preferred mood/tone | Multi-select: Feel-good / Thought-provoking / Thrilling / Dark / Funny / Romantic | Maps to TMDB keywords for embedding selection |

**Preference vector construction (cold-start):**
1. Find all movies in `movie_embeddings` that match the selected genres, contain the specified actors/directors in their cast, match the era, and whose keywords map to the selected mood.
2. Take the weighted average of their embeddings (genre-matching movies weighted 1.0, cast-matching 0.8, era-matching 0.5, mood-matching 0.6).
3. L2-normalize the result.
4. Store in `user_preference_vectors`.
5. Run FAISS query with this vector to pre-populate the first recommendation batch.

**Skip behavior (per SRS FR-REC-007 and EC-015):** User can skip; `quiz_completed = false`; home page shows "Explore Popular Movies" until 5 explicit signals accumulate.

**Testable:** Completing the quiz populates `user_preferences` and `user_preference_vectors`; `GET /recommendations` returns personalized results.

---

### Step 7 — Recommendation Endpoint

**What:** `GET /api/v1/recommendations` — fetches the user's pre-computed recommendations from Redis (or PostgreSQL if cache miss), calling the Python FAISS service to recompute if needed.

**Full recommendation flow:**
1. Check Redis cache (`recommendations:{userId}`, TTL 6h per SRS A-015).
2. Cache hit → return.
3. Cache miss → call Python service `POST /recommend` with user's preference vector.
4. Python service runs FAISS query, returns top-N `{tmdb_id, score}` list.
5. Node.js enriches with movie metadata from DB.
6. Store results in `recommendations` table + Redis.
7. Return to client.

**Invalidation triggers (per SRS FR-REC-006):** New rating added, favorite added, watchlist add → invalidate Redis key → recompute in background job.

**Recommendation refresh:** User can trigger `POST /api/v1/recommendations/refresh` (rate limited: 5/user/hour per SRS §13.6).

**Cold-start fallback (per SRS FR-REC-002):** If user has < 5 signals AND `quiz_completed = false`, serve trending movies labeled "Explore Popular Movies".

**Testable:** After completing onboarding quiz, `GET /recommendations?category=FOR_YOU` returns personalized movies different from trending.

---

### Step 8 — Home Page Movie Grid (Frontend)

**What:** Home page with horizontal scrollable rows: Trending, Popular, Top Rated (from TMDB cache), plus "Recommended for You" row (from recommendation endpoint) for authenticated users. Movie cards show poster, title, rating badge.

**Loading:** Skeleton card placeholders during fetch (per SRS §11.4).

**Empty state:** If recommendations are unavailable, show "Explore Popular Movies" row with CTA (per SRS §10.1 Home Page).

**Testable:** Home page renders movie grid with posters; authenticated users see a recommendations row; unauthenticated users do not.

---

### Step 9 — Hover-to-Trailer

**What:** On desktop, hovering a movie card for ≥ 800ms autoplays the trailer muted inside the card. Follows SRS FR-MOV-004 and §11.4 (MovieCard component).

**Exact behavior per SRS:**
- Hover starts → 800ms debounce timer (SRS A-008).
- Cursor leaves before 800ms → cancel timer, no preview.
- Only one active preview at a time — new hover cancels the current one (SRS FR-MOV-004 rule 7).
- Trailer plays muted inside card bounds; unmute button visible in corner.
- Cursor leaves → stop video, destroy iframe, restore static poster.
- `has_trailer = false` → no spinner, no error, card remains static clickable (SRS EC-008).
- YouTube embed load failure → silently revert to static poster after 3-second timeout (SRS A-009, EC-029).
- Slow connection detection (`navigator.connection.effectiveType === '2g'`) → skip preview, show tooltip "Preview unavailable on slow connection" (SRS FR-MOV-004 bandwidth section).
- Touch device (`pointer: coarse`) → tap navigates to movie detail page; no hover preview (SRS FR-MOV-004 mobile fallback).
- Muted autoplay must be used to comply with browser autoplay policy (SRS FR-MOV-004 browser autoplay section).
- CSP header must allow `frame-src https://www.youtube.com` (SRS §13.10).

**Trailer data:** `trailer_key` is already stored in the `movies` table from TMDB ingestion (Step 3). No per-hover TMDB API call needed — data comes from local DB/cache.

**Testable:** Hover on a card with `has_trailer = true` for 800ms → trailer plays muted. Move away → static poster restored.

---

### Step 10 — Vector Search ("Similar to this movie")

**What:** When a user searches and selects a movie, the app fetches that movie's embedding and calls the FAISS service for similar movies, displaying them as recommendations.

**Flow:**
1. User types in search bar → debounced 300ms (per SRS FR-MOV-003 A-002) → `GET /search/movies?q={query}`.
2. Search returns matching movies from local DB (or TMDB search API fallback).
3. User clicks/selects a movie from results.
4. App calls `GET /movies/{id}/similar` → backend calls Python service `POST /similar` with the movie's embedding vector → returns top-N similar movies.
5. Results displayed in a "Movies like {selected title}" grid.

**This is NOT a text search of the catalogue.** Text search is only used to find the movie the user selects. The actual recommendations use FAISS vector similarity.

**Testable:** Searching "Inception" and selecting it returns movies with semantically similar embeddings (Sci-Fi, psychological thriller), not just movies with "Inception" in the title.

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

### `movie_embeddings` *(new — not in SRS)*

> New table required by the FAISS deviation. Stores the precomputed float vector for each movie.

| Column | Type | Notes |
|---|---|---|
| `movie_id` | UUID PK FK → movies | 1:1 with movies |
| `embedding` | vector(384) or JSONB | 384-dim float32 array (use pgvector if available; otherwise JSONB) |
| `model_version` | VARCHAR(100) | e.g. `all-MiniLM-L6-v2-v1` — for cache invalidation on model change |
| `generated_at` | TIMESTAMPTZ | |

> **Note on storage format:** Use the `pgvector` extension (`vector(384)` type) if your PostgreSQL host supports it (Render does). This enables native cosine similarity queries as a fallback if the FAISS service is down.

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

### `user_preference_vectors` *(new — not in SRS)*

> New table required by FAISS. Stores the computed user preference vector used as the FAISS query.

| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID PK FK → users | |
| `embedding` | vector(384) or JSONB | Weighted average of liked movie embeddings |
| `signal_count` | INTEGER | Number of signals (ratings + favorites) used |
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
| `score` | DECIMAL(5,4) | FAISS cosine similarity score |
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
| GET | `/movies/:id/similar` | No | **FAISS-powered** — calls Python service with movie's embedding |
| GET | `/genres` | No | Genre list for onboarding quiz |

> **Deviation:** SRS §9.3 `/movies/:id/similar` was intended to proxy TMDB's similar movies. In Phase 1, this endpoint calls the Python FAISS service instead. Results are embedding-similarity based, not TMDB-defined "similar."

> **Excluded:** `GET /movies/:id/trailer` (trailer key already in movie record), `GET /movies/genre/:genreId` (deferred).

---

### 5.5 Search (subset of SRS §9.4)

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/search/movies` | No | Text search to find a movie; debounced 300ms client-side |

> **Clarification:** This returns movies for the user to *select from*. Selecting a movie then triggers `/movies/:id/similar` for FAISS-powered recommendations. This is not text-based CBF.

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

Returns: `{ status, db, cache, mlService, uptime }` — includes Python service connectivity.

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
| Manual seed (once, after initial TMDB ingest) | Run `generate_embeddings.py` for all movies in DB |
| Daily cron (after TMDB sync job) | Generate embeddings for any movies added since last run |
| Movie detail first-access (on-demand) | If movie fetched from TMDB on-demand and embedding is missing, queue generation; serve without FAISS until ready |

### Embedding freshness

Embeddings do **not** need regeneration when TMDB ratings update. The text content (overview, cast, keywords) is essentially static once a movie is released. Regenerate only when:
- The embedding model changes (bump `model_version` in `movie_embeddings`).
- TMDB significantly updates overview or keywords for a movie (rare — manual trigger).

---

## 7. FAISS Index: Build, Store, Reload

### Index type

`IndexFlatIP` (inner product) over L2-normalized vectors = cosine similarity.

- **Why not IVF?** For 5,000–50,000 movies, `IndexFlatIP` (exact search) is sub-millisecond per query. IVF introduces quantization error and tuning complexity not justified at this scale.
- **Normalization:** All movie embeddings are L2-normalized before insertion. User query vectors are also L2-normalized before querying. Inner product then equals cosine similarity.

### Index build process

```python
# ml-service/scripts/build_index.py
# 1. Load all embeddings from movie_embeddings table
# 2. Stack into numpy float32 matrix (N × 384)
# 3. L2-normalize each row
# 4. Build IndexFlatIP and add all vectors
# 5. Serialize with faiss.write_index() → /data/movies.index
# 6. Write movie_id → FAISS row index mapping → /data/id_map.json
```

### Storage

- **Index file:** `/ml-service/data/movies.index` — FAISS binary format
- **ID map:** `/ml-service/data/id_map.json` — maps FAISS row index (int) → `movie_id` (UUID)

### Loading strategy

**In-memory on service start.** The Python FastAPI service loads the full index into RAM at startup.  
Memory estimate: 50K movies × 384 dims × 4 bytes = ~77 MB. Well within a Render hobby instance (512 MB).

```python
@app.on_event("startup")
async def load_index():
    app.state.index = faiss.read_index("/data/movies.index")
    app.state.id_map = json.load(open("/data/id_map.json"))
```

### Rebuild cadence

| Trigger | Action |
|---|---|
| After daily embedding generation job | Rebuild index; atomic file swap (`movies.index.tmp` → `movies.index`); service reloads on mtime check |
| Manual via `POST /admin/rebuild-index` (internal) | For urgent re-indexing after large TMDB ingest |

**Atomic rebuild:** Write to `movies.index.tmp`, then `os.rename()`. Service checks file mtime every 6 hours and hot-reloads without full restart.

### Query contracts

**`POST /recommend`** (internal only, no auth):
```json
Request:
{
  "query_vector": [0.023, -0.187, ...],
  "top_k": 20,
  "exclude_movie_ids": ["uuid1", "uuid2"]
}

Response:
{
  "results": [
    { "movie_id": "uuid", "score": 0.923 },
    ...
  ]
}
```

**`POST /similar`** (internal only):
```json
Request:
{
  "movie_id": "uuid",
  "top_k": 20
}

Response:
{
  "results": [
    { "movie_id": "uuid", "score": 0.891 },
    ...
  ]
}
```

### Where the service lives

| Environment | Location | Node.js calls |
|---|---|---|
| Local dev | `uvicorn main:app --port 8001` | `http://localhost:8001` |
| Production | Separate Render service (same monorepo, `/ml-service` root) | Internal Render private network URL via `ML_SERVICE_URL` env var |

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
| **Watchlist link** | Required by prompt. Also a key FAISS signal input — users should easily access and manage it. |
| **Ratings (★)** | Shortcut to the user's rated movies. Justified for Phase 1 **specifically** because ratings are the **primary FAISS signal input** — the more movies a user rates, the better their preference vector becomes. A rating count badge gives users positive feedback that their ratings are improving recommendations. Without this, the signal-to-recommendation feedback loop is invisible to users, and they are less likely to rate. Deferring this shortcut would make the recommendation system feel opaque and unmotivating. |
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

### Q1 — Embedding Model (CRITICAL)

**Choice:** `all-MiniLM-L6-v2` (local, free, 384-dim) vs `text-embedding-3-small` (OpenAI, ~$0.02/1M tokens, 1536-dim)?

**Implication:** Determines `embedding` column dimension, FAISS index dimension, and whether you have ongoing API cost. Local model requires more CPU/RAM in the Python service at startup.

**Recommendation:** Start with `all-MiniLM-L6-v2` — zero cost, offline-capable, 384 dims is sufficient for CBF at this scale.

---

### Q2 — pgvector Extension Availability (CRITICAL for schema)

**Question:** Does your PostgreSQL host (Render/Railway) support the `pgvector` extension?

**Implication:** If yes → `embedding` column type is `vector(384)` (native cosine similarity fallback if FAISS is down). If no → store as `JSONB` or `bytea`. This changes the Prisma schema and the Python loading code.

**Action:** Check your host's PostgreSQL version and extension list before writing the migration.

---

### Q3 — FAISS Service Failure Mode

**Question:** Should the FAISS service fail hard (HTTP 503) if index is missing at startup, or degrade silently?

**Recommendation:** Fail with `INDEX_NOT_READY` (503). Node.js catches it and serves trending movies as fallback. Makes failure explicit and monitorable.

---

### Q4 — Search Scope: Local DB Only or TMDB API Proxy?

**Question:** Should `GET /search/movies?q={query}` search only the locally ingested movies, or proxy to TMDB's search API (full catalogue)?

**Implication:** TMDB proxy returns any movie, but the selected movie may not have an embedding yet. Requires on-demand embedding generation.

**Recommendation:** Local DB only for Phase 1. Label the search as "searching our catalogue" in the UI. Avoids async embedding generation complexity.

---

### Q5 — Rating Scale: 1–5 or 1–10?

**From SRS D-001** — still unresolved.

**Recommendation (SRS D-001):** 1–5 stars. Simpler UX and the FAISS approach doesn't change this. Decide before writing the `ratings` schema migration.

---

### Q6 — Email Verification: Required Before Login?

**SRS BR-001 says yes.** This is clear — but it means you need a working email service from Step 2. Plan to use Nodemailer + Ethereal (or SendGrid sandbox) from day one of auth development.

---

### Q7 — Watchlist Limit: Enforce 50 in Phase 1?

Since there are no subscription tiers in Phase 1, all users are "free."

**Question:** Enforce the SRS A-012 50-item limit now, or lift it until subscriptions are implemented?

**Recommendation:** Enforce it. One line of logic. Avoids a later migration that might touch user data when subscription tiers arrive.

---

### Q8 — Embedding Job Orchestration

**Options:**
- **A)** Manual: run `python generate_embeddings.py` locally.
- **B)** Automated inside Python service: cron inside FastAPI.
- **C)** Orchestrated from Node.js: Node.js cron calls `POST /ml-service/admin/rebuild` after TMDB sync.

**Recommendation:** Option C — keeps orchestration in the Node.js backend (which already owns TMDB sync), and the Python service remains a pure inference service.

---

### Q9 — Onboarding Quiz: Blocking Full-Page or Dismissible?

**SRS §16.2 login flow** shows: `login success → {quiz_completed? No → Onboarding Quiz} → Home`.

**Question:** Is the quiz a full-page redirect (`/onboarding`) or an inline card/modal on the home page?

**Recommendation:** Full-page route `/onboarding` with an explicit "Skip for now" button. Matches SRS login flow diagram exactly. Makes the quiz feel intentional without being a modal (which can feel dismissible/ignorable).

---

### Q10 — Monorepo vs Separate Repos

**Question:** Should `/ml-service` live in the same repository as `/backend` and `/frontend`?

**Recommendation:** Same monorepo. Simplifies CI/CD coordination (TMDB sync → embedding generation → FAISS rebuild is a single pipeline). Use Render's monorepo service configuration to deploy `/backend` and `/ml-service` as separate services from the same repo.

---

*End of Phase 1 Implementation Plan*
