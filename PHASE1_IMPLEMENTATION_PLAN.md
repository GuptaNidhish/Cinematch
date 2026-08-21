# CineMatch — Phase 1 Implementation Plan

**Version:** 1.0  
**Date:** August 21, 2026  
**Scope:** Auth · Onboarding Quiz · pgvector-backed Recommendations · Home Grid · Hover Trailer · Vector Search · Navbar  
**Out of Scope (deferred):** Social features · Subscriptions/Payments · Admin Dashboard · Notifications

---

## Table of Contents

1. [Architecture Deviation: FAISS vs SRS §27.8](#1-architecture-deviation-faiss-vs-srs-278)
2. [Tech Stack — Phase 1](#2-tech-stack--phase-1)
3. [Phased Build Order](#3-phased-build-order)
4. [Database Schema — Phase 1 Only](#4-database-schema--phase-1-only)
5. [API Endpoints — Phase 1](#5-api-endpoints--phase-1)
6. [Movie Embedding Strategy](#6-movie-embedding-strategy)
7. [pgvector: Similarity Search, Storage, and Query Design](#7-pgvector-similarity-search-storage-and-query-design)
8. [Navbar Design Rationale](#8-navbar-design-rationale)
9. [Open Questions You Must Decide Before Coding Begins](#9-open-questions-you-must-decide-before-coding-begins)

---

## 1. Architecture Deviation: pgvector vs SRS §27.8

> **This is the single most structurally significant decision in Phase 1. Read this section first.**

### What the SRS originally recommended (§27.8)

| Phase | SRS Approach | Reason given |
|---|---|---|
| MVP | Node.js weighted-scoring CBF module (in-process) | "CBF is weighted scoring — no ML library needed; avoids polyglot complexity" |
| Phase 2 | Python FastAPI microservice | Needed for matrix factorization (Collaborative Filtering via Surprise) |

### What you're asking for instead

Use **pgvector similarity search over precomputed movie embeddings** stored natively in PostgreSQL as the recommendation engine starting in Phase 1.

### What this implies — explicitly

**1. No Python microservice is needed in Phase 1.**

Unlike FAISS, pgvector is a PostgreSQL extension. Similarity queries are SQL — they run inside your existing database using the `<=>` (cosine distance) or `<#>` (negative inner product) operators. The Node.js backend queries pgvector the same way it queries any other table, through Prisma (using raw SQL for the vector operations) or via a lightweight Prisma extension. There is no separate process, no new language, no inter-service HTTP. The SRS's "avoids polyglot complexity" goal is actually **preserved** with pgvector, while still getting vector similarity.

**2. The overall architecture stays exactly two services: Node.js API + PostgreSQL.**

```
Browser → Node.js API (Express + Prisma)
              ↓ SQL  SELECT ... ORDER BY embedding <=> $1 LIMIT 20
         PostgreSQL + pgvector extension
              (movie_embeddings and user_preference_vectors stored here)
```

No sidecar service. No internal HTTP. No port management. Redis remains only for caching and rate limiting, as in the SRS.

**3. Embeddings must still be generated before similarity queries can run.**

pgvector stores the vectors; it does not generate them. You still need an embedding generation step — a Node.js script (using the `@xenova/transformers` package, which runs the `all-MiniLM-L6-v2` model via ONNX Runtime in Node.js without any Python) or an external API call (OpenAI). This runs as a background job after TMDB ingestion. The pipeline is:

```
TMDB ingest → store metadata in PostgreSQL → Node.js embedding job
→ store vectors in movie_embeddings table (vector column) → pgvector queries ready
```

**4. The user preference vector is the same concept, just stored and queried differently.**

Instead of sending a vector to an external FAISS service, you compute the weighted average of liked-movie embeddings in Node.js, then issue a single SQL query:

```sql
SELECT m.*, (me.embedding <=> $1::vector) AS distance
FROM movie_embeddings me
JOIN movies m ON me.movie_id = m.id
WHERE me.movie_id NOT IN (SELECT movie_id FROM ratings WHERE user_id = $2)
ORDER BY me.embedding <=> $1::vector
LIMIT 20;
```

The query vector `$1` is the user's preference vector, serialized as a PostgreSQL `vector` literal. Everything stays inside Postgres.

**5. The "similar movies" search feature is identically simple.**

When the user selects a movie, fetch that movie's `embedding` from `movie_embeddings`, then run the same `ORDER BY embedding <=> $movie_vector LIMIT N` query. No extra service, no HTTP call — just a parameterized SQL query.

**6. JWT and hosting remain exactly as SRS specifies.**

HS256 stays for Phase 1 (SRS D-003). No Python service means no inter-service auth concern at all. Hosting is Vercel (frontend) + Render (Node.js API + managed PostgreSQL with pgvector). No extra Render service for an ML process.

**7. Trade-offs vs FAISS — be aware of these.**

| Concern | pgvector | FAISS (original ask) |
|---|---|---|
| Extra service to run | ❌ None | ✅ Python FastAPI process |
| Query speed (50K movies) | ✅ ~1–5ms with HNSW index | ✅ Sub-ms (in-memory) |
| Embedding generation language | Node.js (`@xenova/transformers`) or OpenAI API | Python (`sentence-transformers`) |
| Index freshness | Automatic — insert row, queryable instantly | Requires explicit index rebuild + reload |
| Scale ceiling | ~1M vectors with HNSW (more than sufficient for Phase 1) | Scales to billions but irrelevant here |
| Operational complexity | Low — single DB | Medium — DB + Python service + index file management |
| Prisma integration | Raw SQL for vector ops (minor friction) | HTTP client call |

**pgvector is the right choice for Phase 1** given the scale (5K–50K movies) and the goal of avoiding unnecessary polyglot complexity. FAISS becomes worth it only if you need sub-millisecond ANN over millions of vectors.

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
| **ORM** | Prisma + `prisma-client-js` (raw SQL for vector ops) | ✅ SRS §27.5 |
| **Database** | PostgreSQL 16 + **pgvector extension** | ⚠️ **DEVIATION from SRS §27.8** — vector similarity runs inside Postgres; no Python microservice needed |
| **Vector similarity** | **pgvector** (`vector` column type, HNSW index, `<=>` cosine operator) | ⚠️ **New — not in SRS** — replaces Node.js CBF scoring and defers any Python service to Phase 2 |
| **Embedding generation** | **`@xenova/transformers` (Node.js)** running `all-MiniLM-L6-v2` via ONNX Runtime, or OpenAI `text-embedding-3-small` API | ⚠️ **New — not in SRS** — runs as a Node.js background job; no Python required |
| **Cache / Rate Limits** | Redis (Upstash in prod, Docker locally) | ✅ SRS §14.2 |
| **Email** | Nodemailer + Ethereal (dev), SendGrid (prod) | ✅ SRS §27.7 |
| **Avatar storage** | Cloudinary (free tier) | ✅ SRS §27.9 |
| **Hosting** | Vercel (frontend) + Render (Node.js API + managed PostgreSQL with pgvector) + Upstash Redis | ✅ SRS §27.9 — no extra ML service |
| **Validation** | Zod (backend) | ✅ SRS D-008 |
| **Password hashing** | bcrypt, cost factor 12 | ✅ SRS §13.1 |
| **JWT** | HS256, access 15 min, refresh 7 days | ✅ SRS A-005/006, D-003 |

---

## 3. Phased Build Order

Each step is independently testable before the next depends on it.

### Step 1 — Project Scaffold & Infra

**What:** Monorepo structure (`/frontend`, `/backend`), Docker Compose (Postgres with pgvector + Redis), environment variable templates, Prisma schema for Phase 1 tables (including `pgvector` extension migration), ESLint + Prettier, health check endpoint.

**Testable:** `GET /api/v1/health` returns `{ status: "ok", db: "connected", cache: "connected" }`. Verify pgvector is enabled: `SELECT * FROM pg_extension WHERE extname = 'vector';` returns a row.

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

### Step 4 — Embedding Generation (Node.js Background Job)

**What:** A Node.js script (`/backend/src/jobs/generateEmbeddings.job.ts`) that reads all movies from PostgreSQL, generates a fixed-dimension float vector for each, and writes them into the `movie_embeddings` table using the pgvector `vector` column type.

**What feeds the embedding vector:**

Each movie's text representation is constructed as a structured string before embedding:

```
{title}. {overview}. Genres: {genre1}, {genre2}. 
Cast: {actor1}, {actor2}, {actor3}. Director: {director}. 
Keywords: {kw1}, {kw2}, {kw3}. Year: {release_year}. 
Language: {original_language}.
```

This single string is passed to the embedding model, producing a 384-dim (MiniLM) or 1536-dim (OpenAI) L2-normalized float32 vector stored as a `vector(384)` or `vector(1536)` column.

**Embedding model choice (see §9 — Open Questions for the final decision):**

| Model | Cost | Infra | Output dim |
|---|---|---|---|
| `all-MiniLM-L6-v2` via `@xenova/transformers` | Free | Runs in Node.js process via ONNX Runtime — no Python | 384 |
| `text-embedding-3-small` (OpenAI API) | ~$0.02/1M tokens | HTTP call to OpenAI; requires API key | 1536 |

**Recommendation:** Start with `all-MiniLM-L6-v2` via `@xenova/transformers` — zero cost, no Python, no external API dependency, 384 dims is more than sufficient for CBF at this scale.

**How `@xenova/transformers` works in Node.js:**
```typescript
// backend/src/jobs/generateEmbeddings.job.ts
import { pipeline } from '@xenova/transformers';

const embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
const output = await embedder(text, { pooling: 'mean', normalize: true });
const vector: number[] = Array.from(output.data); // 384-dim L2-normalized float32
```

The vector is then inserted using a Prisma raw query:
```typescript
await prisma.$executeRaw`
  INSERT INTO movie_embeddings (movie_id, embedding, model_version, generated_at)
  VALUES (${movieId}::uuid, ${JSON.stringify(vector)}::vector, ${MODEL_VERSION}, NOW())
  ON CONFLICT (movie_id) DO UPDATE SET embedding = EXCLUDED.embedding, generated_at = NOW()
`;
```

**When it runs:**
- Initial run: manually triggered after TMDB ingestion populates movies.
- Subsequent runs: triggered by the Node.js TMDB sync job (daily) for any movies added since the last run.
- Movies without embeddings are excluded from pgvector queries (fallback: return trending movies).

**Testable:** After running, `SELECT COUNT(*) FROM movie_embeddings;` equals the number of movies in the `movies` table.

---

### Step 5 — pgvector Index Creation & Similarity Query Layer (Node.js)

**What:** Enable the HNSW index on the `movie_embeddings.embedding` column for fast approximate nearest-neighbour search. Add a `vectorSearch` service module in the Node.js backend that wraps the pgvector cosine similarity queries. No separate process or service.

**HNSW index migration (Prisma raw migration):**
```sql
-- Run once after movie_embeddings is populated
CREATE INDEX ON movie_embeddings USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
```

**Why HNSW over IVFFlat:**
- HNSW has no training step — it can be built on any number of rows and updated incrementally as new movies are inserted, without rebuilding.
- IVFFlat requires a training pass on a large dataset and must be rebuilt when the distribution changes. Not suitable for a growing catalogue.
- HNSW at `m=16, ef_construction=64` gives >98% recall at 50K vectors with ~3ms query latency. Sufficient for Phase 1.

**Node.js similarity query service (`/backend/src/services/vectorSearch.service.ts`):**
```typescript
// Returns top-N movie IDs ordered by cosine similarity to the query vector
export async function findSimilarMovies(
  queryVector: number[],
  topK: number,
  excludeMovieIds: string[]
): Promise<{ movieId: string; score: number }[]> {
  const vectorLiteral = `[${queryVector.join(',')}]`;
  const results = await prisma.$queryRaw<{ movie_id: string; score: number }[]>`
    SELECT me.movie_id::text, 1 - (me.embedding <=> ${vectorLiteral}::vector) AS score
    FROM movie_embeddings me
    WHERE me.movie_id != ALL(${excludeMovieIds}::uuid[])
    ORDER BY me.embedding <=> ${vectorLiteral}::vector
    LIMIT ${topK}
  `;
  return results;
}
```

**Testable:** After the HNSW index is built, call `findSimilarMovies` with any 384-dim vector from `movie_embeddings` and verify the top result is the movie itself (score ≈ 1.0), and the next N results are semantically related movies.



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
2. Take the weighted average of their embeddings in Node.js (genre-matching movies weighted 1.0, cast-matching 0.8, era-matching 0.5, mood-matching 0.6).
3. L2-normalize the result.
4. Store in `user_preference_vectors` as a `vector(384)` value.
5. Run a pgvector cosine similarity query via `findSimilarMovies()` to pre-populate the first recommendation batch.

**Skip behavior (per SRS FR-REC-007 and EC-015):** User can skip; `quiz_completed = false`; home page shows "Explore Popular Movies" until 5 explicit signals accumulate.

**Testable:** Completing the quiz populates `user_preferences` and `user_preference_vectors`; `GET /recommendations` returns personalized results.

---

### Step 7 — Recommendation Endpoint

**What:** `GET /api/v1/recommendations` — fetches the user's pre-computed recommendations from Redis (or PostgreSQL if cache miss), running a pgvector similarity query directly from Node.js to recompute if needed.

**Full recommendation flow:**
1. Check Redis cache (`recommendations:{userId}`, TTL 6h per SRS A-015).
2. Cache hit → return.
3. Cache miss → fetch user's preference vector from `user_preference_vectors`.
4. Call `findSimilarMovies(userVector, 20, alreadyRatedMovieIds)` — pure SQL, no HTTP.
5. Node.js enriches results with movie metadata from DB (join with `movies` table).
6. Store results in `recommendations` table + Redis.
7. Return to client.

**Invalidation triggers (per SRS FR-REC-006):** New rating added, favorite added, watchlist add → invalidate Redis key → recompute preference vector → run pgvector query in background job (Node.js BullMQ or node-cron).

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

**What:** When a user searches and selects a movie, the app fetches that movie's embedding from `movie_embeddings` and runs a pgvector cosine similarity query in Node.js to return similar movies.

**Flow:**
1. User types in search bar → debounced 300ms (per SRS FR-MOV-003 A-002) → `GET /search/movies?q={query}`.
2. Search returns matching movies from local DB (or TMDB search API fallback).
3. User clicks/selects a movie from results.
4. App calls `GET /movies/{id}/similar` → backend fetches movie's `embedding` from `movie_embeddings`, calls `findSimilarMovies(movieEmbedding, 20, [movieId])` → pure SQL → returns top-N similar movies.
5. Results displayed in a "Movies like {selected title}" grid.

**This is NOT a text search of the catalogue.** Text search is only used to find the movie the user selects. The actual recommendations use pgvector cosine similarity.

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

> New table required by the pgvector deviation. Stores the precomputed float vector for each movie as a native `vector(N)` column using the pgvector extension.

| Column | Type | Notes |
|---|---|---|
| `movie_id` | UUID PK FK → movies | 1:1 with movies |
| `embedding` | `vector(384)` | 384-dim L2-normalized float32 (MiniLM) or `vector(1536)` for OpenAI — decide before writing migration |
| `model_version` | VARCHAR(100) | e.g. `all-MiniLM-L6-v2-v1` — used to invalidate embeddings when model changes |
| `generated_at` | TIMESTAMPTZ | |

> **Index:** `CREATE INDEX ON movie_embeddings USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);` — run after initial population. Gives ~3ms cosine search at 50K movies with >98% recall.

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

> New table required by the vector similarity approach. Stores the computed user preference vector used as the pgvector query input. Updated whenever a new rating, favorite, or quiz answer arrives.

| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID PK FK → users | |
| `embedding` | `vector(384)` | Weighted average of liked movie embeddings, L2-normalized; same dimension as `movie_embeddings.embedding` |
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
| `score` | DECIMAL(5,4) | pgvector cosine similarity score (1 − cosine distance) |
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
| GET | `/movies/:id/similar` | No | **pgvector-powered** — fetches movie's embedding, runs `ORDER BY embedding <=> $vector LIMIT N` in PostgreSQL |
| GET | `/genres` | No | Genre list for onboarding quiz |

> **Deviation:** SRS §9.3 `/movies/:id/similar` was intended to proxy TMDB's similar movies. In Phase 1, this endpoint runs a pgvector cosine similarity query (`ORDER BY embedding <=> $movieVector LIMIT N`) directly inside PostgreSQL instead. Results are embedding-similarity based, not TMDB-defined "similar."

> **Excluded:** `GET /movies/:id/trailer` (trailer key already in movie record), `GET /movies/genre/:genreId` (deferred).

---

### 5.5 Search (subset of SRS §9.4)

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/search/movies` | No | Text search to find a movie; debounced 300ms client-side |

> **Clarification:** This returns movies for the user to *select from*. Selecting a movie then triggers `/movies/:id/similar` for pgvector cosine similarity recommendations. This is not text-based CBF.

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

Returns: `{ status, db, cache, pgvector, uptime }` — `pgvector` field confirms the extension is loaded (`SELECT 1 FROM pg_extension WHERE extname = 'vector'`).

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

## 7. pgvector: Similarity Search, Storage, and Query Design

### Extension setup

pgvector is a PostgreSQL extension. Enable it once per database:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

This is added as the first migration in Prisma (`prisma/migrations/000_enable_pgvector/migration.sql`). Render's managed PostgreSQL supports pgvector out of the box as of PostgreSQL 15+.

---

### Index type: HNSW

```sql
CREATE INDEX ON movie_embeddings USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
```

| Parameter | Value | Meaning |
|---|---|---|
| `m` | 16 | Number of bi-directional links per node — controls index size and recall |
| `ef_construction` | 64 | Search width during build — higher = better recall, slower build |
| Operator class | `vector_cosine_ops` | Optimises for `<=>` (cosine distance) queries |

**Why HNSW, not IVFFlat:**
- HNSW requires no training step and no re-indexing when rows are added. New movie embeddings are immediately queryable after `INSERT`.
- IVFFlat must be trained on a representative sample of the dataset and re-built when data grows. Not appropriate for a live-growing catalogue.
- At 50K movies, HNSW gives >98% recall with ~3ms per query — well within the SRS performance target of ≤ 500ms (p95).

**User query vector index:** Also add an HNSW index on `user_preference_vectors.embedding` if you intend to query by user vector in future batch jobs. For Phase 1 this is optional since user preference lookups are single-row fetches by `user_id`, not similarity scans.

---

### Prisma integration

Prisma does not natively understand the `vector` type yet. Two patterns work:

**Option A — Prisma raw SQL (recommended for Phase 1):**

```typescript
// services/vectorSearch.service.ts
import { prisma } from '../config/database';

export async function findSimilarMovies(
  queryVector: number[],
  topK: number,
  excludeMovieIds: string[] = []
): Promise<{ movieId: string; score: number }[]> {
  const vectorLiteral = `[${queryVector.join(',')}]`;
  return prisma.$queryRaw<{ movie_id: string; score: number }[]>`
    SELECT me.movie_id::text,
           (1 - (me.embedding <=> ${vectorLiteral}::vector))::float AS score
    FROM movie_embeddings me
    WHERE me.movie_id != ALL(${excludeMovieIds}::uuid[])
    ORDER BY me.embedding <=> ${vectorLiteral}::vector
    LIMIT ${topK}
  `;
}

export async function getMovieEmbedding(movieId: string): Promise<number[] | null> {
  const rows = await prisma.$queryRaw<{ embedding: string }[]>`
    SELECT embedding::text FROM movie_embeddings WHERE movie_id = ${movieId}::uuid
  `;
  if (!rows.length) return null;
  return JSON.parse(rows[0].embedding); // pgvector serializes as "[0.1, -0.2, ...]"
}
```

**Option B — `pgvector` npm package:** The `pgvector` npm package provides a `pg` driver plugin that adds `vector` type support. Works well if you're using `pg` directly, but requires bypassing Prisma's connection. Not recommended for Phase 1 — keep Prisma as the sole DB interface.

---

### Query contracts (internal to Node.js service — no HTTP)

**User recommendation query:**
```typescript
// Called from recommendations.service.ts
const userVector = await getUserPreferenceVector(userId);   // number[] from user_preference_vectors
const alreadyRated = await getRatedMovieIds(userId);        // string[] from ratings table
const results = await findSimilarMovies(userVector, 20, alreadyRated);
// results: [{ movieId: "uuid", score: 0.923 }, ...]
```

**Movie similarity query:**
```typescript
// Called from movies.service.ts (GET /movies/:id/similar)
const movieVector = await getMovieEmbedding(movieId);       // number[] from movie_embeddings
const results = await findSimilarMovies(movieVector, 20, [movieId]);
// results: [{ movieId: "uuid", score: 0.891 }, ...]
```

Both functions are pure TypeScript, live inside the Node.js backend, and hit PostgreSQL directly. No sidecar process, no serialization protocol, no port management.

---

### Index rebuild cadence

With HNSW, **there is no manual rebuild**. The index updates automatically as rows are inserted. When the embedding generation job adds a new batch of movie vectors, each `INSERT INTO movie_embeddings` automatically updates the HNSW graph. The index is always current.

The only case requiring a full index rebuild is a model change (different embedding dimension). That requires:
1. Truncate `movie_embeddings`.
2. Re-run `generateEmbeddings.job.ts` with the new model.
3. `DROP INDEX` and `CREATE INDEX` the HNSW index for the new vector dimension.
4. Bump `model_version` in all rows.

---

### Where the query runs

| Environment | Similarity query location |
|---|---|
| Local dev | Inside Docker PostgreSQL container — `prisma.$queryRaw` via localhost:5432 |
| Production | Inside Render managed PostgreSQL — same `$queryRaw` call, no change in application code |

No environment-specific code paths. No extra services. The `ML_SERVICE_URL` environment variable from the FAISS plan is **not needed**.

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
| **Watchlist link** | Required by prompt. Also a key pgvector recommendation signal — users should easily access and manage it. |
| **Ratings (★)** | Shortcut to the user's rated movies. Justified for Phase 1 **specifically** because ratings are the **primary input to the user preference vector** — the more movies a user rates, the better their preference vector becomes and the more accurately pgvector can surface similar content. A rating count badge gives users positive feedback that their ratings are improving recommendations. Without this, the signal-to-recommendation feedback loop is invisible to users, and they are less likely to rate. Deferring this shortcut would make the recommendation system feel opaque and unmotivating. |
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

**Choice:** `all-MiniLM-L6-v2` via `@xenova/transformers` (Node.js, free, 384-dim) vs `text-embedding-3-small` (OpenAI API, ~$0.02/1M tokens, 1536-dim)?

**Implication:** Determines the `vector(N)` dimension in the `movie_embeddings` and `user_preference_vectors` columns. **This cannot be changed after the migration is applied without truncating all embedding data and rebuilding the HNSW index.** Decide before writing migration 002.

- If `all-MiniLM-L6-v2` → `vector(384)`, runs fully offline in the Node.js process via ONNX Runtime.
- If OpenAI → `vector(1536)`, requires an OpenAI API key and incurs per-call cost. Faster to implement (no model download), but adds an external dependency.

**Recommendation:** `all-MiniLM-L6-v2`. Zero cost, no external API dependency, 384 dims produces high-quality semantic similarity for English movie metadata at this scale.

---

### Q2 — Prisma Raw SQL or `pgvector` npm Package?

**Question:** For the vector similarity queries, use `prisma.$queryRaw` with inline SQL (as shown in §7), or use the `pgvector` npm package with the native `pg` driver alongside Prisma?

**Implication:**
- `prisma.$queryRaw` keeps Prisma as the single DB interface. Minor friction: vectors must be serialized as string literals. Fully typed with explicit casts.
- `pgvector` npm package gives cleaner vector syntax but requires a separate `pg` pool instance, splitting your DB layer into two clients.

**Recommendation:** `prisma.$queryRaw` for Phase 1. Keep the DB layer unified. The raw SQL is only needed for 2 query types (`findSimilarMovies`, `getMovieEmbedding`) — the boilerplate is minimal.

---

### Q3 — Search Scope: Local DB Only or TMDB API Proxy?

**Question:** Should `GET /search/movies?q={query}` search only the locally ingested movies, or proxy to TMDB's search API (full catalogue)?

**Implication:** TMDB proxy returns any movie, but the selected movie may not have an embedding yet (no row in `movie_embeddings` → pgvector query returns no results).

**Recommendation:** Local DB only for Phase 1. Label it "searching our catalogue" in the UI. Avoids the async embedding generation race condition.

---

### Q4 — Rating Scale: 1–5 or 1–10?

**From SRS D-001** — still unresolved.

**Recommendation (SRS D-001):** 1–5 stars. Simpler UX. The pgvector approach doesn't change this — the weighting logic (rating ≥ 4 → positive signal, ≤ 2 → negative signal) works the same regardless of scale. Decide before writing the `ratings` schema migration.

---

### Q5 — Email Verification: Required Before Login?

**SRS BR-001 says yes.** This is clear — but it means you need a working email service from Step 2. Plan to use Nodemailer + Ethereal (or SendGrid sandbox) from day one of auth development.

---

### Q6 — Watchlist Limit: Enforce 50 in Phase 1?

Since there are no subscription tiers in Phase 1, all users are "free."

**Question:** Enforce the SRS A-012 50-item limit now, or lift it until subscriptions are implemented?

**Recommendation:** Enforce it. One line of logic. Avoids a later migration that might touch user data when subscription tiers arrive.

---

### Q7 — Embedding Job Timing: Before or After HNSW Index Creation?

**Question:** Should the HNSW index be created before or after the initial embedding batch run?

**Implication:** pgvector recommends building the HNSW index **after** the initial population (not before), because inserting millions of rows into an empty index is slower than bulk-loading then indexing. For 50K movies, the difference is minimal, but the ordering is still:

1. Run `generateEmbeddings.job.ts` → populate `movie_embeddings`.
2. Then `CREATE INDEX USING hnsw ...`.

After that, incremental inserts (daily batch) automatically update the HNSW graph — no rebuild needed.

**Recommendation:** Document this order explicitly in the migration notes so it's not accidentally reversed during deployment.

---

### Q8 — Onboarding Quiz: Blocking Full-Page or Dismissible?

**SRS §16.2 login flow** shows: `login success → {quiz_completed? No → Onboarding Quiz} → Home`.

**Question:** Is the quiz a full-page redirect (`/onboarding`) or an inline card/modal on the home page?

**Recommendation:** Full-page route `/onboarding` with an explicit "Skip for now" button. Matches SRS login flow diagram exactly. Makes the quiz feel intentional without being a modal (which can feel dismissible/ignorable).

---

*End of Phase 1 Implementation Plan*

