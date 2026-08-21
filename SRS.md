# Software Requirements Specification (SRS)
## CineMatch — Full-Stack Movie Recommendation Platform

**Version:** 2.0  
**Date:** August 15, 2026  
**Status:** Draft — Pending Developer Confirmation on Open Decisions  
**Prepared for:** CineMatch Development Team  
**Original SRS Version:** 1.0 (August 13, 2026)  

> **Document Convention:** Requirements originating from the original SRS v1.0 are marked **(Original)**. Requirements newly proposed or expanded in this version are marked **(Proposed)**. Decisions that still require developer confirmation are marked **[DECISION REQUIRED]**. Assumptions not explicitly stated in the original are marked **[ASSUMPTION]**.

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [User Roles & Permissions](#2-user-roles--permissions)
3. [Functional Requirements — Auth & Movies](#3-functional-requirements)
4. [Social Features](#4-social-features)
5. [Subscription & Payment System](#5-subscription--payment-system)
6. [Admin System](#6-admin-system)
7. [Notification System](#7-notification-system)
8. [Database Design](#8-database-design)
9. [API Specification](#9-api-specification)
10. [Frontend Requirements](#10-frontend-requirements)
11. [UI/UX Requirements](#11-uiux-requirements)
12. [External API Integrations](#12-external-api-integrations)
13. [Security Requirements](#13-security-requirements)
14. [Non-Functional Requirements](#14-non-functional-requirements)
15. [System Architecture](#15-system-architecture)
16. [Detailed User Workflows](#16-detailed-user-workflows)
17. [State Machines](#17-state-machines)
18. [Error Handling](#18-error-handling)
19. [Logging & Monitoring](#19-logging--monitoring)
20. [Testing Requirements](#20-testing-requirements)
21. [Acceptance Criteria](#21-acceptance-criteria)
22. [Edge Cases](#22-edge-cases)
23. [Deployment & DevOps](#23-deployment--devops)
24. [Project Structure](#24-project-structure)
25. [Traceability Matrix](#25-traceability-matrix)
26. [MVP Definition](#26-mvp-definition)
27. [Recommended Technical Decisions](#27-recommended-technical-decisions)
28. [Risk Register](#28-risk-register)
29. [Appendix](#29-appendix)

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) defines the complete functional, non-functional, and architectural requirements for **CineMatch** — a full-stack personalized movie recommendation web platform. This document serves as the primary blueprint for design, development, testing, and acceptance of the system.

It is intended to be detailed enough that a developer or AI coding agent can use it as the sole reference for implementing the application without requiring additional clarification on core behaviors.

### 1.2 Problem Statement

Existing movie browsing platforms (e.g., IMDb, Letterboxd) offer catalogues and ratings but do not provide strongly personalized recommendation experiences tied to social context. Streaming platforms (e.g., Netflix) offer recommendations but are walled behind content licensing. CineMatch occupies the gap between the two: a **recommendation-first, socially-aware** movie discovery platform that does not stream movies but provides a Netflix-quality UX for discovering what to watch next, based on personal preferences and what friends are enjoying.

The key problems CineMatch solves:

1. **Discovery Paralysis**: Users spend more time choosing a movie than watching one. CineMatch reduces this via personalized, explainable recommendations.
2. **Social Isolation**: Watching decisions are individual even though preferences are social. CineMatch makes friend activity visible and recommendation-aware.
3. **Subscription Monetization**: Demonstrates a complete, production-realistic subscription payment system suitable for a portfolio/SaaS product.

### 1.3 Scope

The system will:

- Allow users to register, authenticate, and manage accounts.
- Allow browsing, searching, and filtering a movie catalogue sourced from the TMDB API.
- Provide interactive trailer preview on hover over movie cards.
- Generate personalized movie recommendations using a hybrid algorithm.
- Support a social friend system with privacy controls.
- Support subscription tiers (Free, Basic, Premium) with recurring payment processing.
- Provide an admin dashboard for platform management.
- Send in-app and email notifications for key lifecycle events.

The system will **NOT**:

- Host, stream, or distribute copyrighted movie or TV content.
- Build native iOS or Android applications (web-only).
- Support in-app messaging/chat between friends (Phase 3).
- Provide AI natural language chatbot movie queries (Future Scope).

### 1.4 Intended Audience

| Audience | Usage |
|---|---|
| Solo Developer / Small Team | Primary builders of the system — use this as implementation blueprint |
| AI Coding Agent | Automated implementation using this SRS as specification |
| QA / Testers | Test case design and acceptance criteria validation |
| Product Stakeholders | Feature scope and prioritization reference |
| Future Contributors | Onboarding and architectural understanding |

### 1.5 Definitions & Acronyms

| Term | Meaning |
|---|---|
| SRS | Software Requirements Specification |
| FR | Functional Requirement |
| NFR | Non-Functional Requirement |
| JWT | JSON Web Token |
| API | Application Programming Interface |
| CRUD | Create, Read, Update, Delete |
| ML | Machine Learning |
| TMDB | The Movie Database (third-party movie metadata API) |
| RBAC | Role-Based Access Control |
| PCI-DSS | Payment Card Industry Data Security Standard |
| GDPR | General Data Protection Regulation |
| SPA | Single Page Application |
| CDN | Content Delivery Network |
| OTP | One-Time Password |
| UPI | Unified Payments Interface (India payment method) |
| MVP | Minimum Viable Product |
| CBF | Content-Based Filtering |
| CF | Collaborative Filtering |
| WCAG | Web Content Accessibility Guidelines |
| CI/CD | Continuous Integration / Continuous Deployment |
| UUID | Universally Unique Identifier |
| TTL | Time To Live (cache expiry) |
| MFA | Multi-Factor Authentication |
| 2FA | Two-Factor Authentication |

### 1.6 Document Conventions

- **Must Have**: Non-negotiable for MVP. System MUST satisfy this.
- **Should Have**: High-value but non-blocking. Target Phase 2.
- **Could Have**: Nice to have. Target Phase 3.
- **Won't Have**: Explicitly out of scope.
- **(Original)**: Requirement from SRS v1.0.
- **(Proposed)**: New requirement added in SRS v2.0.
- **[DECISION REQUIRED]**: Open technical decision requiring developer confirmation.
- **[ASSUMPTION]**: Assumption made in absence of explicit specification.

### 1.7 Business & Product Goals

| Goal ID | Goal | Success Metric |
|---|---|---|
| BG-001 | Demonstrate a production-quality full-stack portfolio project | Successfully deployed, publicly accessible application |
| BG-002 | Provide genuinely useful movie recommendations | 70%+ of users find at least one recommendation they rate 4+ stars |
| BG-003 | Implement a complete, realistic subscription payment system | Successful end-to-end checkout with webhook confirmation |
| BG-004 | Deliver Netflix-quality browsing UX | Trailer hover preview working across supported browsers |
| BG-005 | Build a socially-aware discovery platform | Users can see friend activity and discover movies through friends |

### 1.8 Product Vision

> CineMatch is the recommendation layer missing from the open web. It knows your taste, understands your friends' preferences, and helps you decide what to watch next — without making you pay for content you will never stream.

### 1.9 Success Criteria

| Criterion | Target |
|---|---|
| User Registration | Working email registration with verification |
| Movie Browsing | TMDB catalogue browsable with trailer hover preview |
| Recommendations | Personalized recommendations generated per user |
| Social | Friend requests and activity feed working |
| Payments | End-to-end subscription checkout and webhook processing |
| Admin | Admin can manage users and view analytics |
| Security | No sensitive data exposed; JWT auth working |
| Deployment | Publicly accessible on cloud infrastructure |

### 1.10 MVP vs Phase 2 vs Future Scope

| Feature | MVP | Phase 2 | Future |
|---|---|---|---|
| Registration / Login / JWT | Yes | | |
| Email Verification | Yes | | |
| Password Reset | Yes | | |
| Movie Browse & Search | Yes | | |
| Trailer Hover Preview | Yes | | |
| Movie Details Page | Yes | | |
| Watchlist & Favorites | Yes | | |
| Ratings | Yes | | |
| Content-Based Recommendations | Yes | | |
| Collaborative / Hybrid Recs | | Yes | |
| Friend Requests | Yes | | |
| Friend Activity Feed | Yes | | |
| Subscription Tiers & Payments | Yes | | |
| In-App Notifications | Yes | | |
| Email Notifications | Yes | | |
| Admin Dashboard (basic) | Yes | | |
| Admin Dashboard (full analytics) | | Yes | |
| OAuth Login (Google) | | Yes | |
| 2FA | | Yes | |
| Advanced Recommendation ML | | | Yes |
| Watch Parties | | | Yes |
| Native Mobile App | | | Yes |
| AI Chatbot Recommendations | | | Yes |

---

## 2. User Roles & Permissions

### 2.1 Role Definitions

#### 2.1.1 Guest (Unauthenticated Visitor)

A visitor who has not registered or logged in.

| Capability | Access |
|---|---|
| Browse trending/popular movies | Limited (first page only) |
| View movie details (basic) | Yes |
| Trailer hover preview | Yes (limited, no tracking) |
| Search movies | Yes (limited results) |
| View movie ratings | Yes |
| Register / Login | Yes |
| Receive recommendations | No |
| Add to watchlist/favorites | No — redirected to login |
| Rate movies | No |
| Social features | No |
| Subscription management | No |
| Access admin | No |

#### 2.1.2 Registered Free User

An authenticated user with a Free plan (no active paid subscription).

| Capability | Access |
|---|---|
| Full movie catalogue browsing | Yes |
| Search & advanced filters | Yes |
| Trailer hover preview | Yes |
| Movie details page | Yes |
| Rate movies | Yes |
| Add to watchlist | Yes (up to 50 items) [ASSUMPTION] |
| Add to favorites | Yes |
| Basic recommendations | Yes (limited — top 10/day) |
| Friend system | Yes (up to 20 friends) [ASSUMPTION] |
| Friend activity visibility | Yes (respects friend's privacy settings) |
| Email & in-app notifications | Yes |
| Profile management | Yes |
| Subscription upgrade | Yes |
| Access premium features | No |
| Unlimited recommendations | No |
| Access admin | No |

#### 2.1.3 Premium User (Active Subscription)

An authenticated user with an active Basic or Premium paid subscription.

| Capability | Access |
|---|---|
| All Free User capabilities | Yes |
| Unlimited recommendations | Yes |
| "Because You Liked X" explainable cards | Yes |
| Hidden Gems recommendations | Yes |
| Unlimited watchlist items | Yes |
| Unlimited friends | Yes |
| Advanced recommendation filters | Yes |
| Download invoices | Yes |
| Priority recommendation refresh | Yes |
| Ad-free experience | Yes |
| Access admin | No |

> **Note**: Distinction between Basic and Premium tiers is defined in Section 5.1. [DECISION REQUIRED] Exact per-tier feature gating to be confirmed by developer.

#### 2.1.4 Admin

A platform administrator. Admins are internally created and cannot self-register.

| Capability | Access |
|---|---|
| All authenticated user capabilities | Yes |
| Admin dashboard | Yes |
| View/search all users | Yes |
| Suspend/unsuspend users | Yes |
| Delete user accounts | Yes |
| View subscription/payment data | Yes |
| Manage subscription plans | Yes |
| View audit logs | Yes |
| View system health | Yes |
| Modify movie metadata (custom tags) | Yes |
| View recommendation analytics | Yes |
| Access other users' private data | Yes (read-only, audited) |

### 2.2 Role-Permission Matrix

| Permission | Guest | Free User | Premium User | Admin |
|---|:---:|:---:|:---:|:---:|
| Browse movies (limited) | Yes | Yes | Yes | Yes |
| Browse movies (full) | No | Yes | Yes | Yes |
| Search movies | Limited | Yes | Yes | Yes |
| View movie details | Yes | Yes | Yes | Yes |
| Trailer hover preview | Yes | Yes | Yes | Yes |
| Rate movies | No | Yes | Yes | Yes |
| Add to watchlist | No | Yes (50 max) | Yes (unlimited) | Yes |
| Add to favorites | No | Yes | Yes | Yes |
| Basic recommendations | No | Yes (10/day) | Yes (unlimited) | Yes |
| Explainable recommendations | No | No | Yes | Yes |
| Social / friends | No | Yes (20 max) | Yes (unlimited) | Yes |
| Friend activity | No | Yes | Yes | Yes |
| Subscription management | No | Yes | Yes | Yes |
| Billing history | No | No | Yes | Yes |
| Admin dashboard | No | No | No | Yes |
| Manage users | No | No | No | Yes |
| View audit logs | No | No | No | Yes |

---

## 3. Functional Requirements

### 3.1 Authentication & Account Management

---

#### FR-AUTH-001 — User Registration (Original)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-001 |
| **Name** | User Registration |
| **Priority** | Must Have |
| **Actor** | Guest |
| **Preconditions** | User is not authenticated; email is not already registered |

**Description**: A guest may create a new account by providing a unique email address, a unique username, and a password meeting complexity requirements.

**Main Flow**:
1. Guest submits registration form with `email`, `username`, `password`, `confirmPassword`.
2. System validates: email format, username uniqueness, password complexity (min 8 chars, min 1 uppercase, min 1 number, min 1 special char) [ASSUMPTION].
3. System checks `email` and `username` do not already exist in the database.
4. System hashes password using bcrypt (cost factor >= 12) [ASSUMPTION].
5. System creates a new User record with `status = PENDING_VERIFICATION`.
6. System generates a signed email verification token (TTL: 24 hours) [ASSUMPTION].
7. System sends verification email to the provided address.
8. System returns HTTP 201 with a success message (does NOT issue an access token yet).

**Alternative Flows**:
- A-1: Email already registered → HTTP 409, error code `EMAIL_ALREADY_EXISTS`.
- A-2: Username already taken → HTTP 409, error code `USERNAME_TAKEN`.
- A-3: Password too weak → HTTP 422, validation error listing specific failures.
- A-4: `password !== confirmPassword` → HTTP 422.

**Business Rules**:
- BR-001: Unverified accounts cannot log in or access any authenticated feature.
- BR-002: Passwords must never be stored in plaintext.
- BR-003: Usernames must be 3–30 characters, alphanumeric plus underscores only [ASSUMPTION].

**Postconditions**: New user record exists with `status = PENDING_VERIFICATION`; verification email sent.

**Acceptance Criteria**:
- Given a guest submits valid unique credentials, when the form is submitted, then the system creates an account and sends a verification email.
- Given a duplicate email is submitted, when the form is submitted, then the system returns a 409 error with `EMAIL_ALREADY_EXISTS`.

---

#### FR-AUTH-002 — Email Verification (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-002 |
| **Name** | Email Verification |
| **Priority** | Must Have |
| **Actor** | Guest (newly registered) |
| **Preconditions** | FR-AUTH-001 completed; user has received verification email |

**Main Flow**:
1. User clicks the verification link in their email (contains a signed token).
2. System validates the token: checks signature, checks expiry, checks it has not been used.
3. System updates user `status` to `ACTIVE` and marks email as verified.
4. System redirects user to login page with a success message.

**Alternative Flows**:
- A-1: Token expired (>24h) → HTTP 400, error code `TOKEN_EXPIRED`. System offers a "resend verification" option.
- A-2: Token already used → HTTP 400, error code `TOKEN_USED`.
- A-3: Token invalid/tampered → HTTP 400, error code `TOKEN_INVALID`.

**Acceptance Criteria**:
- Given a valid unexpired verification token, when the link is clicked, then the account is activated and the user is redirected to login.

---

#### FR-AUTH-003 — User Login (Original)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-003 |
| **Name** | User Login |
| **Priority** | Must Have |
| **Actor** | Registered User (any role) |
| **Preconditions** | User account is ACTIVE; user is not currently authenticated |

**Main Flow**:
1. User submits login form with `emailOrUsername` and `password`.
2. System looks up user by email or username.
3. System verifies password against stored hash using bcrypt.compare().
4. System checks account `status` is `ACTIVE`.
5. System resets failed login counter to 0.
6. System generates a short-lived JWT access token (TTL: 15 minutes) [ASSUMPTION] and a long-lived refresh token (TTL: 7 days) [ASSUMPTION].
7. Refresh token stored securely: hashed in DB; sent to client via httpOnly cookie [ASSUMPTION].
8. System returns HTTP 200 with access token in body and refresh token in httpOnly cookie.

**Alternative Flows**:
- A-1: Email/username not found → HTTP 401, generic error `INVALID_CREDENTIALS` (no revealing which field failed).
- A-2: Password incorrect → HTTP 401, `INVALID_CREDENTIALS`. Increment failed login counter.
- A-3: Account `PENDING_VERIFICATION` → HTTP 403, `ACCOUNT_NOT_VERIFIED`. Offer resend verification.
- A-4: Account `SUSPENDED` → HTTP 403, `ACCOUNT_SUSPENDED`.
- A-5: Account locked → HTTP 429, `ACCOUNT_LOCKED`, include `retryAfter` timestamp.

**Business Rules**:
- BR-004: After 5 consecutive failed login attempts within 15 minutes, lock the account for 15 minutes [ASSUMPTION].
- BR-005: Access and refresh tokens must be signed with a secure, environment-variable-stored secret key.
- BR-006: Error messages MUST NOT reveal whether email or password was incorrect (prevents enumeration).

**Acceptance Criteria**:
- Given valid credentials for an ACTIVE account, then the system returns a valid access token and sets refresh cookie.
- Given 5 consecutive failed attempts within 15 minutes, then subsequent attempts return HTTP 429.

---

#### FR-AUTH-004 — JWT Refresh (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-004 |
| **Name** | JWT Access Token Refresh |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. Client detects access token expiry (via 401 response or pre-emptive check).
2. Client sends refresh request; refresh token sent via httpOnly cookie.
3. System validates refresh token: signature, expiry, revocation status.
4. System issues a new access token and rotates the refresh token (old one revoked).
5. Returns HTTP 200 with new access token and new refresh cookie.

**Alternative Flows**:
- A-1: Refresh token expired → HTTP 401, `REFRESH_TOKEN_EXPIRED`. User must log in again.
- A-2: Refresh token revoked → HTTP 401, `REFRESH_TOKEN_REVOKED`.

**Business Rules**:
- BR-007: Implement refresh token rotation — each use issues a new refresh token and invalidates the old [ASSUMPTION].
- BR-008: If a revoked refresh token is presented again, revoke ALL sessions for that user (token theft indicator).

---

#### FR-AUTH-005 — Logout (Original)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-005 |
| **Name** | User Logout |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User triggers logout.
2. System revokes/invalidates the refresh token associated with the session in the database.
3. System clears the httpOnly cookie.
4. Returns HTTP 200.

**Business Rules**:
- BR-009: Logout MUST invalidate the server-side refresh token. Clearing only the client cookie is insufficient.

---

#### FR-AUTH-006 — Password Reset (Original)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-006 |
| **Name** | Forgot Password / Password Reset |
| **Priority** | Must Have |
| **Actor** | Guest or Registered User |

**Main Flow**:
1. User submits their registered email address.
2. System looks up the email. **Regardless of whether the email exists, returns HTTP 200** (prevents email enumeration).
3. If the email exists: system generates a signed password-reset token (TTL: 1 hour) [ASSUMPTION] and sends the reset email.
4. User clicks reset link, submits new password + confirmation.
5. System validates token, validates password complexity, hashes new password.
6. System invalidates all existing refresh tokens for the user (forces re-login on all devices).
7. System marks reset token as used.

**Alternative Flows**:
- A-1: Reset token expired → HTTP 400, `TOKEN_EXPIRED`.
- A-2: Reset link already used → HTTP 400, `TOKEN_USED`.
- A-3: New password same as current → HTTP 422, `PASSWORD_SAME_AS_CURRENT` [ASSUMPTION].

---

#### FR-AUTH-007 — Profile Management (Original)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-007 |
| **Name** | Profile Update |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User updates `displayName`, `bio`, or uploads a new avatar image.
2. Avatar: JPEG/PNG only, max 5MB [ASSUMPTION]. Validated server-side.
3. System stores image in cloud object storage and updates `avatar_url`.
4. System returns the updated user profile.

**Business Rules**:
- BR-010: Bio must not exceed 500 characters [ASSUMPTION].
- BR-011: Avatar file type must be validated server-side (not only by file extension).

---

#### FR-AUTH-008 — Password Change (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-008 |
| **Name** | Authenticated Password Change |
| **Priority** | Should Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. Authenticated user submits `currentPassword`, `newPassword`, `confirmNewPassword`.
2. System validates `currentPassword` against stored hash.
3. System validates `newPassword` complexity.
4. System hashes and stores new password.
5. System revokes all other active refresh tokens (forcing re-login on other devices).

---

#### FR-AUTH-009 — Account Deletion (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-009 |
| **Name** | Account Deletion (Right to Be Forgotten) |
| **Priority** | Should Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User initiates account deletion via the Settings > Danger Zone page.
2. System presents a confirmation dialog requiring password re-entry.
3. System soft-deletes the account: `status = DELETED`, anonymizes PII fields (email → hashed, username → [deleted_uuid]).
4. System cancels any active subscriptions at the payment gateway.
5. System revokes all tokens and clears cookies.
6. System sends a final account deletion confirmation email.

**Business Rules**:
- BR-012: Ratings are anonymized (`user_id = null`, displayed as `[deleted user]`) — not fully deleted — to preserve platform integrity.
- BR-013: Billing history retained per financial/legal requirements for 7 years [ASSUMPTION].

---

#### FR-AUTH-010 — Rate Limiting on Auth Endpoints (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-AUTH-010 |
| **Name** | Auth Endpoint Rate Limiting |
| **Priority** | Must Have |

**Rules**:
- `POST /api/v1/auth/login`: Max 10 attempts per IP per 15 minutes.
- `POST /api/v1/auth/register`: Max 5 registrations per IP per hour.
- `POST /api/v1/auth/forgot-password`: Max 3 requests per email per hour.
- Exceeding limits returns HTTP 429 with `Retry-After` header.

---

### 3.2 Movie Discovery

---

#### FR-MOV-001 — Home Feed (Original)

| Field | Value |
|---|---|
| **ID** | FR-MOV-001 |
| **Name** | Home Feed |
| **Priority** | Must Have |
| **Actor** | Guest, Free User, Premium User |

**Description**: The home page displays multiple categorized rows of movie cards: Trending, Popular, Top-Rated, and (for authenticated users) Recommended for You.

**Main Flow**:
1. System fetches categorized movie data from TMDB API (or Redis cache).
2. System renders horizontal rows of movie cards with poster images.
3. For authenticated users, a personalized "Recommended for You" row is appended.

**Business Rules**:
- BR-014: Each category row displays a minimum of 10 movies.
- BR-015: Movie card data must include: `title`, `poster_url`, `platform_rating`, `genres`, `release_year`, `has_trailer`.

---

#### FR-MOV-002 — Movie Details Page (Original)

| Field | Value |
|---|---|
| **ID** | FR-MOV-002 |
| **Name** | Movie Details |
| **Priority** | Must Have |
| **Actor** | All |

**Required Fields Displayed**: Title, full synopsis, poster, backdrop image, genres, release year, runtime, original language, TMDB rating, platform aggregate rating, cast list (name + character + profile photo), director, embedded trailer (YouTube), similar movies row.

**User Actions on This Page**:
- Rate the movie (1–5 stars) [DECISION REQUIRED: 1–5 or 1–10]
- Add/remove from watchlist
- Add/remove from favorites
- Play full trailer (YouTube embed)

**Auth-Gated Actions**: Rating, Watchlist, and Favorites controls are visible but disabled for guests with a "Login to use" tooltip.

---

#### FR-MOV-003 — Movie Search (Original)

| Field | Value |
|---|---|
| **ID** | FR-MOV-003 |
| **Name** | Movie Search |
| **Priority** | Must Have |
| **Actor** | All |

**Main Flow**:
1. User types a search query.
2. System debounces input by 300ms [ASSUMPTION] then queries TMDB search API (or local cache).
3. Results displayed as a paginated grid.
4. Guests see first page only (20 results). Authenticated users see full paginated results.

**Filtering Parameters (Proposed)**:
- Genre (multi-select)
- Release year range (`year_from`, `year_to`)
- Rating minimum
- Language (ISO code)
- Sort by: Popularity, Rating, Release Date, Title

---

#### FR-MOV-004 — Trailer Hover Preview (Original)

| Field | Value |
|---|---|
| **ID** | FR-MOV-004 |
| **Name** | Trailer Hover Preview |
| **Priority** | Must Have |
| **Actor** | All (desktop) |

**Detailed Behavior Specification**:

1. **Hover Start**: User moves mouse cursor over a movie card.
2. **Delay**: System waits 800ms [ASSUMPTION] before initiating trailer load. If cursor leaves before 800ms elapses, no trailer loads.
3. **Loading State**: After 800ms, display a subtle loading spinner on the card while the iframe loads.
4. **Autoplay**: Trailer begins playing muted within the card bounds (card expands slightly or overlays); no page navigation.
5. **Unmute Control**: An unmute icon button is visible in the card corner. Clicking toggles audio.
6. **Hover End**: When cursor leaves the card, stop video, destroy/reset the player, revert to static poster. All audio stops.
7. **Only One Active at a Time**: If user hovers a second card while one is previewing, stop the first preview; start the new 800ms timer.

**Mobile / Touch Fallback (Proposed)**:
- On touch devices (detected via `pointer: coarse` media query), hover does not exist.
- Single tap on a movie card navigates directly to the movie details page.
- The movie details page contains a full-embedded trailer for mobile users.
- [ASSUMPTION]: There is intentionally no mobile hover-preview; this is a deliberate UX decision.

**Failure Handling (Proposed)**:
- If `has_trailer = false` or `trailer_key` is null: skip preview entirely. No spinner, no error. Card is a normal static clickable card.
- If YouTube embed fails to load (network error, ad-blocker): suppress error silently; revert to static poster after a 3-second timeout [ASSUMPTION].
- If TMDB video endpoint returns no trailer results: `has_trailer` is set to `false` during data sync and cached.

**Browser Autoplay Restrictions (Proposed)**:
- All major browsers allow muted autoplay. The system MUST autoplay muted by default to comply with browser policies.
- If the browser blocks even muted autoplay: revert to static poster. Log the block event client-side for analytics.

**Bandwidth Considerations (Proposed)**:
- Trailers are YouTube iframe embeds; no raw video is self-hosted.
- On slow connections (Network Information API detection, effectiveType = "2g") [ASSUMPTION]: do not load trailer preview. Show a tooltip "Preview unavailable on slow connection" instead.

---

#### FR-MOV-005 — Watchlist (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-MOV-005 |
| **Name** | Watchlist |
| **Priority** | Must Have |
| **Actor** | Authenticated Users |

**Description**: Users can save movies they intend to watch in a personal watchlist.

**Business Rules**:
- Free users: max 50 items [ASSUMPTION].
- Premium users: unlimited.
- Adding a duplicate returns HTTP 409 `DUPLICATE_WATCHLIST`.
- Watchlist is private by default; user can expose it to friends via privacy settings.

---

#### FR-MOV-006 — Favorites (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-MOV-006 |
| **Name** | Favorites |
| **Priority** | Must Have |
| **Actor** | Authenticated Users |

**Description**: Users can mark movies as favorites (distinct from watchlist: favorites = "loved it"; watchlist = "want to watch").

**Business Rules**:
- Favorites are used as a high-weight positive signal for the recommendation engine.
- Favorites visibility configurable via privacy settings (PRIVATE / FRIENDS / PUBLIC).

---

#### FR-MOV-007 — Movie Rating (Original)

| Field | Value |
|---|---|
| **ID** | FR-MOV-007 |
| **Name** | Movie Rating |
| **Priority** | Must Have |
| **Actor** | Authenticated Users |

**Rating Scale**: 1–5 stars [DECISION REQUIRED: 1–5 or 1–10]

**Business Rules**:
- One rating per user per movie.
- Rating can be updated (PATCH) or deleted (DELETE).
- Ratings are the primary recommendation input signal.
- Platform aggregate rating displayed on cards is the CineMatch average, not TMDB's.

---

#### FR-MOV-008 — Watch History (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-MOV-008 |
| **Name** | Watch History / Recently Viewed |
| **Priority** | Should Have |
| **Actor** | Authenticated Users |

**Description**: Every time an authenticated user views a movie detail page, the system records it. This powers the "Continue Exploring" recommendation category and the Recently Viewed section.

**Business Rules**:
- Maximum 100 entries retained per user (oldest purged) [ASSUMPTION].
- User can clear their entire watch history.
- Watch history is private by default; configurable via privacy settings.

---

### 3.3 Recommendation Engine

---

#### FR-REC-001 — Recommendation Signal Collection (Original)

| Field | Value |
|---|---|
| **ID** | FR-REC-001 |
| **Name** | Recommendation Input Signals |
| **Priority** | Must Have |

The recommendation engine consumes the following signals, ordered by weight:

| Signal | Weight | Notes |
|---|---|---|
| Explicit Rating (4–5 stars) | High (positive) | Strongest like signal |
| Favorite Added | High (positive) | Explicit "loved it" |
| Explicit Rating (1–2 stars) | High (negative) | Avoid similar content |
| Watchlist Added | Medium | Intent to watch |
| Movie Detail Page View | Low | Implicit interest |
| Onboarding Quiz Preferences | Medium (cold-start) | Used until real signals accumulate |
| Friend Favorites (social signal) | Low | Indirect social influence |

---

#### FR-REC-002 — MVP Content-Based Recommendation Algorithm (Original)

| Field | Value |
|---|---|
| **ID** | FR-REC-002 |
| **Name** | MVP Content-Based Filtering |
| **Priority** | Must Have |

**Algorithm Description**:

The MVP algorithm is **Content-Based Filtering (CBF)** — it requires no other users' data and naturally handles new-movie cold-start.

1. Build a user preference profile from the user's rated and favorited movies:
   - Aggregate `genres`, `director`, `cast`, and `keywords` from liked movies (rating >= 4 or favorited).
   - Apply negative weight for features from disliked movies (rating <= 2).
2. Score every movie in the catalogue the user has NOT yet rated or viewed against this preference profile using weighted feature overlap.
3. Sort by score descending.
4. Return top N: N = 10 for Free users, unlimited for Premium.

**Cold-Start: New User**:
- If user has fewer than 5 rated/favorited movies: use onboarding quiz preferences to seed the profile.
- If user skipped the quiz AND has fewer than 5 signals: serve globally trending movies under the label "Explore Popular Movies" rather than "Recommended for You."
- The UI label explicitly reflects data state: never show "Recommended for You" for cold-start users (to avoid misleading the user).

**Cold-Start: New Movie**:
- New movies with no platform ratings are eligible for CBF immediately (metadata from TMDB provides genre, cast, keywords).
- New movies excluded from Collaborative Filtering until they accumulate at least 10 platform ratings [ASSUMPTION].

---

#### FR-REC-003 — Phase 2 Hybrid Recommendation Engine (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-REC-003 |
| **Name** | Hybrid Recommendation Engine (Phase 2) |
| **Priority** | Should Have |

**Description**: Phase 2 adds Collaborative Filtering (CF) layered onto the CBF foundation.

**CF Approach**: User-item matrix factorization via SVD or ALS (Python Surprise library) [ASSUMPTION]. Finds users with similar rating profiles and recommends movies they liked that the current user has not seen.

**Hybrid Score**: `final_score = alpha * CBF_score + (1 - alpha) * CF_score` where `alpha` is tuned based on available data volume [ASSUMPTION].

---

#### FR-REC-004 — Recommendation Categories (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-REC-004 |
| **Name** | Recommendation Categories |
| **Priority** | Should Have |

| Category Label | Description | Premium Required |
|---|---|---|
| "Recommended for You" | Primary personalized recommendations | No (limited) |
| "Because You Liked X" | Explainable, anchored to a specific liked movie | Yes |
| "Trending for You" | Trending within the user's preferred genres | No |
| "Hidden Gems" | High-rated, low-popularity movies in user's taste | Yes |
| "Continue Exploring" | Based on recently viewed movies | No |
| "Your Friends Loved" | Movies that friends rated 4 or 5 stars | No |

---

#### FR-REC-005 — Recommendation Explainability (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-REC-005 |
| **Name** | Explainable Recommendations |
| **Priority** | Should Have |

**Description**: Premium users see an explanation beneath each recommended movie card.

**Example**: *"Recommended because you loved Interstellar — Sci-Fi, Christopher Nolan"*

The explanation surfaces the top 2 matching features (genre, director, or actor) linking the recommended movie to the strongest user signal that drove the recommendation.

---

#### FR-REC-006 — Recommendation Performance (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-REC-006 |
| **Name** | Recommendation Performance Requirements |
| **Priority** | Must Have |

- Recommendations are pre-computed and cached in Redis per user (TTL: 6 hours) [ASSUMPTION].
- API response from cache: under 300ms.
- Re-computation is triggered automatically when: new rating added, new favorite added, watchlist add.
- Full background re-computation runs every 6 hours for all active users.
- Cold-start compute (first time, no cache) must complete within 2 seconds [ASSUMPTION].

---

#### FR-REC-007 — Onboarding Preference Quiz (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-REC-007 |
| **Name** | Onboarding Preference Quiz |
| **Priority** | Should Have |
| **Actor** | Newly Registered User |

**Main Flow**:
1. After first login post-email-verification, user is shown an onboarding screen.
2. User selects at least 3 favorite genres (multi-select from a curated genre list).
3. Optionally selects favorite actors or directors from a curated list.
4. Optionally rates 3–5 movies from a curated "starter" movie list (immediate rating signals).
5. Preferences saved to `user_preferences` table.
6. User may skip; system sets `quiz_completed = false`.

---

## 4. Social Features

### 4.1 User Search

#### FR-SOC-001 — Search Users

| Field | Value |
|---|---|
| **ID** | FR-SOC-001 |
| **Name** | Search Users |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User types a username or display name in the user search input.
2. System queries the `users` table by `username` or `display_name` (case-insensitive, partial match).
3. Returns paginated results excluding deleted, suspended, and blocked users.
4. Each result card shows: avatar, username, displayName, mutual friends count.

**Privacy Rules**:
- Users with `profile_visibility = PRIVATE` appear in results but display username only (no bio, no stats).
- Blocked users are completely invisible to each other in search results.

---

### 4.2 Friend Requests

#### FR-SOC-002 — Send Friend Request (Original)

| Field | Value |
|---|---|
| **ID** | FR-SOC-002 |
| **Name** | Send Friend Request |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User views another user's profile and clicks "Add Friend."
2. System creates a `friend_requests` record with `status = PENDING`.
3. System sends an in-app notification to the recipient.

**Business Rules**:
- Cannot send a request to yourself.
- Cannot send a request if one is already PENDING in either direction.
- Cannot send a request if already friends.
- Cannot send a request to a user who has blocked you.
- Free users: maximum 20 total friendships [ASSUMPTION].
- If recipient has `allow_friend_requests = false`: return HTTP 403 `FRIEND_REQUESTS_DISABLED`.

---

#### FR-SOC-003 — Accept / Reject Friend Request (Original)

| Field | Value |
|---|---|
| **ID** | FR-SOC-003 |
| **Name** | Accept or Reject Friend Request |
| **Priority** | Must Have |
| **Actor** | Authenticated User (recipient) |

**Accept Flow**:
1. Recipient clicks "Accept."
2. `friend_requests.status` → `ACCEPTED`.
3. System creates a canonical bidirectional `friendships` record.
4. System sends an in-app notification to the requester.

**Reject Flow**:
1. Recipient clicks "Reject."
2. `friend_requests.status` → `REJECTED`.
3. No notification sent to the requester [ASSUMPTION — avoids awkwardness].

---

#### FR-SOC-004 — Remove Friend (Original)

| Field | Value |
|---|---|
| **ID** | FR-SOC-004 |
| **Name** | Remove Friend |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User clicks "Remove Friend" on a friend's profile or in the friends list.
2. The `friendships` record is deleted.
3. No notification is sent to the removed user [ASSUMPTION].
4. The removed friend's activity disappears from the user's activity feed immediately.

---

#### FR-SOC-005 — Block User (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-SOC-005 |
| **Name** | Block User |
| **Priority** | Should Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User blocks another user via their profile.
2. If currently friends: friendship record is deleted automatically.
3. Any pending friend requests between them are cancelled.
4. A `blocks` record is created.
5. Blocker and blocked user become invisible to each other in: search results, activity feeds, friend requests.
6. Block is unilateral and silent — the blocked user sees the blocker as non-existent, not as "blocked."

---

#### FR-SOC-006 — Friend Activity Feed (Original)

| Field | Value |
|---|---|
| **ID** | FR-SOC-006 |
| **Name** | Friend Activity Feed |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Description**: Users can view a chronological feed of their friends' CineMatch activity, subject to each friend's privacy settings.

**Activity Types**:
- Friend rated a movie (if friend's `ratings_visibility` = PUBLIC or FRIENDS)
- Friend added a movie to favorites (if `favorites_visibility` = PUBLIC or FRIENDS)
- Friend added a movie to watchlist (if `watchlist_visibility` = PUBLIC or FRIENDS)

**What Happens When**:
- **Friend is removed**: Their activity disappears from the feed immediately.
- **Friend's account is deleted**: Their activity items display as `[deleted user]`.
- **Friend changes privacy to PRIVATE**: Their activity disappears from all friends' feeds immediately.
- **User blocks another**: Both users' activity disappears from each other's feeds.

---

### 4.3 Privacy Settings

#### FR-SOC-007 — User Privacy Controls (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-SOC-007 |
| **Name** | User Privacy Settings |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

| Setting | Options | Default |
|---|---|---|
| Profile visibility | PUBLIC / FRIENDS / PRIVATE | PUBLIC |
| Ratings visibility | PUBLIC / FRIENDS / PRIVATE | FRIENDS |
| Favorites visibility | PUBLIC / FRIENDS / PRIVATE | FRIENDS |
| Watchlist visibility | PUBLIC / FRIENDS / PRIVATE | PRIVATE |
| Watch history visibility | PUBLIC / FRIENDS / PRIVATE | PRIVATE |
| Allow friend requests | EVERYONE / NOBODY | EVERYONE |
| Show in user search | YES / NO | YES |

---

## 5. Subscription & Payment System

### 5.1 Subscription Plans

**[DECISION REQUIRED]**: Exact pricing finalized by the developer. Values below are illustrative.

| Feature | Free | Basic | Premium |
|---|---|---|---|
| Movie browsing | Yes | Yes | Yes |
| Search & filter | Yes | Yes | Yes |
| Trailer hover preview | Yes | Yes | Yes |
| Daily recommendations | 10/day | 50/day | Unlimited |
| Watchlist capacity | 50 items | 200 items | Unlimited |
| Friends limit | 20 | 100 | Unlimited |
| Explainable recommendations | No | No | Yes |
| Hidden Gems category | No | No | Yes |
| Billing history & invoices | No | Yes | Yes |
| Ad-free experience | No | Yes | Yes |
| **Price (INR/month)** | Rs.0 | Rs.99 | Rs.199 |
| **Price (USD/month)** | $0 | $2 | $4 |

---

### 5.2 Subscription State Machine

```
[NEW USER]
    |
    v
  FREE (default on registration)
    |
    |-- [Subscribe to paid plan] ----> TRIALING (if trial enabled)
    |                                      |
    |                                      |-- [Trial ends, payment OK] --> ACTIVE
    |                                      |
    |-- [Subscribe, no trial] --------> ACTIVE
                                           |
                                           |-- [Renewal succeeds] -------> ACTIVE (period extended)
                                           |
                                           |-- [Renewal fails] ----------> PAST_DUE
                                           |                                  |
                                           |                                  |-- [Retry OK] --> ACTIVE
                                           |                                  |
                                           |                                  |-- [3-day grace expires] --> CANCELED
                                           |
                                           |-- [User cancels] -----------> CANCELED
                                                                              |
                                                                              |-- [Period ends] --> EXPIRED
                                                                              |
                                                                              |-- [Resubscribes] --> ACTIVE
  EXPIRED --> FREE (access reverted)
```

**Subscription States**:

| State | Description |
|---|---|
| `FREE` | Default — no paid plan active |
| `TRIALING` | Free trial period active [ASSUMPTION: 7 days] |
| `ACTIVE` | Active paid subscription |
| `PAST_DUE` | Payment failed; grace period active (3 days) [ASSUMPTION] |
| `CANCELED` | User or system canceled; premium access retained until billing period end |
| `EXPIRED` | Billing period ended; access reverted to FREE |

---

### 5.3 Subscription Functional Requirements

#### FR-SUB-001 — Subscription Initiation (Original)

| Field | Value |
|---|---|
| **ID** | FR-SUB-001 |
| **Name** | Subscribe to Paid Plan |
| **Priority** | Must Have |
| **Actor** | Authenticated User |

**Main Flow**:
1. User selects a plan on the Pricing page and clicks "Subscribe."
2. Backend creates a checkout order via the payment gateway API.
3. Frontend opens the gateway's checkout modal or redirects to hosted checkout.
4. User completes payment.
5. Payment gateway sends a signed webhook to the backend.
6. Backend verifies the webhook signature.
7. Backend updates subscription: `status = ACTIVE`, `plan = selected_plan`, `current_period_end = now + 30 days`.
8. System dispatches a subscription activation email.

---

#### FR-SUB-002 — Subscription Renewal (Original)

| Field | Value |
|---|---|
| **ID** | FR-SUB-002 |
| **Name** | Auto-Renewal |
| **Priority** | Must Have |

**Success Flow**:
1. Gateway auto-charges on the renewal date.
2. Success webhook received → extend `current_period_end` by 30 days. Status stays `ACTIVE`.
3. Send renewal confirmation email.

**Failure Flow**:
1. Failure webhook → set `status = PAST_DUE`, begin 3-day grace period [ASSUMPTION].
2. Send "Payment Failed" email + in-app notification with "Update Payment" CTA.
3. Gateway retries (per gateway retry config [DECISION REQUIRED]).
4. Retry success → revert to `ACTIVE`.
5. Grace period expires without payment → `status = CANCELED` → `EXPIRED` at period end.

---

#### FR-SUB-003 — Subscription Cancellation (Original)

| Field | Value |
|---|---|
| **ID** | FR-SUB-003 |
| **Name** | Cancel Subscription |
| **Priority** | Must Have |
| **Actor** | Premium User |

**Main Flow**:
1. User initiates cancellation from the Billing page.
2. System calls gateway API to cancel the recurring subscription.
3. Sets `cancel_at_period_end = true`, `status = CANCELED`.
4. User retains Premium access until `current_period_end`.
5. At `current_period_end`: `status = EXPIRED`, access reverts to FREE.
6. System sends cancellation confirmation email.

**Business Rules**:
- No pro-rated refunds on cancellation [ASSUMPTION — developer to confirm].
- User may resubscribe at any time.

---

#### FR-SUB-004 — Upgrade / Downgrade (Original)

| Field | Value |
|---|---|
| **ID** | FR-SUB-004 |
| **Name** | Plan Upgrade / Downgrade |
| **Priority** | Should Have |
| **Actor** | Premium User |

- **Upgrade**: Takes effect immediately; pro-rated difference charged for the remainder of the current period.
- **Downgrade**: Takes effect at the end of the current billing period [ASSUMPTION].

---

#### FR-SUB-005 — Billing History (Original)

| Field | Value |
|---|---|
| **ID** | FR-SUB-005 |
| **Name** | Billing History |
| **Priority** | Must Have |
| **Actor** | Premium User |

**Description**: Premium users can view all past payment transactions: date, plan, amount, currency, status, and a link to the gateway-provided invoice or receipt.

---

#### FR-SUB-006 — Webhook Idempotency (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-SUB-006 |
| **Name** | Webhook Idempotency |
| **Priority** | Must Have |

**Business Rules**:
- Every incoming webhook must have its `event_id` checked against the `payment_webhook_events` table before processing.
- If `event_id` already exists and `processed = true`: return HTTP 200 immediately without re-processing.
- Every webhook event (processed or not) is persisted to `payment_webhook_events` for audit.

---

#### FR-SUB-007 — Payment Data Security (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-SUB-007 |
| **Name** | Payment Data Security |
| **Priority** | Must Have |

**CRITICAL RULES**:
- **The system MUST NEVER store raw card numbers, CVV, expiry dates, or any PCI-DSS sensitive payment data.**
- All card tokenization is fully delegated to Stripe/Razorpay.
- CineMatch backend stores only: gateway customer ID, gateway subscription ID, last 4 digits of card (gateway-provided, not user-submitted), payment status, amounts, and timestamps.
- All payment webhook endpoints MUST verify the HMAC signature before any processing.

---

## 6. Admin System

### 6.1 Admin Authentication

#### FR-ADMIN-001 — Admin Login (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-ADMIN-001 |
| **Name** | Admin Login |
| **Priority** | Must Have |

**Rules**:
- Admin accounts are created directly in the database by a developer (no self-registration path exists).
- Admin login uses the same email/password endpoint as regular users, but the system checks `role = ADMIN` before granting access to admin routes.
- [ASSUMPTION]: Admin access tokens have a shorter TTL (5 minutes) for additional security.
- All admin actions are recorded in the `audit_logs` table.

---

#### FR-ADMIN-002 — Admin Dashboard (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-ADMIN-002 |
| **Name** | Admin Dashboard |
| **Priority** | Must Have |

**Dashboard Metrics**:
- Total registered users
- Active (paid) subscribers count
- New registrations (last 7 days and last 30 days)
- Monthly Recurring Revenue (MRR) [ASSUMPTION: computed from active subscriptions]
- Count of payment failures in the last 30 days
- List of recent failed payments
- List of recent admin audit actions

---

#### FR-ADMIN-003 — User Management (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-ADMIN-003 |
| **Name** | Admin User Management |
| **Priority** | Must Have |

**Capabilities**:
- Search users by email, username, or UUID.
- View user detail: email, username, role, status, registration date, subscription status, last login timestamp.
- Suspend a user account (`status = SUSPENDED`; all active sessions revoked; user cannot log in).
- Unsuspend a user account.
- Soft-delete a user account (with audit trail).
- View a user's full subscription and payment history.

**Business Rules**:
- Admins cannot suspend or delete other admin accounts.
- Every suspension, unsuspension, and deletion is logged in `audit_logs` with admin ID, target user ID, timestamp, and reason.

---

#### FR-ADMIN-004 — Subscription & Payment Overview (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-ADMIN-004 |
| **Name** | Admin Subscription & Payment Management |
| **Priority** | Should Have |

**Capabilities**:
- View all subscriptions filterable by status, plan, date range.
- View all payment transactions.
- Manually override a subscription (e.g., extend trial for a specific user).
- All overrides are audit-logged with reason.

---

#### FR-ADMIN-005 — Audit Logs (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-ADMIN-005 |
| **Name** | Admin Audit Logs |
| **Priority** | Must Have |

**Description**: Every privileged admin action creates an immutable audit log entry in `audit_logs`.

**Logged Events**: User suspended, user unsuspended, user deleted, subscription manually overridden, plan configuration changed, admin login, admin logout.

**Audit Log Fields**: `id`, `admin_id`, `action_type`, `target_entity`, `target_id`, `metadata_json`, `ip_address`, `created_at`.

---

## 7. Notification System

### 7.1 Notification Types

#### FR-NOTIF-001 — In-App Notifications (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-NOTIF-001 |
| **Name** | In-App Notification System |
| **Priority** | Must Have |

| Event | Trigger | Recipient |
|---|---|---|
| `FRIEND_REQUEST_RECEIVED` | Friend request sent | Recipient |
| `FRIEND_REQUEST_ACCEPTED` | Request accepted | Requester |
| `SUBSCRIPTION_ACTIVATED` | Payment webhook confirms success | Subscriber |
| `RENEWAL_REMINDER` | 3 days before renewal date | Subscriber |
| `PAYMENT_FAILED` | Payment failure webhook | Subscriber |
| `SUBSCRIPTION_CANCELED` | Cancellation confirmed | Subscriber |
| `SUBSCRIPTION_EXPIRED` | Billing period ends without renewal | Subscriber |

**Notification Object Structure**:

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "type": "FRIEND_REQUEST_RECEIVED",
  "title": "New Friend Request",
  "body": "john_doe sent you a friend request",
  "action_url": "/friends",
  "is_read": false,
  "created_at": "2026-08-15T10:00:00Z"
}
```

**Business Rules**:
- Client polls `GET /notifications` every 30 seconds [ASSUMPTION — WebSockets in Phase 2].
- Unread count badge displayed on the notification bell in the navigation bar.
- Notifications can be marked as read individually or all at once.
- Notification auto-deletion after 90 days [ASSUMPTION].

---

#### FR-NOTIF-002 — Email Notifications (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-NOTIF-002 |
| **Name** | Email Notification System |
| **Priority** | Must Have |

| Event | Email Template |
|---|---|
| Registration | Welcome + Email Verification link |
| Verification resend | Verification link only |
| Password Reset | Secure reset link (TTL 1 hour) |
| Subscription Activated | Plan name, renewal date, features unlocked |
| Renewal Success | New renewal date, amount charged |
| Payment Failed | Failure reason, link to update payment method |
| Subscription Canceled | End date of premium access |
| Renewal Reminder (3 days prior) | Plan details, renewal date, amount |

**Business Rules**:
- Transactional emails (verification, password reset, payment events) cannot be unsubscribed from.
- Marketing-type emails (weekly digest, recommendation highlights) must include an unsubscribe link.
- Email delivery failures must be logged; they must NOT block the primary action (e.g., registration succeeds even if email fails — retry is scheduled).

---

#### FR-NOTIF-003 — Notification Preferences (Proposed)

| Field | Value |
|---|---|
| **ID** | FR-NOTIF-003 |
| **Name** | Notification Preferences |
| **Priority** | Should Have |
| **Actor** | Authenticated User |

| Preference | Default | Can Disable |
|---|---|---|
| Email: payment events | ON | No (critical transactional) |
| Email: friend requests | ON | Yes |
| Email: renewal reminders | ON | Yes |
| Email: weekly recommendation digest | ON | Yes |
| In-app: friend requests | ON | Yes |
| In-app: subscription events | ON | Yes |
| In-app: new recommendations | ON | Yes |

---

## 8. Database Design

### 8.1 Entity Specifications

**[ASSUMPTION]**: Database is PostgreSQL. Primary keys are UUID generated via `gen_random_uuid()`. All timestamps are `TIMESTAMPTZ`.

---

#### Table: `users`

| Column | Type | Required | Default | Description |
|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | Primary key |
| `username` | VARCHAR(30) | Yes | — | Unique; 3–30 chars; alphanumeric + underscore |
| `email` | VARCHAR(255) | Yes | — | Unique; validated email format |
| `password_hash` | VARCHAR(255) | Yes | — | bcrypt hash |
| `display_name` | VARCHAR(100) | No | NULL | Shown on UI |
| `bio` | TEXT | No | NULL | Max 500 chars |
| `avatar_url` | TEXT | No | NULL | URL to avatar image |
| `role` | ENUM | Yes | 'USER' | 'USER' or 'ADMIN' |
| `status` | ENUM | Yes | 'PENDING_VERIFICATION' | 'PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DELETED' |
| `email_verified` | BOOLEAN | Yes | false | — |
| `email_verified_at` | TIMESTAMPTZ | No | NULL | — |
| `failed_login_count` | INTEGER | Yes | 0 | Brute-force counter |
| `locked_until` | TIMESTAMPTZ | No | NULL | Account lock expiry |
| `quiz_completed` | BOOLEAN | Yes | false | Onboarding quiz flag |
| `last_login_at` | TIMESTAMPTZ | No | NULL | Most recent successful login |
| `created_at` | TIMESTAMPTZ | Yes | NOW() | — |
| `updated_at` | TIMESTAMPTZ | Yes | NOW() | — |
| `deleted_at` | TIMESTAMPTZ | No | NULL | Soft-delete timestamp |

**Indexes**: `users(email)`, `users(username)`, `users(status)`
**Constraints**: `UNIQUE(email)`, `UNIQUE(username)`

---

#### Table: `subscription_plans`

| Column | Type | Required | Default | Description |
|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | Primary key |
| `name` | VARCHAR(50) | Yes | — | e.g., 'Basic', 'Premium' |
| `slug` | VARCHAR(50) | Yes | — | e.g., 'basic', 'premium' |
| `price_inr` | DECIMAL(10,2) | Yes | — | Monthly price in INR |
| `price_usd` | DECIMAL(10,2) | Yes | — | Monthly price in USD |
| `features_json` | JSONB | Yes | — | Feature list as JSON |
| `max_watchlist` | INTEGER | No | NULL | NULL = unlimited |
| `max_friends` | INTEGER | No | NULL | NULL = unlimited |
| `rec_daily_limit` | INTEGER | No | NULL | NULL = unlimited |
| `is_active` | BOOLEAN | Yes | true | Whether plan is purchasable |
| `created_at` | TIMESTAMPTZ | Yes | NOW() | — |

---

#### Table: `subscriptions`

| Column | Type | Required | Default | Description |
|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | Yes | — | FK → users(id), unique |
| `plan_id` | UUID | No | NULL | FK → subscription_plans(id) |
| `status` | ENUM | Yes | 'FREE' | 'FREE', 'TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED', 'EXPIRED' |
| `gateway_subscription_id` | VARCHAR(255) | No | NULL | Stripe/Razorpay subscription ID |
| `gateway_customer_id` | VARCHAR(255) | No | NULL | Stripe/Razorpay customer ID |
| `current_period_start` | TIMESTAMPTZ | No | NULL | — |
| `current_period_end` | TIMESTAMPTZ | No | NULL | — |
| `trial_end` | TIMESTAMPTZ | No | NULL | Trial expiry |
| `canceled_at` | TIMESTAMPTZ | No | NULL | When cancellation was requested |
| `cancel_at_period_end` | BOOLEAN | Yes | false | — |
| `created_at` | TIMESTAMPTZ | Yes | NOW() | — |
| `updated_at` | TIMESTAMPTZ | Yes | NOW() | — |

**Indexes**: `subscriptions(user_id)`, `subscriptions(status)`
**Constraints**: `UNIQUE(user_id)` — one subscription record per user

---

#### Table: `payment_transactions`

| Column | Type | Required | Default | Description |
|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | Yes | — | FK → users(id) |
| `subscription_id` | UUID | No | NULL | FK → subscriptions(id) |
| `gateway_payment_id` | VARCHAR(255) | Yes | — | Gateway transaction ID |
| `gateway_order_id` | VARCHAR(255) | No | NULL | Gateway order ID |
| `amount` | DECIMAL(10,2) | Yes | — | Charged amount |
| `currency` | VARCHAR(3) | Yes | 'INR' | ISO 4217 code |
| `status` | ENUM | Yes | 'PENDING' | 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED' |
| `description` | TEXT | No | NULL | Plan name + billing period |
| `invoice_url` | TEXT | No | NULL | Gateway-provided invoice link |
| `card_last4` | VARCHAR(4) | No | NULL | Last 4 digits (gateway-provided only) |
| `created_at` | TIMESTAMPTZ | Yes | NOW() | — |

**CRITICAL**: No card number, CVV, or raw payment data is ever stored.
**Indexes**: `payment_transactions(user_id)`, `payment_transactions(gateway_payment_id)`

---

#### Table: `movies` (Local cache of TMDB data)

| Column | Type | Required | Default | Description |
|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | Internal primary key |
| `tmdb_id` | INTEGER | Yes | — | TMDB movie ID (unique) |
| `title` | VARCHAR(500) | Yes | — | Movie title |
| `original_title` | VARCHAR(500) | No | NULL | Original language title |
| `overview` | TEXT | No | NULL | Synopsis |
| `poster_path` | TEXT | No | NULL | TMDB poster path |
| `backdrop_path` | TEXT | No | NULL | TMDB backdrop path |
| `release_date` | DATE | No | NULL | — |
| `runtime` | INTEGER | No | NULL | Minutes |
| `original_language` | VARCHAR(10) | No | NULL | ISO language code |
| `tmdb_rating` | DECIMAL(3,1) | No | NULL | TMDB vote average |
| `tmdb_vote_count` | INTEGER | No | NULL | — |
| `platform_rating` | DECIMAL(3,2) | No | NULL | CineMatch aggregate |
| `has_trailer` | BOOLEAN | Yes | false | — |
| `trailer_key` | VARCHAR(255) | No | NULL | YouTube video key |
| `popularity` | DECIMAL(10,3) | No | NULL | TMDB popularity score |
| `is_adult` | BOOLEAN | Yes | false | Content flag |
| `cached_at` | TIMESTAMPTZ | Yes | NOW() | Last TMDB sync time |
| `created_at` | TIMESTAMPTZ | Yes | NOW() | — |

**Indexes**: `movies(tmdb_id)`, `movies(title)`, `movies(release_date)`, `movies(popularity)`
**Constraints**: `UNIQUE(tmdb_id)`

---

#### Table: `genres`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | INTEGER | Yes | TMDB genre ID (Primary Key) |
| `name` | VARCHAR(100) | Yes | Genre name (e.g., "Action") |

---

#### Table: `movie_genres`

| Column | Type | Required | Description |
|---|---|---|---|
| `movie_id` | UUID | Yes | FK → movies(id) |
| `genre_id` | INTEGER | Yes | FK → genres(id) |

**Primary Key**: `(movie_id, genre_id)`

---

#### Table: `ratings`

| Column | Type | Required | Default | Description |
|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | Yes | — | FK → users(id) |
| `movie_id` | UUID | Yes | — | FK → movies(id) |
| `rating` | DECIMAL(2,1) | Yes | — | 1.0–5.0 [DECISION REQUIRED] |
| `created_at` | TIMESTAMPTZ | Yes | NOW() | — |
| `updated_at` | TIMESTAMPTZ | Yes | NOW() | — |

**Constraints**: `UNIQUE(user_id, movie_id)`
**Indexes**: `ratings(user_id)`, `ratings(movie_id)`

---

#### Table: `favorites`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | Yes | FK → users(id) |
| `movie_id` | UUID | Yes | FK → movies(id) |
| `created_at` | TIMESTAMPTZ | Yes | — |

**Constraints**: `UNIQUE(user_id, movie_id)`

---

#### Table: `watchlist`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | Yes | FK → users(id) |
| `movie_id` | UUID | Yes | FK → movies(id) |
| `created_at` | TIMESTAMPTZ | Yes | — |

**Constraints**: `UNIQUE(user_id, movie_id)`

---

#### Table: `watch_history`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | Yes | FK → users(id) |
| `movie_id` | UUID | Yes | FK → movies(id) |
| `viewed_at` | TIMESTAMPTZ | Yes | When the detail page was visited |

**Indexes**: `watch_history(user_id)`, `watch_history(viewed_at)`

---

#### Table: `friendships`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `user_id_1` | UUID | Yes | FK → users(id); alphabetically smaller UUID |
| `user_id_2` | UUID | Yes | FK → users(id); alphabetically larger UUID |
| `created_at` | TIMESTAMPTZ | Yes | — |

**Constraints**: `UNIQUE(user_id_1, user_id_2)`
**Note**: Canonical ordering ensures a bidirectional friendship is stored as a single row.

---

#### Table: `friend_requests`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `requester_id` | UUID | Yes | FK → users(id); sender |
| `recipient_id` | UUID | Yes | FK → users(id); receiver |
| `status` | ENUM | Yes | 'PENDING', 'ACCEPTED', 'REJECTED', 'CANCELED' |
| `created_at` | TIMESTAMPTZ | Yes | — |
| `updated_at` | TIMESTAMPTZ | Yes | — |

**Constraints**: `UNIQUE(requester_id, recipient_id)`

---

#### Table: `blocks`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `blocker_id` | UUID | Yes | FK → users(id) |
| `blocked_id` | UUID | Yes | FK → users(id) |
| `created_at` | TIMESTAMPTZ | Yes | — |

**Constraints**: `UNIQUE(blocker_id, blocked_id)`

---

#### Table: `notifications`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | Yes | FK → users(id); recipient |
| `type` | VARCHAR(100) | Yes | Notification type constant |
| `title` | VARCHAR(255) | Yes | Short title |
| `body` | TEXT | Yes | Full notification body |
| `action_url` | TEXT | No | Deep link path |
| `is_read` | BOOLEAN | Yes | Default false |
| `read_at` | TIMESTAMPTZ | No | — |
| `created_at` | TIMESTAMPTZ | Yes | — |

**Indexes**: `notifications(user_id, is_read)`, `notifications(created_at)`

---

#### Table: `user_preferences`

| Column | Type | Required | Default | Description |
|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | Yes | — | FK → users(id); unique |
| `preferred_genres` | INTEGER[] | No | NULL | Array of genre IDs |
| `preferred_languages` | TEXT[] | No | NULL | Array of language codes |
| `ratings_visibility` | ENUM | Yes | 'FRIENDS' | 'PRIVATE', 'FRIENDS', 'PUBLIC' |
| `favorites_visibility` | ENUM | Yes | 'FRIENDS' | — |
| `watchlist_visibility` | ENUM | Yes | 'PRIVATE' | — |
| `history_visibility` | ENUM | Yes | 'PRIVATE' | — |
| `allow_friend_requests` | BOOLEAN | Yes | true | — |
| `show_in_search` | BOOLEAN | Yes | true | — |
| `email_friend_requests` | BOOLEAN | Yes | true | — |
| `email_payment_events` | BOOLEAN | Yes | true | Non-disableable for critical events |
| `email_recommendations` | BOOLEAN | Yes | true | — |
| `updated_at` | TIMESTAMPTZ | Yes | NOW() | — |

**Constraints**: `UNIQUE(user_id)`

---

#### Table: `recommendations`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | Yes | FK → users(id) |
| `movie_id` | UUID | Yes | FK → movies(id) |
| `category` | VARCHAR(100) | Yes | 'FOR_YOU', 'BECAUSE_YOU_LIKED', 'HIDDEN_GEMS', etc. |
| `score` | DECIMAL(5,4) | Yes | Confidence score 0.0000–1.0000 |
| `reason_movie_id` | UUID | No | FK → movies(id); for explainability |
| `reason_text` | TEXT | No | Human-readable explanation |
| `computed_at` | TIMESTAMPTZ | Yes | When this batch was computed |

**Indexes**: `recommendations(user_id, category)`, `recommendations(computed_at)`

---

#### Table: `audit_logs`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `admin_id` | UUID | Yes | FK → users(id); admin who performed action |
| `action_type` | VARCHAR(100) | Yes | e.g., 'USER_SUSPENDED' |
| `target_entity` | VARCHAR(100) | Yes | Table name, e.g., 'users' |
| `target_id` | UUID | Yes | ID of affected record |
| `metadata` | JSONB | No | Additional context (reason, old/new values) |
| `ip_address` | INET | No | Admin's IP address |
| `created_at` | TIMESTAMPTZ | Yes | Immutable — never updated |

---

#### Table: `refresh_tokens`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | Yes | FK → users(id) |
| `token_hash` | VARCHAR(255) | Yes | bcrypt/SHA-256 hash of the refresh token |
| `expires_at` | TIMESTAMPTZ | Yes | Expiry timestamp |
| `revoked_at` | TIMESTAMPTZ | No | When the token was revoked |
| `created_at` | TIMESTAMPTZ | Yes | — |

---

#### Table: `payment_webhook_events`

| Column | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `gateway` | VARCHAR(50) | Yes | 'stripe' or 'razorpay' |
| `event_id` | VARCHAR(255) | Yes | Gateway event ID |
| `event_type` | VARCHAR(255) | Yes | e.g., 'payment.captured' |
| `payload` | JSONB | Yes | Full raw webhook payload |
| `processed` | BOOLEAN | Yes | Processing completion flag |
| `processed_at` | TIMESTAMPTZ | No | — |
| `created_at` | TIMESTAMPTZ | Yes | — |

**Constraints**: `UNIQUE(gateway, event_id)` — enforces idempotency at the database level

---

### 8.2 Entity Relationships

```mermaid
erDiagram
    users {
        UUID id PK
        varchar username
        varchar email
        varchar password_hash
        varchar display_name
        text bio
        text avatar_url
        enum role
        enum status
        boolean email_verified
        int failed_login_count
        timestamptz created_at
    }

    subscription_plans {
        UUID id PK
        varchar name
        varchar slug
        decimal price_inr
        decimal price_usd
        jsonb features_json
        boolean is_active
    }

    subscriptions {
        UUID id PK
        UUID user_id FK
        UUID plan_id FK
        enum status
        varchar gateway_subscription_id
        timestamptz current_period_end
        boolean cancel_at_period_end
    }

    payment_transactions {
        UUID id PK
        UUID user_id FK
        UUID subscription_id FK
        varchar gateway_payment_id
        decimal amount
        enum status
        timestamptz created_at
    }

    movies {
        UUID id PK
        int tmdb_id
        varchar title
        text overview
        text poster_path
        date release_date
        int runtime
        decimal platform_rating
        boolean has_trailer
        varchar trailer_key
    }

    genres {
        int id PK
        varchar name
    }

    movie_genres {
        UUID movie_id FK
        int genre_id FK
    }

    ratings {
        UUID id PK
        UUID user_id FK
        UUID movie_id FK
        decimal rating
        timestamptz created_at
    }

    favorites {
        UUID id PK
        UUID user_id FK
        UUID movie_id FK
        timestamptz created_at
    }

    watchlist {
        UUID id PK
        UUID user_id FK
        UUID movie_id FK
        timestamptz created_at
    }

    watch_history {
        UUID id PK
        UUID user_id FK
        UUID movie_id FK
        timestamptz viewed_at
    }

    friendships {
        UUID id PK
        UUID user_id_1 FK
        UUID user_id_2 FK
        timestamptz created_at
    }

    friend_requests {
        UUID id PK
        UUID requester_id FK
        UUID recipient_id FK
        enum status
        timestamptz created_at
    }

    blocks {
        UUID id PK
        UUID blocker_id FK
        UUID blocked_id FK
        timestamptz created_at
    }

    notifications {
        UUID id PK
        UUID user_id FK
        varchar type
        varchar title
        text body
        boolean is_read
        timestamptz created_at
    }

    user_preferences {
        UUID id PK
        UUID user_id FK
        integer_array preferred_genres
        enum ratings_visibility
        enum favorites_visibility
        boolean allow_friend_requests
    }

    recommendations {
        UUID id PK
        UUID user_id FK
        UUID movie_id FK
        varchar category
        decimal score
        UUID reason_movie_id FK
        text reason_text
        timestamptz computed_at
    }

    audit_logs {
        UUID id PK
        UUID admin_id FK
        varchar action_type
        varchar target_entity
        UUID target_id
        jsonb metadata
        timestamptz created_at
    }

    refresh_tokens {
        UUID id PK
        UUID user_id FK
        varchar token_hash
        timestamptz expires_at
        timestamptz revoked_at
    }

    users ||--|| subscriptions : "has one"
    subscriptions }o--|| subscription_plans : "uses"
    users ||--o{ payment_transactions : "makes"
    users ||--o{ ratings : "gives"
    users ||--o{ favorites : "marks"
    users ||--o{ watchlist : "adds to"
    users ||--o{ watch_history : "has"
    users ||--o{ friend_requests : "sends/receives"
    users ||--o{ friendships : "participates in"
    users ||--o{ blocks : "performs/receives"
    users ||--o{ notifications : "receives"
    users ||--|| user_preferences : "has one"
    users ||--o{ recommendations : "gets"
    users ||--o{ refresh_tokens : "has"
    users ||--o{ audit_logs : "subject of"
    movies ||--o{ movie_genres : "has"
    genres ||--o{ movie_genres : "applied to"
    movies ||--o{ ratings : "receives"
    movies ||--o{ favorites : "saved as"
    movies ||--o{ watchlist : "added to"
    movies ||--o{ watch_history : "viewed in"
    movies ||--o{ recommendations : "recommended as"
```

---

### 8.3 Indexing Strategy

| Table | Indexed Columns | Reason |
|---|---|---|
| `users` | `email`, `username`, `status` | Login lookup, username search, status filter |
| `subscriptions` | `user_id`, `status` | Per-user subscription fetch, renewal job queries |
| `movies` | `tmdb_id`, `popularity`, `release_date` | TMDB sync dedup, sorting |
| `ratings` | `user_id`, `movie_id` | Recommendation engine, deduplication check |
| `favorites` | `user_id` | Profile page, recommendation signal fetch |
| `watchlist` | `user_id` | Profile page |
| `watch_history` | `user_id`, `viewed_at` | Recent views, recommendation signal fetch |
| `notifications` | `user_id, is_read`, `created_at` | Unread count, feed ordering |
| `recommendations` | `user_id, category` | Category-filtered recommendation fetch |
| `friend_requests` | `requester_id`, `recipient_id` | Lookup by either party |
| `audit_logs` | `admin_id`, `created_at` | Admin activity queries |
| `payment_webhook_events` | `(gateway, event_id)` UNIQUE | Idempotency check |

---

### 8.4 Data Retention Policy

| Data Type | Retention Rule |
|---|---|
| User PII | Retained while active; anonymized on account deletion |
| Payment transactions | 7 years minimum (financial/legal compliance) [ASSUMPTION] |
| Audit logs | Permanent — never deleted |
| Notifications | 90-day rolling window, then auto-deleted [ASSUMPTION] |
| Watch history | 100 most recent entries per user; older entries purged |
| Refresh tokens | Deleted upon expiry or explicit revocation |
| Webhook events | 90 days [ASSUMPTION] |

---

## 9. API Specification

**Base URL**: `/api/v1`
**Authentication**: `Authorization: Bearer <access_token>` header on all protected routes.
**Content-Type**: `application/json`

---

### 9.1 Authentication Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| POST | `/auth/register` | Register new account | No |
| POST | `/auth/verify-email` | Verify email with token | No |
| POST | `/auth/resend-verification` | Resend verification email | No |
| POST | `/auth/login` | Login | No |
| POST | `/auth/logout` | Logout | Yes |
| POST | `/auth/refresh` | Refresh access token | No (cookie) |
| POST | `/auth/forgot-password` | Initiate password reset | No |
| POST | `/auth/reset-password` | Complete password reset | No |

**POST `/auth/register` — Request**:
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePass1!",
  "confirmPassword": "SecurePass1!"
}
```

**POST `/auth/register` — Response (201)**:
```json
{
  "success": true,
  "message": "Registration successful. Please check your email to verify your account."
}
```

**POST `/auth/login` — Request**:
```json
{
  "emailOrUsername": "john@example.com",
  "password": "SecurePass1!"
}
```

**POST `/auth/login` — Response (200)**:
```json
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "john_doe",
    "email": "john@example.com",
    "displayName": "John Doe",
    "avatarUrl": null,
    "role": "USER",
    "subscription": {
      "status": "FREE",
      "plan": null,
      "currentPeriodEnd": null
    }
  }
}
```

---

### 9.2 User Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/users/me` | Get own profile | Yes |
| PATCH | `/users/me` | Update profile | Yes |
| POST | `/users/me/avatar` | Upload avatar | Yes |
| PATCH | `/users/me/password` | Change password | Yes |
| DELETE | `/users/me` | Delete account | Yes |
| GET | `/users/me/preferences` | Get preferences | Yes |
| PATCH | `/users/me/preferences` | Update preferences | Yes |
| GET | `/users/search` | Search users by username | Yes |
| GET | `/users/:username` | Get public user profile | Yes |

---

### 9.3 Movie Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/movies` | List movies by category | No |
| GET | `/movies/:id` | Movie details | No |
| GET | `/movies/:id/similar` | Similar movies | No |
| GET | `/movies/:id/trailer` | Trailer info | No |
| GET | `/movies/genre/:genreId` | Movies by genre | No |
| GET | `/genres` | All genres list | No |

**GET `/movies` — Query Parameters**:

| Parameter | Type | Values |
|---|---|---|
| `category` | string | `trending`, `popular`, `top_rated`, `upcoming` |
| `genre_id` | integer | TMDB genre ID |
| `year` | integer | Release year |
| `language` | string | ISO language code |
| `sort_by` | string | `popularity`, `rating`, `release_date`, `title` |
| `page` | integer | Default: 1 |
| `limit` | integer | Default: 20, max: 50 |

**GET `/movies` — Response (200)**:
```json
{
  "success": true,
  "data": {
    "movies": [
      {
        "id": "uuid",
        "tmdbId": 27205,
        "title": "Inception",
        "posterPath": "/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
        "backdropPath": "/s3TBrRGB1iav7gFOCNx3H31MoES.jpg",
        "releaseDate": "2010-07-16",
        "genres": [{ "id": 28, "name": "Action" }, { "id": 878, "name": "Science Fiction" }],
        "platformRating": 4.7,
        "tmdbRating": 8.8,
        "hasTrailer": true,
        "trailerKey": "YoHD9XEInc0",
        "runtime": 148
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 850,
      "totalPages": 43
    }
  }
}
```

---

### 9.4 Search Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/search/movies` | Full-text movie search with filters | No |
| GET | `/search/users` | Search users by username | Yes |

**GET `/search/movies` — Query Parameters**: `q` (required), `genre_id`, `year_from`, `year_to`, `rating_min`, `language`, `sort_by`, `page`, `limit`

---

### 9.5 Recommendation Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/recommendations` | Get user's recommendations | Yes |
| POST | `/recommendations/refresh` | Trigger re-computation | Yes |

**GET `/recommendations` — Query Parameters**:

| Parameter | Values |
|---|---|
| `category` | `FOR_YOU`, `BECAUSE_YOU_LIKED`, `TRENDING_FOR_YOU`, `HIDDEN_GEMS`, `CONTINUE_EXPLORING`, `FRIENDS_LOVED` |
| `page` | integer |
| `limit` | integer |

**GET `/recommendations` — Response (200)**:
```json
{
  "success": true,
  "data": {
    "category": "FOR_YOU",
    "computedAt": "2026-08-15T06:00:00Z",
    "recommendations": [
      {
        "movie": { "id": "uuid", "title": "Dune", "posterPath": "..." },
        "score": 0.9231,
        "reasonText": "Because you loved Interstellar — Sci-Fi, Denis Villeneuve"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 45, "totalPages": 5 }
  }
}
```

---

### 9.6 Watchlist Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/watchlist` | Get user's watchlist | Yes |
| POST | `/watchlist` | Add movie to watchlist | Yes |
| DELETE | `/watchlist/:movieId` | Remove from watchlist | Yes |

**POST `/watchlist` — Request**: `{ "movieId": "uuid" }`
**POST `/watchlist` — Response (201)**: `{ "success": true, "message": "Added to watchlist." }`

---

### 9.7 Favorites Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/favorites` | Get user's favorites | Yes |
| POST | `/favorites` | Add to favorites | Yes |
| DELETE | `/favorites/:movieId` | Remove from favorites | Yes |

---

### 9.8 Ratings Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/ratings` | Get all of user's ratings | Yes |
| POST | `/ratings` | Rate a movie | Yes |
| PATCH | `/ratings/:movieId` | Update a rating | Yes |
| DELETE | `/ratings/:movieId` | Delete a rating | Yes |

**POST `/ratings` — Request**: `{ "movieId": "uuid", "rating": 4.5 }`

---

### 9.9 Friends Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/friends` | Get friends list | Yes |
| DELETE | `/friends/:userId` | Remove friend | Yes |
| GET | `/friends/requests` | Get friend requests (sent + received) | Yes |
| POST | `/friends/requests` | Send friend request | Yes |
| PATCH | `/friends/requests/:requestId` | Accept or reject | Yes |
| GET | `/friends/activity` | Friend activity feed | Yes |
| POST | `/friends/block/:userId` | Block a user | Yes |
| DELETE | `/friends/block/:userId` | Unblock a user | Yes |
| GET | `/friends/blocked` | Get blocked users list | Yes |

**PATCH `/friends/requests/:requestId` — Request**: `{ "action": "accept" }` or `{ "action": "reject" }`

---

### 9.10 Notification Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/notifications` | Get notifications | Yes |
| PATCH | `/notifications/:id/read` | Mark one as read | Yes |
| POST | `/notifications/read-all` | Mark all as read | Yes |
| DELETE | `/notifications/:id` | Delete a notification | Yes |

**GET `/notifications` — Query Parameters**: `page`, `limit`, `unread_only=true`

**GET `/notifications` — Response (200)**:
```json
{
  "success": true,
  "data": {
    "unreadCount": 3,
    "notifications": [
      {
        "id": "uuid",
        "type": "FRIEND_REQUEST_RECEIVED",
        "title": "New Friend Request",
        "body": "jane_doe sent you a friend request",
        "actionUrl": "/friends",
        "isRead": false,
        "createdAt": "2026-08-15T09:00:00Z"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 5 }
  }
}
```

---

### 9.11 Subscription Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/subscriptions/plans` | Get all available plans | No |
| GET | `/subscriptions/me` | Get user's current subscription | Yes |
| POST | `/subscriptions/checkout` | Create checkout session | Yes |
| POST | `/subscriptions/cancel` | Cancel subscription | Yes |
| POST | `/subscriptions/upgrade` | Upgrade plan | Yes |
| POST | `/subscriptions/downgrade` | Downgrade plan | Yes |

---

### 9.12 Payment Endpoints

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| GET | `/payments/history` | Get billing history | Yes (Premium) |
| POST | `/payments/webhook` | Receive gateway webhook | No (signature verified) |
| POST | `/payments/verify` | Verify client-side payment | Yes |

---

### 9.13 Admin Endpoints

| Method | Endpoint | Purpose | Auth Required | Role |
|---|---|---|---|---|
| GET | `/admin/dashboard` | Dashboard stats | Yes | ADMIN |
| GET | `/admin/users` | List/search users | Yes | ADMIN |
| GET | `/admin/users/:id` | User detail | Yes | ADMIN |
| PATCH | `/admin/users/:id/suspend` | Suspend user | Yes | ADMIN |
| PATCH | `/admin/users/:id/unsuspend` | Unsuspend user | Yes | ADMIN |
| DELETE | `/admin/users/:id` | Delete user | Yes | ADMIN |
| GET | `/admin/subscriptions` | All subscriptions | Yes | ADMIN |
| GET | `/admin/payments` | All transactions | Yes | ADMIN |
| GET | `/admin/audit-logs` | Audit log entries | Yes | ADMIN |

---

### 9.14 Standard Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description of the error.",
    "details": null
  }
}
```

**Validation Error Response (422)**:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      { "field": "email", "message": "Must be a valid email address." },
      { "field": "password", "message": "Must be at least 8 characters long." }
    ]
  }
}
```

---

## 10. Frontend Requirements

### 10.1 Page Specifications

---

#### Landing Page (Unauthenticated Home)

| Item | Detail |
|---|---|
| Route | `/` |
| Auth Required | No |
| Purpose | Introduce CineMatch and drive user registration |

**Components**: Hero section with tagline and CTA buttons (Sign Up / Sign In), featured movie carousel with hover preview teaser, "Why CineMatch" feature highlights section, pricing tier preview cards.

**API Dependencies**: `GET /movies?category=trending`

**States**: Skeleton loader for movie carousel; static hero renders immediately.

---

#### Registration Page

| Item | Detail |
|---|---|
| Route | `/register` |
| Auth Required | No — redirect to Home if already authenticated |

**Components**: Registration form (username, email, password, confirm password), password strength indicator, submit button with loading spinner, link to Login.

**Error States**: Field-level validation messages, duplicate email/username toast.

**Post-Submit State**: Success → "Check your email" confirmation page.

---

#### Login Page

| Item | Detail |
|---|---|
| Route | `/login` |
| Auth Required | No |

**Components**: Login form (emailOrUsername, password), Forgot Password link, submit button, link to Register.

**Error States**: Invalid credentials toast, account locked message with retry countdown timer.

---

#### Forgot Password Page

| Item | Detail |
|---|---|
| Route | `/forgot-password` |
| Auth Required | No |

**Flow**: Email input → Submit → Generic "If this email is registered, you will receive a reset link" message → User receives email → `/reset-password?token=...` → New password form → Success → Redirect to Login.

---

#### Home Page

| Item | Detail |
|---|---|
| Route | `/home` |
| Auth Required | No (unauthenticated version = Landing Page) |

**Components**:
- Sticky navigation bar with search input, notification bell (badge), avatar dropdown.
- Hero banner: featured movie with backdrop, title, and quick actions.
- Horizontal scrollable movie rows: Trending, Popular, Top Rated.
- Authenticated-only rows: Recommended for You, Continue Exploring, Friends Loved.
- Each row: row title, "See All" link, MovieCard components.

**Loading State**: Skeleton card placeholders per row during API fetch.

**Empty State (Recommendations)**: If user has no recommendation data, show "Explore Popular Movies" row with a "Rate some movies to get personalized recommendations" CTA.

---

#### Movie Details Page

| Item | Detail |
|---|---|
| Route | `/movies/:id` |
| Auth Required | No |

**Components**: Backdrop image header with title overlay, poster + metadata panel (rating, year, runtime, language, genres), full synopsis, director, cast list (scrollable horizontal), trailer embed (YouTube iframe), user rating widget, Watchlist button, Favorites button, Similar Movies row, platform rating display.

**API Dependencies**: `GET /movies/:id`, `GET /movies/:id/similar`, user-specific data for rating/watchlist/favorites state if authenticated.

**Auth-Gated Components**: Rating widget, Watchlist, Favorites — shown as disabled with "Log in to use" tooltip for guests.

---

#### Search Page

| Item | Detail |
|---|---|
| Route | `/search` |
| Auth Required | No |

**Components**: Auto-focused search bar, filter sidebar (genre multi-select, year range slider, rating minimum, language dropdown), sort control, paginated movie grid.

**Empty State**: "No movies found for '[query]'" with "Try different keywords" suggestion.

**Loading State**: Skeleton grid on initial load; inline spinner on filter/sort change.

---

#### Genre Browse Page

| Item | Detail |
|---|---|
| Route | `/genre/:id` |
| Auth Required | No |

**Components**: Genre title banner, movie grid with sort options, pagination.

---

#### Recommendations Page

| Item | Detail |
|---|---|
| Route | `/recommendations` |
| Auth Required | Yes |

**Components**: Category tabs (For You, Because You Liked, Trending for You, Hidden Gems, Continue Exploring, Friends Loved), movie grid per active tab, explainability reason text per card (Premium), "Refresh Recommendations" button.

**Premium Gate**: Hidden Gems and Because You Liked tabs show a lock icon and "Upgrade to Premium" CTA for free users.

---

#### Watchlist Page

| Item | Detail |
|---|---|
| Route | `/watchlist` |
| Auth Required | Yes |

**Components**: Movie grid with Remove button per card, sort options (Date Added, Title, Rating). Free user capacity banner: "X / 50 movies."

**Empty State**: "Your watchlist is empty. Start browsing movies!" with a Browse CTA.

---

#### Favorites Page

| Item | Detail |
|---|---|
| Route | `/favorites` |
| Auth Required | Yes |

Similar structure to Watchlist. No item cap. Used as primary recommendation signal.

---

#### User Profile Page

| Item | Detail |
|---|---|
| Route | `/profile` (own) / `/users/:username` (others) |
| Auth Required | Yes |

**Own Profile**: Avatar, username, display name, bio, stats (ratings, favorites, friends counts), Edit Profile shortcut, Privacy Settings shortcut.

**Other User Profile**: Avatar, username, display name (if public), bio (if public), mutual friends count, Add Friend / Cancel Request / Remove Friend / Block buttons, recent activity (if privacy permits).

---

#### Friends Page

| Item | Detail |
|---|---|
| Route | `/friends` |
| Auth Required | Yes |

**Tabs**: Friends (list with Remove button), Requests (received with Accept/Reject, sent with Cancel), Blocked (with Unblock button).

**Components**: User search bar at the top, friend cards (avatar, username, mutual friends).

---

#### Notifications Page

| Item | Detail |
|---|---|
| Route | `/notifications` |
| Auth Required | Yes |

**Components**: Chronological notification list (icon by type, title, body, relative timestamp), Mark All Read button, individual read-on-click.

**Empty State**: "No notifications yet."

---

#### Pricing / Subscription Page

| Item | Detail |
|---|---|
| Route | `/pricing` |
| Auth Required | No |

**Components**: Plan comparison table (Free vs Basic vs Premium), pricing cards with feature checklists, Subscribe CTA buttons.

**Authenticated State**: Current plan card highlighted with "Your Plan" badge; Subscribe buttons disabled for the current plan.

---

#### Checkout

| Item | Detail |
|---|---|
| Route | Modal or gateway-hosted |
| Auth Required | Yes |

Backend creates a checkout session; frontend opens the payment gateway modal (Razorpay checkout.js). On success → `/subscription/success`. On failure → `/subscription/failure`.

---

#### Billing History Page

| Item | Detail |
|---|---|
| Route | `/billing` |
| Auth Required | Yes (Premium only) |

**Components**: Subscription status banner (plan, renewal date, status), transaction table (date, amount, plan, status, invoice link).

---

#### Settings Page

| Item | Detail |
|---|---|
| Route | `/settings` |
| Auth Required | Yes |

**Sections**: Account (email display, username, change password link), Profile (display name, bio, avatar upload), Privacy Settings, Notification Preferences, Danger Zone (Delete Account).

---

#### Admin Dashboard

| Item | Detail |
|---|---|
| Route | `/admin` |
| Auth Required | Yes (ADMIN role only) |

**Components**: Stats cards (total users, active subscribers, MRR, failed payments), user management table (search + filter + suspend/delete actions), subscription list, payment transaction list, audit log viewer with filters.

---

## 11. UI/UX Requirements

### 11.1 Responsive Breakpoints

| Breakpoint | Range | Layout Changes |
|---|---|---|
| Mobile | < 768px | Hamburger nav; 2-column movie grid; stacked movie detail |
| Tablet | 768px – 1024px | Condensed nav; 3-column grid; side-by-side detail |
| Desktop | > 1024px | Full horizontal nav; 4–5 column grid; full detail layout |

### 11.2 Theme

- **Dark mode** is the default theme (cinematic aesthetic consistent with the domain).
- **Light mode** available as a user-toggleable option stored in `user_preferences` and localStorage.
- Theme toggle accessible from the settings page and from the navigation bar.

### 11.3 Navigation

| Context | Navigation Pattern |
|---|---|
| Guest | Logo, Browse, Login, Sign Up |
| Authenticated | Logo, Search, Recommendations, Watchlist, Notification Bell (badge), Avatar Dropdown |
| Admin | Above + Admin Dashboard link |

### 11.4 Component Standards

| Component | Standard |
|---|---|
| Movie Cards | Poster image, title overlay, rating badge; expand on hover for trailer preview on desktop |
| Skeleton Loaders | Used during all API data fetches; match the shape of the content loading |
| Toast Notifications | Non-blocking; top-right corner; 4-second auto-dismiss; supports dismiss on click |
| Modals | Dimmed backdrop; close on Escape key or click-outside; focus trap inside modal |
| Confirmation Dialogs | Required for all destructive actions (account deletion, remove friend, cancel subscription) |
| Empty States | Illustrated empty state with descriptive message and relevant CTA |
| Loading Buttons | Spinner replaces button text/icon while request is in-flight; button disabled to prevent double-submit |
| Error Banners | Inline error display for form-level errors; do not show raw API error codes to users |

### 11.5 Accessibility (WCAG 2.1 AA)

- All interactive elements have clearly visible focus indicators.
- All images include descriptive `alt` attributes (empty `alt=""` for decorative images).
- Color contrast: minimum 4.5:1 for normal text, 3:1 for large text and UI components.
- Keyboard navigation: logical Tab order throughout; all modals trap focus; Escape closes modals and dropdowns.
- Screen reader support: semantic HTML5 elements; ARIA labels on all icon-only buttons; ARIA live regions for toast notifications and unread badge updates.
- Trailer autoplay is always muted by default; no audio plays without explicit user action (unmute button click).
- Form error messages are programmatically associated with their inputs via `aria-describedby`.
- Skip navigation link provided for keyboard users to jump past the navigation.

---

## 12. External API Integrations

### 12.1 TMDB API

**Authentication**: `Authorization: Bearer <TMDB_API_KEY>` header. Key stored in environment variables only — never exposed to the frontend.

**Required Endpoints**:

| Purpose | TMDB Endpoint |
|---|---|
| Trending movies (weekly) | `GET /trending/movie/week` |
| Popular movies | `GET /movie/popular` |
| Top-rated movies | `GET /movie/top_rated` |
| Upcoming movies | `GET /movie/upcoming` |
| Movie details | `GET /movie/{movie_id}` |
| Cast & crew | `GET /movie/{movie_id}/credits` |
| Trailer videos | `GET /movie/{movie_id}/videos` |
| Similar movies | `GET /movie/{movie_id}/similar` |
| Movie search | `GET /search/movie?query={q}` |
| Genre list | `GET /genre/movie/list` |

**Data Synchronization**:
- On-demand: first request for a movie fetches from TMDB and caches in `movies` table.
- Trending/popular refresh: background job every 6 hours.
- Cache staleness: re-fetch from TMDB if `cached_at` is older than 7 days [ASSUMPTION].
- Trailer detection: filter videos by `type = "Trailer"` and `site = "YouTube"`. Store first result's `key` in `trailer_key`. Set `has_trailer = false` if none found.

**Rate Limits**: TMDB free tier: 40 requests per 10 seconds.
**Mitigation**: All TMDB calls go through a caching layer. Direct TMDB calls are never triggered per individual user request for data that is already cached.

**Failure Handling**:
- TMDB unavailable: serve stale cached data. If no cache: HTTP 503 with `EXTERNAL_API_UNAVAILABLE`.
- Missing poster/backdrop: serve a local placeholder image.
- Missing trailer: `has_trailer = false`; movie detail page shows "Trailer not available."

**Image URL**: `https://image.tmdb.org/t/p/{size}{path}` — `w500` for poster, `w1280` for backdrop.

**API Key Security**: TMDB API key exists ONLY in backend environment variables. Never included in frontend source code, API responses, or logs.

---

### 12.2 Payment Gateway Integration

**[DECISION REQUIRED]**: Razorpay (India-focused, recommended) vs Stripe (global). See Section 27.

**Assuming Razorpay:**

**Integration Points**:

1. **Checkout**: Backend creates a Razorpay Order → Frontend opens Razorpay checkout.js modal → User completes payment → Frontend receives `{razorpay_payment_id, razorpay_order_id, razorpay_signature}` → Frontend calls `POST /payments/verify` → Backend verifies HMAC-SHA256 signature.

2. **Subscriptions**: Razorpay Subscriptions API manages recurring billing. Backend stores `gateway_subscription_id` in the `subscriptions` table.

3. **Webhook Events Handled**:

| Event | Action |
|---|---|
| `payment.captured` | Mark payment SUCCESS, activate subscription |
| `payment.failed` | Mark payment FAILED, set subscription PAST_DUE |
| `subscription.charged` | Renewal SUCCESS, extend period |
| `subscription.halted` | Renewal FAILED, set PAST_DUE |
| `subscription.cancelled` | Set CANCELED |

4. **Signature Verification**: EVERY webhook MUST have its HMAC-SHA256 signature verified using `RAZORPAY_WEBHOOK_SECRET` before any processing. Reject unverified webhooks with HTTP 400.

5. **Idempotency**: Check `payment_webhook_events` by `(gateway, event_id)` before processing. If already processed, return HTTP 200 without re-processing.

6. **Security**:
   - `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` must NEVER leave the backend.
   - `RAZORPAY_KEY_ID` (public identifier) may be exposed to the frontend to initialize the checkout.
   - Raw card data must NEVER be sent to or stored by the CineMatch backend.

---

### 12.3 Email Service

**[DECISION REQUIRED]**: SendGrid (production) vs Resend vs Nodemailer + SMTP.
**Recommendation**: SendGrid for production; Nodemailer + Ethereal for local development.

**Requirements**:
- All emails must render correctly in plain-text as well as HTML.
- HTML emails must use a consistent CineMatch template (logo, brand color, footer).
- Transactional emails (verification, password reset, payment) are not subject to marketing unsubscribes.
- Marketing-adjacent emails (weekly digest) must include an unsubscribe link.
- From address: `noreply@cinematch.app` [DECISION REQUIRED: confirm domain].
- Email delivery failures: logged server-side; do not expose delivery status to the frontend user.

---

## 13. Security Requirements

### 13.1 Password Security

- Passwords hashed with bcrypt, cost factor >= 12 before storage. (Original)
- Passwords MUST NEVER be stored in plaintext, logged, or included in any API response.
- Password complexity enforced on both client (UX) and server (security).

### 13.2 JWT Security

- Access tokens: TTL 15 minutes, signed with HS256 [DECISION REQUIRED: HS256 or RS256].
- Refresh tokens: TTL 7 days, stored as a secure hash in `refresh_tokens`.
- Refresh token rotation: every use of a refresh token issues a new one and revokes the old.
- Token theft detection: if a revoked refresh token is reused, revoke ALL sessions for that user.
- JWT secret keys: environment variables only; never in source code.
- JWT payload: contains only `user_id`, `role`, `iat`, `exp`. No sensitive data.

### 13.3 HTTPS

- All traffic MUST use HTTPS/TLS in production. (Original)
- HTTP requests MUST be redirected to HTTPS.
- HSTS header (`Strict-Transport-Security: max-age=31536000; includeSubDomains`) MUST be set.

### 13.4 CORS

- `Access-Control-Allow-Origin` must be set to the specific frontend origin(s) only — never `*` in production.
- Allowed origins configured via the `FRONTEND_URL` environment variable.

### 13.5 Input Validation & Sanitization

- All input validated on the server side using a schema validation library (Zod recommended).
- All text stored in the database must be sanitized to prevent XSS injection.
- Parameterized queries via ORM (Prisma) for all database operations — no raw string SQL construction.

### 13.6 Rate Limiting

- Auth endpoints: per FR-AUTH-010.
- General API: max 100 requests per IP per minute [ASSUMPTION].
- Recommendation refresh: max 5 manual refreshes per user per hour [ASSUMPTION].
- Rate limit state stored in Redis; `Retry-After` header included on 429 responses.

### 13.7 RBAC

- All protected routes verify: (1) valid non-expired JWT, (2) required role.
- Admin-only routes verify `role === 'ADMIN'` after JWT validation.
- Role is read from the database on each request, NOT from the JWT alone — prevents stale role bypass.

### 13.8 Payment Security

- Raw card data MUST NEVER be sent to or stored by the CineMatch backend. PCI-DSS compliance delegated entirely to the payment gateway. (Original)
- Webhook signature verification is MANDATORY before processing any payment event.
- Payment gateway secrets (`KEY_SECRET`, `WEBHOOK_SECRET`) exist ONLY in backend environment variables.

### 13.9 Secrets Management

- All secrets (DB credentials, JWT secrets, API keys, payment credentials, email credentials) MUST be in environment variables.
- `.env` files MUST be in `.gitignore`.
- Production must use a managed secrets store or platform-level secret injection.
- No secrets may appear in source code, logs, or error responses.

### 13.10 Security Headers

All API and frontend responses must include:

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000; includeSubDomains
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: default-src 'self'; frame-src https://www.youtube.com
```

### 13.11 Logging Security

The following must NEVER appear in logs:
- Passwords (plaintext or hashed)
- JWT access tokens
- Refresh tokens
- TMDB API key
- Payment gateway secrets
- Card numbers or CVV
- Full webhook payloads (log event_type + event_id only)
- Full email addresses in high-volume debug logs

### 13.12 Email Enumeration Prevention

- Registration: duplicate email returns HTTP 409 (some enumeration is acceptable at registration).
- Forgot-password: ALWAYS returns HTTP 200 regardless of whether the email exists.

---

## 14. Non-Functional Requirements

> [ASSUMPTION]: All performance and scalability targets below are proposed for a portfolio-scale SaaS deployment. They should be validated against the chosen hosting infrastructure.

### 14.1 Performance

| Metric | Target | Notes |
|---|---|---|
| Home page LCP | <= 2.5 seconds | Broadband, desktop |
| Movie grid render | <= 2 seconds | From Redis cache |
| Trailer hover start | <= 1 second | After 800ms trigger delay |
| API response time (p50) | <= 200ms | Cache-hit paths |
| API response time (p95) | <= 500ms | All paths |
| Recommendation (cached) | <= 300ms | Pre-computed, Redis hit |
| Recommendation (cold) | <= 2 seconds | First compute for new user |
| Search results | <= 500ms | TMDB or local cache |

### 14.2 Scalability

- Backend: stateless design (no server-side session state) — horizontally scalable.
- Database: connection pooling required.
- Redis: caching layer for movie data, recommendations, and rate limit counters.
- MVP target: 100 concurrent users [ASSUMPTION]. Phase 2 target: 1,000 concurrent users [ASSUMPTION].

### 14.3 Availability

- Target uptime: 99.5% for core browsing and authentication features. (Original)
- TMDB or payment gateway downtime must not cause complete platform outage — serve cached/degraded data.

### 14.4 Reliability

- Zero data loss for payment transactions (PostgreSQL ACID guarantees).
- Webhook events processed idempotently (FR-SUB-006).
- Recommendation failures fall back to trending movies gracefully.

### 14.5 Maintainability

- API documented with OpenAPI/Swagger. (Original)
- TypeScript throughout for type safety [ASSUMPTION].
- ESLint + Prettier for code style enforcement.
- Database migrations versioned and tracked (no ad-hoc SQL scripts).

### 14.6 Usability

- All primary user flows completable in <= 3 clicks from the home page.
- Error messages are user-friendly; no raw stack traces or database error messages exposed.
- Every loading state is shown with appropriate skeleton or spinner.

### 14.7 Accessibility

- WCAG 2.1 AA compliance. (Proposed)
- Keyboard navigable throughout.
- Screen reader compatible.

### 14.8 Compatibility

- Supported browsers: Chrome, Firefox, Edge, Safari — latest 2 major versions. (Original)
- No Internet Explorer support.
- Minimum viewport: 320px wide.

### 14.9 Observability

- Centralized error tracking (Sentry or equivalent).
- Structured logs with levels (DEBUG, INFO, WARN, ERROR).
- Health check: `GET /api/v1/health` returns service status and DB/cache connectivity.
- Uptime monitoring with downtime alerts.

### 14.10 Localization

- Launch language: English only. (Original)
- Architecture must support future i18n: no hardcoded text strings in components; all strings externalized.
- Phase 3: Hindi, Spanish.

### 14.11 Data Backup & Recovery

- PostgreSQL: daily automated backups, 7-day retention [ASSUMPTION].
- Recovery Time Objective (RTO): <= 4 hours [ASSUMPTION].
- Recovery Point Objective (RPO): <= 24 hours [ASSUMPTION].

---

## 15. System Architecture

### 15.1 High-Level Architecture

```mermaid
graph TB
    subgraph ClientLayer["Client Layer"]
        FE["Frontend SPA\nReact + Vite"]
        CDN["CDN\nStatic Assets"]
    end

    subgraph BackendLayer["Backend Layer"]
        API["Backend API\nNode.js + Express"]
        REC["Recommendation Engine\nNode.js (MVP)"]
        QUEUE["Job Queue\nBackground Jobs"]
    end

    subgraph DataLayer["Data Layer"]
        PG[("PostgreSQL\nPrimary DB")]
        REDIS[("Redis\nCache + Rate Limits")]
    end

    subgraph ExternalServices["External Services"]
        TMDB["TMDB API\nMovie Metadata"]
        PAY["Payment Gateway\nRazorpay / Stripe"]
        EMAIL["Email Service\nSendGrid"]
        STORAGE["Object Storage\nCloudinary / S3"]
    end

    FE -->|HTTPS REST| API
    FE -->|Static files| CDN
    API -->|Read/Write| PG
    API -->|Cache| REDIS
    API -->|Movie data| TMDB
    API -->|Orders + Subscriptions| PAY
    API -->|Send emails| EMAIL
    API -->|Avatar upload| STORAGE
    API -->|Dispatch jobs| QUEUE
    PAY -->|Webhooks| API
    QUEUE -->|Compute recs| REC
    REC -->|Read signals| PG
    REC -->|Write recs| PG
    REC -->|Cache recs| REDIS
```

### 15.2 Component Responsibilities

| Component | Responsibility |
|---|---|
| Frontend SPA | UI rendering, state management, API communication |
| Backend API | Routing, business logic, auth, RBAC, data access |
| PostgreSQL | Persistent ACID-compliant data storage |
| Redis | Movie data cache, recommendation cache, rate limit counters |
| Recommendation Engine | Computing personalized recommendations from user signals |
| Job Queue | Async tasks: recommendation refresh, email dispatch |
| TMDB API | Source of truth for movie metadata, trailers, genres |
| Payment Gateway | Checkout, recurring billing, subscription lifecycle |
| Email Service | Transactional and notification emails |
| Object Storage | User avatar images |

### 15.3 Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Backend API
    participant DB as PostgreSQL

    C->>API: POST /auth/login {email, password}
    API->>DB: SELECT user WHERE email = ?
    API->>API: bcrypt.compare(password, hash)
    API->>API: Generate access token (15min) + refresh token (7d)
    API->>DB: INSERT refresh_tokens (hashed token)
    API-->>C: 200 {accessToken} + Set-Cookie: refreshToken (httpOnly)

    Note over C,API: Access token expires after 15 minutes

    C->>API: POST /auth/refresh (Cookie: refreshToken)
    API->>DB: SELECT refresh_token WHERE hash matches
    API->>API: Validate: not expired, not revoked
    API->>DB: Revoke old token, INSERT new refresh token
    API-->>C: 200 {newAccessToken} + Set-Cookie: newRefreshToken
```

### 15.4 Payment & Webhook Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Backend API
    participant GW as Payment Gateway
    participant DB as PostgreSQL

    C->>API: POST /subscriptions/checkout {planId}
    API->>GW: Create order
    GW-->>API: {orderId, amount}
    API-->>C: {orderId, gatewayKeyId}

    C->>GW: Open checkout modal, user pays
    GW-->>C: {paymentId, orderId, signature}

    C->>API: POST /payments/verify {paymentId, orderId, signature}
    API->>API: Verify HMAC-SHA256 signature
    API->>DB: Create payment_transaction {status: PENDING}
    API-->>C: 200 {message: "Payment received, activating..."}

    Note over GW,API: Webhook arrives asynchronously

    GW->>API: POST /payments/webhook {event: payment.captured}
    API->>API: Verify webhook signature
    API->>DB: Check payment_webhook_events (idempotency)
    API->>DB: Update payment_transaction {status: SUCCESS}
    API->>DB: Update subscription {status: ACTIVE}
    API->>API: Dispatch activation email job
```

### 15.5 Recommendation Flow

```mermaid
sequenceDiagram
    participant U as User Action
    participant API as Backend API
    participant Queue as Job Queue
    participant REC as Rec Engine
    participant Redis as Redis
    participant DB as PostgreSQL

    U->>API: POST /ratings {movieId, rating}
    API->>DB: INSERT rating
    API->>Queue: Dispatch refresh_recommendations(userId)

    Queue->>REC: Execute for userId
    REC->>DB: Fetch user signals (ratings, favorites, history)
    REC->>DB: Fetch movie catalogue with features
    REC->>REC: Run CBF algorithm, compute scores
    REC->>DB: Upsert recommendations
    REC->>Redis: Cache recommendations (TTL 6h)

    Note over U,API: User requests recommendations later

    U->>API: GET /recommendations?category=FOR_YOU
    API->>Redis: Cache hit?
    Redis-->>API: Return cached recommendations
    API-->>U: 200 {recommendations}
```

---

## 16. Detailed User Workflows

### 16.1 Registration Flow

```mermaid
flowchart TD
    A([Guest visits /register]) --> B[Fill registration form]
    B --> C{Client validation passes?}
    C -- No --> B
    C -- Yes --> D[POST /auth/register]
    D --> E{Email + username unique?}
    E -- No --> F[Show duplicate error]
    F --> B
    E -- Yes --> G[Hash password\nCreate user PENDING_VERIFICATION\nGenerate verification token\nSend verification email]
    G --> H[Show: Check your email]
    H --> I[User clicks link in email]
    I --> J[POST /auth/verify-email]
    J --> K{Token valid and not expired?}
    K -- No --> L[Show: Token expired + Resend option]
    K -- Yes --> M[Set user ACTIVE\nRedirect to /login with success message]
    M --> N([Login Page])
```

### 16.2 Login Flow

```mermaid
flowchart TD
    A([User on /login]) --> B[Submit email/username + password]
    B --> C[POST /auth/login]
    C --> D{User found in DB?}
    D -- No --> E[401: INVALID_CREDENTIALS]
    E --> F{5 failures in 15 min?}
    F -- Yes --> G[Lock account 15 min, return 429]
    F -- No --> B
    D -- Yes --> H{Password correct?}
    H -- No --> E
    H -- Yes --> I{Account ACTIVE?}
    I -- SUSPENDED --> J[403: ACCOUNT_SUSPENDED]
    I -- PENDING_VERIFICATION --> K[403: Verify email + resend option]
    I -- ACTIVE --> L[Issue access token + refresh token\nSet httpOnly cookie]
    L --> M{Quiz completed?}
    M -- No --> N([Onboarding Quiz])
    N --> O([Home Page])
    M -- Yes --> O
```

### 16.3 Password Reset Flow

```mermaid
flowchart TD
    A([/forgot-password]) --> B[Enter email address]
    B --> C[POST /auth/forgot-password]
    C --> D[Return HTTP 200 regardless]
    D --> E{Email exists in DB?}
    E -- Yes --> F[Generate reset token TTL 1h\nSend reset email]
    E -- No --> G[No action taken]
    F --> H[User clicks link in email]
    H --> I{Token valid and unexpired?}
    I -- No --> J[Show: Link expired\nOffer new reset link]
    I -- Yes --> K[Show password reset form]
    K --> L[Submit new password]
    L --> M{Password meets complexity?}
    M -- No --> K
    M -- Yes --> N[Hash and save new password\nRevoke all refresh tokens\nMark token used]
    N --> O([/login with success toast])
```

### 16.4 Movie Discovery & Trailer Hover Flow

```mermaid
flowchart TD
    A([User on Home Page]) --> B{Authenticated?}
    B -- No --> C[See Trending, Popular, Top Rated]
    B -- Yes --> D[See Trending + Recommended + Friends Loved + Continue Exploring]
    C --> E[Hover over a movie card]
    D --> E
    E --> F{Touch device?}
    F -- Yes --> G[Tap opens Movie Detail page directly]
    F -- No --> H{800ms hover still active?}
    H -- Cursor left before 800ms --> I[No preview - card stays static]
    H -- Yes --> J{has_trailer = true?}
    J -- No --> I
    J -- Yes --> K[Load YouTube iframe\nmuted autoplay]
    K --> L{Cursor leaves card?}
    L -- Yes --> M[Stop video, destroy player\nRevert to static poster]
    L -- No --> N{User clicks unmute?}
    N -- Yes --> O[Enable audio]
    N -- No --> L
    K --> P{User clicks card?}
    P -- Yes --> Q([Movie Details Page])
```

### 16.5 Subscription Purchase Flow

```mermaid
flowchart TD
    A([User on /pricing]) --> B[Click Subscribe on a plan]
    B --> C{Authenticated?}
    C -- No --> D([Redirect to /login, return to /pricing])
    C -- Yes --> E[POST /subscriptions/checkout]
    E --> F[Backend creates gateway order]
    F --> G[Frontend opens payment gateway modal]
    G --> H{User completes payment?}
    H -- Abandoned --> I[No record created, user remains on pricing page]
    H -- Failed --> J[Show payment error, offer retry]
    J --> G
    H -- Success --> K[POST /payments/verify with signature]
    K --> L{Signature valid?}
    L -- No --> M[Show: Payment verification failed]
    L -- Yes --> N[Create PENDING transaction\nAwaiting webhook confirmation]
    N --> O[Webhook: payment.captured received]
    O --> P[Verify webhook signature]
    P --> Q[Check idempotency]
    Q --> R[Update transaction to SUCCESS\nSet subscription ACTIVE\nSend activation email]
    R --> S([Home page with Premium badge visible])
```

### 16.6 Friend Request Flow

```mermaid
flowchart TD
    A([User views another user profile]) --> B{Relationship status?}
    B -- Already friends --> C[Show Remove Friend option]
    B -- Request pending --> D[Show Pending / Cancel option]
    B -- No relationship --> E[Show Add Friend button]
    E --> F[POST /friends/requests]
    F --> G{Either user blocked the other?}
    G -- Yes --> H[403: BLOCKED_USER]
    G -- No --> I{Recipient allows friend requests?}
    I -- No --> J[403: FRIEND_REQUESTS_DISABLED]
    I -- Yes --> K{Free user at friend limit?}
    K -- Yes --> L[403: FRIENDS_LIMIT_EXCEEDED - prompt upgrade]
    K -- No --> M[Create FriendRequest PENDING\nSend in-app notification to recipient]
    M --> N[Recipient receives notification]
    N --> O{Recipient action?}
    O -- Accept --> P[Create Friendship record\nNotify requester of acceptance]
    O -- Reject --> Q[Mark REJECTED, no notification to requester]
```

### 16.7 Subscription Renewal & Failure Flow

```mermaid
flowchart TD
    A([Billing period end approaches]) --> B[Gateway auto-charges on renewal date]
    B --> C{Payment result?}
    C -- Success --> D[Webhook: subscription.charged]
    D --> E[Extend period by 30 days\nStatus stays ACTIVE\nSend renewal confirmation email]
    C -- Failed --> F[Webhook: subscription.halted]
    F --> G[Set status PAST_DUE\nBegin 3-day grace period\nSend payment failure email + in-app notification]
    G --> H{Payment retried within grace period?}
    H -- Success --> I[Set ACTIVE\nSend recovery email]
    H -- Grace period expires --> J[Set CANCELED\nAt period end: EXPIRED\nRevoke premium access\nSend expiry email]
    J --> K([User on FREE plan])
```

### 16.8 Admin User Suspension Flow

```mermaid
flowchart TD
    A([Admin on /admin/users]) --> B[Search for target user]
    B --> C[Click Suspend button]
    C --> D{Confirmation modal with reason field}
    D -- Cancel --> B
    D -- Confirm --> E[PATCH /admin/users/:id/suspend]
    E --> F{Target is an admin?}
    F -- Yes --> G[403: Cannot suspend admin accounts]
    F -- No --> H[Set user status = SUSPENDED\nRevoke all active refresh tokens\nWrite AuditLog entry with admin ID + reason + timestamp]
    H --> I[Return 200, show success toast]
    I --> B
```

---

## 17. State Machines

### 17.1 User Account State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING_VERIFICATION : User registers
    PENDING_VERIFICATION --> ACTIVE : Email verified
    PENDING_VERIFICATION --> PENDING_VERIFICATION : Resend verification email
    ACTIVE --> SUSPENDED : Admin suspends
    ACTIVE --> DELETED : User or admin deletes
    SUSPENDED --> ACTIVE : Admin unsuspends
    SUSPENDED --> DELETED : Admin deletes
    DELETED --> [*]
```

### 17.2 Friend Request State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING : User sends friend request
    PENDING --> ACCEPTED : Recipient accepts
    PENDING --> REJECTED : Recipient rejects
    PENDING --> CANCELED : Requester cancels
    ACCEPTED --> [*] : Friendship record created
    REJECTED --> [*]
    CANCELED --> [*]
    REJECTED --> PENDING : New request sent after rejection
```

### 17.3 Subscription State Machine

```mermaid
stateDiagram-v2
    [*] --> FREE : User registers
    FREE --> TRIALING : Subscribes with trial
    FREE --> ACTIVE : Subscribes without trial
    TRIALING --> ACTIVE : Trial ends, payment success
    TRIALING --> PAST_DUE : Trial ends, payment fails
    ACTIVE --> PAST_DUE : Renewal payment fails
    ACTIVE --> CANCELED : User cancels
    PAST_DUE --> ACTIVE : Payment retried and succeeds
    PAST_DUE --> CANCELED : Grace period expires
    CANCELED --> EXPIRED : Billing period ends
    CANCELED --> ACTIVE : User resubscribes during period
    EXPIRED --> FREE : Access reverted
    EXPIRED --> ACTIVE : User resubscribes
```

### 17.4 Payment Transaction State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING : Order created
    PENDING --> SUCCESS : payment.captured webhook
    PENDING --> FAILED : payment.failed webhook
    SUCCESS --> REFUNDED : Refund issued
    FAILED --> [*]
    REFUNDED --> [*]
```

### 17.5 Notification State Machine

```mermaid
stateDiagram-v2
    [*] --> UNREAD : Notification created
    UNREAD --> READ : User reads or marks as read
    READ --> [*] : Auto-deleted after 90 days
    UNREAD --> [*] : Auto-deleted after 90 days
```

---

## 18. Error Handling

### 18.1 Standard Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error description.",
    "details": null
  }
}
```

### 18.2 HTTP Status Code Reference

| Code | Usage |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No Content (DELETE success) |
| 400 | Bad Request — malformed request, invalid token |
| 401 | Unauthorized — missing or invalid authentication |
| 403 | Forbidden — authenticated but not authorized |
| 404 | Not Found |
| 409 | Conflict — duplicate resource |
| 422 | Unprocessable Entity — validation failure |
| 429 | Too Many Requests — rate limit exceeded |
| 500 | Internal Server Error |
| 502 | Bad Gateway — external API error |
| 503 | Service Unavailable |

### 18.3 Error Code Catalogue

| Code | HTTP | Description |
|---|---|---|
| `EMAIL_ALREADY_EXISTS` | 409 | Registration: email already in use |
| `USERNAME_TAKEN` | 409 | Registration: username already taken |
| `INVALID_CREDENTIALS` | 401 | Login: wrong email or password |
| `ACCOUNT_NOT_VERIFIED` | 403 | Login: email not yet verified |
| `ACCOUNT_SUSPENDED` | 403 | Login: account has been suspended |
| `ACCOUNT_LOCKED` | 429 | Login: temporary lock due to failed attempts |
| `TOKEN_EXPIRED` | 400 | Verification or reset token expired |
| `TOKEN_INVALID` | 400 | Token malformed or tampered |
| `TOKEN_USED` | 400 | One-time token already consumed |
| `REFRESH_TOKEN_EXPIRED` | 401 | Refresh token TTL exceeded |
| `REFRESH_TOKEN_REVOKED` | 401 | Refresh token was revoked |
| `VALIDATION_ERROR` | 422 | Input validation failure (details array) |
| `NOT_FOUND` | 404 | Requested resource not found |
| `FORBIDDEN` | 403 | Insufficient permissions for action |
| `DUPLICATE_RATING` | 409 | Movie already rated — use PATCH |
| `DUPLICATE_WATCHLIST` | 409 | Movie already in watchlist |
| `DUPLICATE_FAVORITE` | 409 | Movie already in favorites |
| `WATCHLIST_LIMIT_EXCEEDED` | 403 | Free user watchlist at capacity |
| `FRIENDS_LIMIT_EXCEEDED` | 403 | Free user friend limit reached |
| `ALREADY_FRIENDS` | 409 | Already friends with this user |
| `REQUEST_ALREADY_PENDING` | 409 | Friend request already pending |
| `BLOCKED_USER` | 403 | Action blocked due to a user block |
| `FRIEND_REQUESTS_DISABLED` | 403 | Recipient has disabled friend requests |
| `SUBSCRIPTION_REQUIRED` | 403 | Feature requires active paid subscription |
| `PAYMENT_VERIFICATION_FAILED` | 400 | Invalid HMAC payment signature |
| `EXTERNAL_API_UNAVAILABLE` | 503 | TMDB or payment gateway unreachable |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

### 18.4 External API Error Handling

- **TMDB down**: Serve stale cached data. If no cache exists: return `EXTERNAL_API_UNAVAILABLE`.
- **Payment gateway down during checkout**: Return `EXTERNAL_API_UNAVAILABLE`. Do NOT create any partial records.
- **Email service down**: Log the failure. Do NOT block the primary action — email is dispatched asynchronously with retry.

---

## 19. Logging & Monitoring

### 19.1 Log Levels

| Level | Usage |
|---|---|
| ERROR | Unhandled exceptions, payment failures, DB errors |
| WARN | Recoverable errors, rate limit hits, deprecated usage |
| INFO | Auth events, subscription events, webhook processing |
| DEBUG | Request/response details — disabled in production |

### 19.2 Required Log Events

| Event | Level | Fields Logged |
|---|---|---|
| User registered | INFO | user_id, timestamp |
| Login success | INFO | user_id, ip_address, timestamp |
| Login failure | WARN | ip_address, reason (NOT password or email), timestamp |
| Account locked | WARN | ip_address, timestamp |
| Password reset initiated | INFO | user_id (NOT the reset token) |
| Subscription activated | INFO | user_id, plan_id, gateway_subscription_id |
| Payment success | INFO | user_id, payment_id, amount, currency |
| Payment failure | ERROR | user_id, payment_id, failure_reason |
| Webhook received | INFO | gateway, event_id, event_type |
| Webhook signature invalid | ERROR | gateway, ip_address, event_id |
| Admin action | INFO | admin_id, action_type, target_id |
| TMDB API error | ERROR | endpoint, status_code, message |

### 19.3 What MUST NEVER Be Logged

- Passwords (any form)
- JWT access tokens
- Refresh tokens
- TMDB API key
- Payment gateway secrets (`KEY_SECRET`, `WEBHOOK_SECRET`)
- Card numbers or CVV
- Full webhook payloads (log event_type + event_id only)
- Full email addresses in high-volume debug logs

### 19.4 Monitoring & Alerting

- **Error tracking**: Sentry (or equivalent) — captures unhandled exceptions with stack traces.
- **Uptime monitoring**: External ping monitor (UptimeRobot) pinging `GET /api/v1/health`.
- **Health check endpoint** response:
```json
{
  "status": "ok",
  "db": "connected",
  "cache": "connected",
  "uptime": 86400
}
```
- **Alerts**: Notify on: sustained error rate > 5%, payment failure rate > 10%, DB connectivity failure, service downtime.

---

## 20. Testing Requirements

### 20.1 Testing Strategy Overview

| Test Type | Scope | Suggested Tool |
|---|---|---|
| Unit | Service layer, utilities, recommendation algorithm | Jest / Vitest |
| Integration | API endpoints with real test DB | Supertest + Jest |
| Component | React components — rendering and interactions | React Testing Library |
| End-to-End | Complete user flows | Playwright |
| Security | Auth, RBAC, injection, rate limiting | OWASP ZAP + manual |
| Performance | API under concurrent load | k6 or Artillery |
| Accessibility | WCAG 2.1 AA | axe-core + manual |

### 20.2 Coverage Targets

- Service layer overall: minimum 70% code coverage [ASSUMPTION].
- Critical paths (auth, payment verification, recommendation scoring): minimum 90% coverage.

### 20.3 Key Unit Tests

- Password hashing and bcrypt.compare() verification
- JWT generation, validation, and expiry detection
- Refresh token rotation logic
- Recommendation CBF score calculation
- Webhook HMAC signature verification
- Input validation schema rejection and acceptance

### 20.4 Key Integration Tests

**Auth Module**:
- Full registration → verification → login → refresh → logout flow
- Duplicate email/username rejection
- Brute-force lockout after 5 failures

**Payment Module**:
- Subscription checkout session creation
- Webhook processing: captured, failed, duplicate (idempotency)

**Recommendation Module**:
- Cold-start (0 ratings): returns trending fallback
- 5+ ratings: returns personalized CBF results
- Premium-gated categories rejected for free users

### 20.5 End-to-End Test Scenarios

| Scenario | Priority |
|---|---|
| Registration → verify → login → browse movies | Must Have |
| Rate movies → recommendations refresh | Must Have |
| Subscribe to plan → webhook → premium feature access | Must Have |
| Send friend request → accept → view activity feed | Should Have |
| Admin suspend user → user cannot login | Should Have |
| Cancel subscription → premium access at period end, then FREE | Should Have |

### 20.6 Security Test Checklist

- SQL/NoSQL injection: all input fields with malicious payloads
- JWT: expired, tampered, wrong algorithm, missing
- RBAC: all admin endpoints with USER-role JWT — must return 403
- Rate limiting: trigger 429 after threshold
- CORS: non-allowed origin rejected
- Payment webhook: missing signature, invalid signature — both must return 400
- Password reset token reuse — must return TOKEN_USED

---

## 21. Acceptance Criteria

### 21.1 Authentication

```gherkin
Scenario: Successful Registration
  Given a guest provides a unique email, unique username, and valid password
  When the registration form is submitted
  Then a PENDING_VERIFICATION account is created
    And a verification email is sent
    And HTTP 201 is returned

Scenario: Email Verification
  Given a user has a valid, unexpired verification link
  When the user clicks the link
  Then the account status changes to ACTIVE
    And the user is redirected to the login page

Scenario: Successful Login
  Given a registered and verified user submits correct credentials
  When the login form is submitted
  Then HTTP 200 is returned with a valid access token
    And an httpOnly refresh token cookie is set
    And the user object includes role and subscription status

Scenario: Brute-Force Protection
  Given an attacker submits 5 incorrect passwords for the same account within 15 minutes
  When the 5th attempt is submitted
  Then subsequent attempts return HTTP 429 with a retryAfter timestamp
    And the account is locked for 15 minutes

Scenario: Password Reset Enumeration Prevention
  Given a guest submits an email address that is NOT registered
  When the forgot-password form is submitted
  Then HTTP 200 is returned with the same generic message as for a registered email
    And no email is sent
```

### 21.2 Movie Discovery

```gherkin
Scenario: Trailer Hover Preview Starts
  Given a user on desktop hovers over a movie card with a trailer
  When the cursor remains on the card for 800ms
  Then the trailer begins playing muted within the card
    And an unmute button is visible

Scenario: Trailer Hover Preview Stops
  Given a trailer is playing in a movie card
  When the cursor leaves the card
  Then the trailer stops immediately
    And the static poster image is restored

Scenario: Movie Without Trailer
  Given a movie has has_trailer = false
  When a user hovers over the card for 800ms
  Then no video loads
    And no error or spinner is displayed
    And the card functions as a normal static clickable card
```

### 21.3 Recommendations

```gherkin
Scenario: Cold-Start Fallback
  Given a new user has 0 ratings and skipped the onboarding quiz
  When the home page loads
  Then the recommendations section is labeled "Explore Popular Movies"
    And globally trending movies are displayed

Scenario: Personalized Recommendations
  Given a user has rated 5 or more movies
  When recommendations are requested
  Then the system returns movies scored against the user's preference profile
    And none of the returned movies are already rated by the user

Scenario: Premium Recommendation Gating
  Given a free user requests the HIDDEN_GEMS category
  When GET /recommendations?category=HIDDEN_GEMS is called
  Then HTTP 403 is returned with error code SUBSCRIPTION_REQUIRED
```

### 21.4 Social Features

```gherkin
Scenario: Friend Request Sent
  Given User A sends a friend request to User B
  When the request is submitted
  Then a FriendRequest record with status PENDING is created
    And an in-app notification is sent to User B

Scenario: Block User
  Given User A blocks User B who is currently a friend
  When the block action is performed
  Then the friendship record is deleted
    And a block record is created
    And User B becomes invisible to User A in search results and feeds
```

### 21.5 Subscriptions & Payments

```gherkin
Scenario: Subscription Activation via Webhook
  Given a user completes payment in the gateway checkout
  When the payment.captured webhook is received and the signature is verified
  Then the subscription status is set to ACTIVE
    And the user can access premium features
    And a subscription activation email is sent

Scenario: Webhook Idempotency
  Given a webhook event_id has already been processed
  When the same event_id is received again
  Then HTTP 200 is returned immediately
    And the event is NOT re-processed
    And no duplicate subscription changes occur

Scenario: Failed Renewal Grace Period
  Given an active subscriber's renewal fails
  When the subscription.halted webhook is received
  Then the subscription status is set to PAST_DUE
    And a payment failure notification is sent
    And the user retains premium access for 3 days
```

### 21.6 Admin

```gherkin
Scenario: Admin Suspends User
  Given an admin suspends a regular user account
  When the suspended user attempts to log in
  Then HTTP 403 with ACCOUNT_SUSPENDED is returned
    And the suspension event is recorded in the audit log with admin ID and timestamp

Scenario: Admin Cannot Suspend Admin
  Given an admin attempts to suspend another admin account
  When the suspension request is made
  Then HTTP 403 is returned
    And no audit log entry is created for the failed attempt
```

### 21.7 Security

```gherkin
Scenario: Invalid Webhook Signature
  Given a webhook request arrives without a valid HMAC-SHA256 signature
  When the webhook endpoint receives the request
  Then HTTP 400 is returned
    And the event is NOT processed
    And an error is logged with the event ID and IP address

Scenario: Expired Access Token
  Given a user makes an authenticated request with an expired access token
  When the request reaches the auth middleware
  Then HTTP 401 with error code TOKEN_EXPIRED is returned
    And no resource data is returned

Scenario: Admin Route Access with User JWT
  Given a regular user's valid JWT
  When a request is made to GET /admin/dashboard
  Then HTTP 403 with FORBIDDEN is returned
```

---

## 22. Edge Cases

| # | Edge Case | Expected System Behavior |
|---|---|---|
| EC-001 | Duplicate registration with same email | HTTP 409 `EMAIL_ALREADY_EXISTS`; no new record created; no email sent |
| EC-002 | Registration with invalid email format | HTTP 422 `VALIDATION_ERROR`; no record created |
| EC-003 | Verification link expired (>24h) | HTTP 400 `TOKEN_EXPIRED`; resend verification option offered |
| EC-004 | Verification link used a second time | HTTP 400 `TOKEN_USED` |
| EC-005 | Password reset link expired (>1h) | HTTP 400 `TOKEN_EXPIRED`; new reset initiation offered |
| EC-006 | Expired JWT on authenticated request | HTTP 401; client should attempt refresh before re-requesting |
| EC-007 | Revoked refresh token reused | HTTP 401; ALL sessions for that user revoked (token theft protocol) |
| EC-008 | Movie has no trailer | `has_trailer = false`; hover preview skipped entirely; detail page shows "Trailer not available" |
| EC-009 | TMDB API unavailable | Serve stale Redis cache; if no cache: HTTP 503 `EXTERNAL_API_UNAVAILABLE` |
| EC-010 | TMDB rate limit hit | Serve cached data; log warning; queue retry with exponential backoff |
| EC-011 | User rates a movie they already rated | HTTP 409 `DUPLICATE_RATING`; suggest using PATCH to update |
| EC-012 | User adds movie already in watchlist | HTTP 409 `DUPLICATE_WATCHLIST` |
| EC-013 | Free user at watchlist capacity | HTTP 403 `WATCHLIST_LIMIT_EXCEEDED`; show upgrade prompt |
| EC-014 | New user with 0 ratings requests recommendations | Return trending movies labeled "Explore Popular Movies" — not an empty array |
| EC-015 | User skipped onboarding quiz | `quiz_completed = false`; recommendations fall back to trending until 5 signals accumulate |
| EC-016 | Payment succeeds but webhook is delayed | Transaction stays PENDING; subscription stays FREE; webhook arrives later and activates |
| EC-017 | Duplicate webhook event received | Idempotency check returns HTTP 200; no re-processing; no state changes |
| EC-018 | Subscription expires mid-session | Next authenticated API call returns 403 for premium-gated features; frontend refreshes subscription status |
| EC-019 | Friend request sent to existing friend | HTTP 409 `ALREADY_FRIENDS` |
| EC-020 | Friend request when one already pending | HTTP 409 `REQUEST_ALREADY_PENDING` |
| EC-021 | Friend's account deleted | Friendship removed; activity feed entries display as `[deleted user]` |
| EC-022 | User changes ratings visibility to PRIVATE | Friends' activity feeds stop showing their ratings in real time |
| EC-023 | Network interruption during checkout payment | Incomplete payment remains PENDING; webhook confirms or rejects asynchronously |
| EC-024 | Search returns zero results | HTTP 200 with empty array; UI shows "No movies found for '[query]'" empty state |
| EC-025 | General API rate limit exceeded | HTTP 429 with `Retry-After` header |
| EC-026 | User blocks a current friend | Friendship deleted; block created; activity disappears from both feeds |
| EC-027 | User sends friend request to someone who blocked them | HTTP 403 `BLOCKED_USER` |
| EC-028 | Avatar upload with non-image file type | HTTP 422 — rejected server-side regardless of file extension |
| EC-029 | YouTube embed fails to load in hover preview | Suppress error silently; revert to static poster after 3-second timeout |
| EC-030 | Multiple movie cards hovered rapidly in sequence | Only the most recently triggered card starts the 800ms timer; all others are cancelled |

---

## 23. Deployment & DevOps

### 23.1 Environments

| Environment | Purpose | Infrastructure |
|---|---|---|
| Development | Local developer machine | Docker Compose for PostgreSQL + Redis |
| Staging | Pre-production integration testing | Cloud mirror of production (smaller instance) |
| Production | Live public application | Cloud (Render / Railway / AWS) |

### 23.2 Required Environment Variables

**Backend**:
```
NODE_ENV=production
PORT=4000
FRONTEND_URL=https://cinematch.app

DATABASE_URL=postgresql://user:password@host:5432/cinematch

REDIS_URL=redis://host:6379

JWT_ACCESS_SECRET=<256-bit random secret>
JWT_REFRESH_SECRET=<256-bit random secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

TMDB_API_KEY=<TMDB Bearer token>
TMDB_BASE_URL=https://api.themoviedb.org/3

RAZORPAY_KEY_ID=<public key>
RAZORPAY_KEY_SECRET=<secret key>
RAZORPAY_WEBHOOK_SECRET=<webhook secret>

EMAIL_FROM=noreply@cinematch.app
SENDGRID_API_KEY=<api key>

STORAGE_BUCKET=cinematch-uploads
AWS_ACCESS_KEY_ID=<key>
AWS_SECRET_ACCESS_KEY=<secret>
AWS_REGION=ap-south-1
```

**Frontend**:
```
VITE_API_BASE_URL=https://api.cinematch.app/api/v1
VITE_RAZORPAY_KEY_ID=<public key only — NOT the secret>
```

### 23.3 CI/CD Pipeline (GitHub Actions)

**Pipeline triggered on**:
- Every push to `develop` branch → Deploy to staging.
- Every merge to `main` branch → Deploy to production (manual approval gate).

**Pipeline Stages**:
1. Lint & TypeScript type check
2. Unit tests with coverage report (fail if below threshold)
3. Integration tests (Docker-based test DB + Redis)
4. Build (frontend + backend)
5. Deploy to staging
6. E2E tests against staging (Playwright)
7. Deploy to production (requires manual approval)

### 23.4 Database Migrations

- All schema changes managed via versioned migration files (Prisma Migrate recommended).
- Migrations run automatically as part of the deployment pipeline, before the application starts.
- Every migration must have a corresponding rollback/down script.
- Production migrations require a database snapshot immediately before execution [ASSUMPTION].

### 23.5 Docker for Local Development

```yaml
# docker-compose.yml (local development only)
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: cinematch_dev
      POSTGRES_USER: dev
      POSTGRES_PASSWORD: dev
    ports:
      - "5432:5432"
  
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
```

Backend and frontend run directly on the host (not in Docker) for maximum hot-reload speed.

### 23.6 Backups

- PostgreSQL: daily automated backups via the hosting provider.
- Retention: 7 days.
- Restoration procedure: documented and tested quarterly [ASSUMPTION].

### 23.7 Rollback Strategy

- Backend: hosting provider supports one-click rollback to the previous deployment version.
- Database: down-migration scripts for all schema changes; snapshot restore for major failures.
- Frontend: previous build artifacts retained on CDN for fast rollback.

---

## 24. Project Structure

### 24.1 Backend (Node.js + Express + TypeScript)

```
/backend
├── src/
│   ├── config/
│   │   ├── database.ts          # Prisma client setup
│   │   ├── redis.ts             # Redis client setup
│   │   └── env.ts               # Validated environment variables
│   ├── middleware/
│   │   ├── auth.middleware.ts   # JWT validation
│   │   ├── rbac.middleware.ts   # Role-based access control
│   │   ├── rateLimit.middleware.ts
│   │   └── errorHandler.ts      # Centralized error handler
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.validator.ts
│   │   ├── users/
│   │   ├── movies/              # TMDB integration lives here
│   │   ├── ratings/
│   │   ├── watchlist/
│   │   ├── favorites/
│   │   ├── recommendations/     # CBF algorithm + cache management
│   │   ├── friends/
│   │   ├── notifications/
│   │   ├── subscriptions/       # Gateway integration
│   │   ├── payments/            # Webhook handler
│   │   └── admin/
│   ├── db/
│   │   ├── migrations/          # Prisma migration files
│   │   └── seeds/               # Development seed data
│   ├── jobs/
│   │   ├── refreshRecommendations.job.ts
│   │   └── sendEmail.job.ts
│   ├── services/
│   │   ├── email.service.ts
│   │   ├── storage.service.ts
│   │   └── cache.service.ts
│   ├── utils/
│   │   ├── jwt.util.ts
│   │   ├── hash.util.ts
│   │   └── pagination.util.ts
│   └── app.ts
├── prisma/
│   └── schema.prisma            # Database schema
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── .env.example
├── docker-compose.yml
└── package.json
```

### 24.2 Frontend (React + Vite + TypeScript)

```
/frontend
├── public/
│   └── placeholder-poster.jpg   # Fallback for missing TMDB posters
├── src/
│   ├── assets/                  # Icons, logos, images
│   ├── components/
│   │   ├── common/              # Button, Input, Modal, Toast, Skeleton, Badge, ConfirmDialog
│   │   ├── movies/              # MovieCard, MovieGrid, TrailerPreview, HeroSection, SimilarMovies
│   │   ├── auth/                # LoginForm, RegisterForm, PasswordResetForm
│   │   ├── social/              # FriendCard, ActivityFeed, FriendRequestItem
│   │   ├── subscription/        # PricingCard, FeatureComparison, BillingTable
│   │   ├── admin/               # AdminStatsCard, AdminUserTable, AuditLogTable
│   │   └── notifications/       # NotificationBell, NotificationItem, NotificationList
│   ├── pages/
│   │   ├── LandingPage.tsx
│   │   ├── HomePage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── ForgotPasswordPage.tsx
│   │   ├── MovieDetailPage.tsx
│   │   ├── SearchPage.tsx
│   │   ├── GenrePage.tsx
│   │   ├── RecommendationsPage.tsx
│   │   ├── WatchlistPage.tsx
│   │   ├── FavoritesPage.tsx
│   │   ├── ProfilePage.tsx
│   │   ├── FriendsPage.tsx
│   │   ├── NotificationsPage.tsx
│   │   ├── PricingPage.tsx
│   │   ├── BillingPage.tsx
│   │   ├── SettingsPage.tsx
│   │   └── admin/
│   │       └── AdminDashboardPage.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useMovies.ts
│   │   ├── useRecommendations.ts
│   │   └── useNotifications.ts
│   ├── contexts/
│   │   ├── AuthContext.tsx
│   │   └── ThemeContext.tsx
│   ├── services/               # Typed API client modules
│   │   ├── api.client.ts        # Base Axios instance with interceptors
│   │   ├── auth.api.ts
│   │   ├── movies.api.ts
│   │   ├── recommendations.api.ts
│   │   ├── friends.api.ts
│   │   ├── subscriptions.api.ts
│   │   └── notifications.api.ts
│   ├── store/                  # Zustand stores for client state
│   │   ├── auth.store.ts
│   │   └── ui.store.ts
│   ├── styles/
│   │   ├── globals.css
│   │   └── variables.css       # CSS custom properties (design tokens)
│   └── App.tsx                 # Router + Layout
├── .env.example
└── package.json
```

### 24.3 Recommendation Service — Phase 2 (Python + FastAPI)

```
/recommendation-service
├── src/
│   ├── api/
│   │   └── routes.py           # FastAPI endpoints
│   ├── algorithms/
│   │   ├── content_based.py    # CBF implementation
│   │   ├── collaborative.py    # CF via Surprise library
│   │   └── hybrid.py           # Hybrid scorer
│   ├── data/
│   │   ├── db.py               # PostgreSQL connection
│   │   └── features.py         # Feature extraction utilities
│   └── main.py
├── tests/
└── requirements.txt
```

---

## 25. Traceability Matrix

| Req ID | Module | Primary API Endpoint | DB Entities | UI Screen | Test Type |
|---|---|---|---|---|---|
| FR-AUTH-001 | Auth | POST /auth/register | users | Register | Unit: hash; Integration: register flow |
| FR-AUTH-002 | Auth | POST /auth/verify-email | users | Email link | Integration: verify flow |
| FR-AUTH-003 | Auth | POST /auth/login | users, refresh_tokens | Login | Integration: login; E2E: login flow |
| FR-AUTH-004 | Auth | POST /auth/refresh | refresh_tokens | All pages | Integration: refresh |
| FR-AUTH-005 | Auth | POST /auth/logout | refresh_tokens | Nav: Logout | Integration: logout |
| FR-AUTH-006 | Auth | POST /auth/forgot-password, /reset-password | users | Forgot Password | Integration: reset flow |
| FR-AUTH-007 | Users | PATCH /users/me | users | Settings | Integration: profile update |
| FR-AUTH-008 | Users | PATCH /users/me/password | users, refresh_tokens | Settings | Integration: password change |
| FR-AUTH-009 | Users | DELETE /users/me | users, subscriptions | Settings: Danger Zone | Integration: account deletion |
| FR-AUTH-010 | Auth | All /auth/* endpoints | — | Auth forms | Integration: rate limit |
| FR-MOV-001 | Movies | GET /movies | movies, genres | Home | Integration: movie list |
| FR-MOV-002 | Movies | GET /movies/:id | movies, genres, ratings | Movie Detail | Integration: movie detail |
| FR-MOV-003 | Search | GET /search/movies | movies | Search | Integration: search |
| FR-MOV-004 | Movies | GET /movies/:id/trailer | movies | Movie Card (hover) | E2E: hover preview |
| FR-MOV-005 | Watchlist | POST /watchlist, DELETE /watchlist/:movieId | watchlist | Watchlist | Integration: watchlist CRUD |
| FR-MOV-006 | Favorites | POST /favorites, DELETE /favorites/:movieId | favorites | Favorites | Integration: favorites CRUD |
| FR-MOV-007 | Ratings | POST /ratings, PATCH /ratings/:movieId | ratings | Movie Detail | Integration: rating |
| FR-MOV-008 | Users | GET /users/me (history) | watch_history | Profile, Home | Integration: history |
| FR-REC-001 | Recs | — | ratings, favorites, watch_history | — | Unit: signal extraction |
| FR-REC-002 | Recs | GET /recommendations | recommendations | Recs page, Home | Integration: CBF; E2E: recs |
| FR-REC-005 | Recs | GET /recommendations | recommendations | Recs page | Integration: explainability |
| FR-REC-006 | Recs | GET /recommendations | Redis | — | Performance: cache hit time |
| FR-REC-007 | Recs | POST /onboarding/preferences | user_preferences | Onboarding | Integration: quiz |
| FR-SOC-001 | Social | GET /search/users | users | Friends | Integration: user search |
| FR-SOC-002 | Social | POST /friends/requests | friend_requests | Profile | Integration: send request |
| FR-SOC-003 | Social | PATCH /friends/requests/:id | friend_requests, friendships | Friends, Notifs | Integration: accept/reject |
| FR-SOC-004 | Social | DELETE /friends/:userId | friendships | Friends | Integration: remove |
| FR-SOC-005 | Social | POST /friends/block/:userId | blocks, friendships | Profile | Integration: block |
| FR-SOC-006 | Social | GET /friends/activity | ratings, favorites, friendships | Home, Friends | Integration: activity feed |
| FR-SOC-007 | Users | PATCH /users/me/preferences | user_preferences | Settings: Privacy | Integration: privacy prefs |
| FR-SUB-001 | Subscriptions | POST /subscriptions/checkout | subscriptions, payment_transactions | Pricing, Checkout | E2E: subscription purchase |
| FR-SUB-002 | Payments | POST /payments/webhook | subscriptions, payment_transactions | — | Integration: renewal webhook |
| FR-SUB-003 | Subscriptions | POST /subscriptions/cancel | subscriptions | Billing | Integration: cancellation |
| FR-SUB-004 | Subscriptions | POST /subscriptions/upgrade | subscriptions | Billing | Integration: upgrade |
| FR-SUB-005 | Payments | GET /payments/history | payment_transactions | Billing | Integration: history |
| FR-SUB-006 | Payments | POST /payments/webhook | payment_webhook_events | — | Integration: idempotency |
| FR-SUB-007 | Payments | — | payment_transactions | — | Security: no card data stored |
| FR-ADMIN-001 | Admin | POST /auth/login (role=ADMIN) | users | Admin login | Integration: admin auth |
| FR-ADMIN-002 | Admin | GET /admin/dashboard | users, subscriptions, payment_transactions | Admin Dashboard | Integration: dashboard stats |
| FR-ADMIN-003 | Admin | PATCH /admin/users/:id/suspend | users, audit_logs | Admin Users | Integration: suspend |
| FR-ADMIN-004 | Admin | GET /admin/subscriptions | subscriptions | Admin Subscriptions | Integration: sub list |
| FR-ADMIN-005 | Admin | GET /admin/audit-logs | audit_logs | Admin Audit Log | Integration: audit |
| FR-NOTIF-001 | Notifications | GET /notifications | notifications | Notifications | Integration: notification fetch |
| FR-NOTIF-002 | Email | — | — | — | Integration: email dispatch |
| FR-NOTIF-003 | Users | PATCH /users/me/preferences | user_preferences | Settings | Integration: notification prefs |

---

## 26. MVP Definition

### 26.1 MVP — Must Have

The minimum feature set to deliver a complete, working, demonstrable CineMatch platform:

**Authentication**: Register (email verification), Login, Logout, JWT + Refresh Token, Password Reset.

**Movies**: Home page (Trending, Popular, Top-Rated rows), Movie Details page, Trailer Hover Preview (desktop), Basic search by title, Rate movies (1–5 stars), Add to Watchlist (50-item limit for free), Add to Favorites.

**Recommendations**: Content-Based Filtering algorithm, Cold-start fallback to trending, "Recommended for You" row on home page (10/day for free users), Onboarding quiz (genres + optional movies).

**Social**: Send/accept/reject friend requests, View friends list, Remove friend, Friend activity feed (ratings + favorites, with privacy controls), Basic privacy settings.

**Subscriptions & Payments**: Free / Basic / Premium plans, Subscription checkout (Razorpay/Stripe), Webhook processing (success + failure), Auto-renewal handling, Subscription cancellation, Basic billing history view.

**Notifications**: In-app notifications (friend requests, subscription events), Email notifications (verification, password reset, subscription activation, payment failure).

**Admin**: Admin login, Dashboard with basic stats (user count, subscriber count, MRR), User search + view + suspend + unsuspend.

**Infrastructure**: PostgreSQL + Redis (caching), TMDB API integration, Email service, Deployed and publicly accessible on cloud hosting.

---

### 26.2 Phase 2 — Should Have

- OAuth Login (Google)
- 2FA via email OTP
- Advanced search filters (genre, year, language, rating)
- Collaborative filtering / hybrid recommendation engine
- "Because You Liked X" explainable recommendation cards (Premium)
- "Hidden Gems" recommendation category (Premium)
- Block user feature
- Admin: full subscription/payment management with revenue analytics and audit log viewer
- CI/CD pipeline (GitHub Actions)
- Sentry error tracking
- Automated E2E tests (Playwright)
- WebSocket-based real-time notifications (replacing polling)

---

### 26.3 Phase 3 — Could Have

- Python recommendation microservice (Surprise / scikit-learn)
- Mood-based recommendation filters ("date night", "feel-good")
- Group/collaborative watchlists
- Watch Parties (synchronized trailer viewing with friends)
- Multi-currency pricing
- Coupon/promo code support
- Recommendation A/B testing framework
- Native mobile app (React Native)
- Hindi and Spanish language support

---

### 26.4 Out of Scope (All Phases)

- Full-length movie streaming (copyright, licensing, infrastructure cost)
- AI/NLP chatbot for movie recommendations
- Family/multi-profile subscription (Netflix-style profile switching)
- Peer-to-peer in-app messaging or chat
- Review upvote/downvote moderation system
- Full cast/crew biography pages with filmography
- Real-time collaborative watchlist editing

---

## 27. Recommended Technical Decisions

### 27.1 Frontend: React + Vite (over Next.js)

| Consideration | React + Vite | Next.js |
|---|---|---|
| Dev server speed | Excellent (Vite) | Good |
| Complexity | Low | Higher (SSR, file routing) |
| SSR/SEO | Not included | Built-in |
| Fit for CineMatch | Excellent — authenticated SPA | Overkill |

**Recommendation**: **React + Vite** with React Router. CineMatch is an authenticated-first application; SEO is not a primary concern for the movie pages. Next.js complexity is not justified for MVP.

> [CONFIRM]: If TMDB movie pages indexed by search engines is a product goal, reconsider Next.js.

---

### 27.2 Backend: Node.js + Express + TypeScript (over Django / FastAPI)

| Consideration | Node.js + Express | Django | FastAPI |
|---|---|---|---|
| Language consistency with frontend | Yes (TypeScript) | No (Python) | No (Python) |
| I/O performance | Excellent | Good | Excellent |
| Ecosystem maturity | Excellent | Excellent | Good |
| Fit for CineMatch | Excellent | Possible | Possible |

**Recommendation**: **Node.js + Express + TypeScript**. The I/O-bound nature of the application (DB, TMDB API, Redis) suits Node.js perfectly. Using TypeScript across the full stack reduces cognitive overhead.

---

### 27.3 Database: PostgreSQL (over MongoDB)

| Consideration | PostgreSQL | MongoDB |
|---|---|---|
| Relational data (friends, subs, payments) | Excellent | Awkward |
| ACID transactions | Yes | Partial |
| Query power | Excellent | Limited joins |
| Fit for CineMatch | Excellent | Poor |

**Recommendation**: **PostgreSQL**. The data model is inherently relational (friendships, subscriptions, payment transactions). MongoDB is not the right tool for this data shape.

---

### 27.4 Payment Gateway: Razorpay (over Stripe) — India-First

| Consideration | Razorpay | Stripe |
|---|---|---|
| INR billing | Native | Requires Stripe India entity |
| UPI support | Yes | Limited |
| Documentation quality | Good | Excellent |
| Global reach | Limited | Excellent |

**Recommendation**: **Razorpay** if the target market is India. **Stripe** if the target market is global from day one.

**[DECISION REQUIRED]**: Confirm target geography before gateway implementation begins.

---

### 27.5 ORM: Prisma (over Knex or raw pg)

| Consideration | Prisma | Knex | Raw pg |
|---|---|---|---|
| TypeScript type safety | Excellent (auto-generated) | Manual | Manual |
| Migration management | Built-in | Built-in | Manual |
| Query ergonomics | Excellent | Good | Verbose |
| Learning curve | Low-medium | Low | Low |

**Recommendation**: **Prisma**. Auto-generated TypeScript types from the schema eliminate an entire class of runtime bugs.

---

### 27.6 State Management: React Query + Zustand

| Concern | Tool | Reason |
|---|---|---|
| Server state (API data, caching) | React Query (TanStack Query) | Built-in caching, refetch, loading states |
| Client state (auth, theme, UI) | Zustand | Lightweight, TypeScript-friendly, no boilerplate |

**Recommendation**: **React Query for server state, Zustand for client state**. Redux is overkill for this application.

---

### 27.7 Email Service: SendGrid

**Recommendation**: **SendGrid** for production (reliable delivery, template management, free tier for MVP). **Nodemailer + Ethereal** for local development (preview emails without sending).

---

### 27.8 Recommendation Engine: Node.js for MVP, Python Microservice for Phase 2

| Phase | Approach | Reason |
|---|---|---|
| MVP | Node.js service module | CBF is weighted scoring — no ML library needed; avoids polyglot complexity |
| Phase 2 | Python FastAPI microservice | Collaborative filtering requires matrix factorization (Surprise library) |

**Recommendation**: Implement the MVP CBF algorithm as a **Node.js service module** within the main backend. Migrate to a Python microservice in Phase 2 when collaborative filtering is introduced.

---

### 27.9 Hosting: Vercel (Frontend) + Render (Backend)

| Component | Recommendation | Reason |
|---|---|---|
| Frontend | Vercel | Free tier, instant GitHub deploys, global CDN |
| Backend API | Render | Free/hobby tier, Docker support, managed PostgreSQL addon |
| Redis | Upstash | Serverless Redis with generous free tier |
| Object Storage | Cloudinary | Free tier, built-in image transformation |

---

## 28. Risk Register

| Risk ID | Risk | Probability | Impact | Mitigation |
|---|---|---|---|---|
| RISK-001 | TMDB API rate limits exceeded during traffic spikes | Medium | High | Aggressive Redis caching (6h TTL); no per-request TMDB calls for cached data |
| RISK-002 | TMDB API changes or deprecates endpoints | Low | High | Abstract TMDB behind a service layer; monitor TMDB changelog; pin API version |
| RISK-003 | Trailer not available for requested movie | High | Low | `has_trailer = false` flag; graceful UI fallback; no user-visible error |
| RISK-004 | Payment webhook delivery failure or delay | Medium | High | Gateway-level retry; idempotent webhook processing; manual reconciliation capability |
| RISK-005 | Duplicate payment webhook received | High | Medium | Fully mitigated by `payment_webhook_events` UNIQUE constraint on `(gateway, event_id)` |
| RISK-006 | Poor recommendation quality for new users | High | Medium | Cold-start fallback to trending; onboarding quiz; clear "Explore Popular" labeling |
| RISK-007 | CF not feasible at low user count | High | Low | CBF only for MVP; CF added at Phase 2 when data volume justifies it |
| RISK-008 | Raw card data accidentally stored | Low | Critical | Architecture enforces no card data in CineMatch backend; PCI compliance via gateway tokenization |
| RISK-009 | JWT or webhook secret key compromised | Low | Critical | Environment-only storage; key rotation plan; session revocation on rotation |
| RISK-010 | Brute-force attack on login endpoint | Medium | High | Account lockout (FR-AUTH-010); rate limiting; CAPTCHA in Phase 2 |
| RISK-011 | Database grows large from watch_history and notifications | Medium | Medium | Retention policies: 100-entry history limit, 90-day notification TTL; scheduled cleanup jobs |
| RISK-012 | Payment gateway downtime during checkout | Low | High | User-friendly error; no partial records created; retry available when gateway recovers |
| RISK-013 | Infrastructure cost exceeds budget | Low | Medium | Start on free/hobby tiers; scale only with revenue |
| RISK-014 | Data privacy non-compliance | Medium | High | Account deletion with anonymization; privacy policy; data export capability; no third-party data selling |
| RISK-015 | Security vulnerability introduced via npm dependencies | Medium | High | Automated scanning via `npm audit` and Dependabot; regular dependency updates; lockfile committed |

---

## 29. Appendix

### 29.1 Assumptions Summary

| ID | Assumption |
|---|---|
| A-001 | Database is PostgreSQL with UUID primary keys |
| A-002 | Password complexity: min 8 chars, 1 uppercase, 1 number, 1 special character |
| A-003 | Email verification token TTL: 24 hours |
| A-004 | Password reset token TTL: 1 hour |
| A-005 | JWT access token TTL: 15 minutes |
| A-006 | JWT refresh token TTL: 7 days |
| A-007 | Account lockout: 5 failures within 15 minutes triggers 15-minute lock |
| A-008 | Trailer hover preview delay: 800ms |
| A-009 | Hover preview timeout on YouTube load failure: 3 seconds |
| A-010 | Bio max length: 500 characters |
| A-011 | Avatar upload limit: 5MB, JPEG/PNG only |
| A-012 | Free user watchlist limit: 50 items |
| A-013 | Free user friends limit: 20 |
| A-014 | Free user daily recommendation limit: 10 |
| A-015 | Recommendation cache TTL: 6 hours |
| A-016 | Watch history retention: 100 most recent entries per user |
| A-017 | Notification retention: 90-day rolling window |
| A-018 | Payment failure grace period: 3 days before subscription is CANCELED |
| A-019 | Trailer embed method: YouTube iframe with TMDB trailer key |
| A-020 | TMDB movie cache stale threshold: 7 days |
| A-021 | Payment transactions retained for 7 years for legal/financial compliance |
| A-022 | Razorpay is the primary payment gateway (India-focused) |
| A-023 | MVP recommendation engine implemented in Node.js (not Python) |
| A-024 | Admin accounts created directly in DB by developer — no self-registration |
| A-025 | Notification delivery method: polling every 30 seconds (Phase 2: WebSockets) |
| A-026 | Hosting: Render (backend) + Vercel (frontend) + Upstash (Redis) |

---

### 29.2 Open Decisions Requiring Developer Confirmation

| # | Decision | Options | Recommendation |
|---|---|---|---|
| D-001 | Rating scale | 1–5 stars or 1–10 | 1–5 stars (simpler UX and recommendation math) |
| D-002 | Refresh token client storage | httpOnly cookie or Authorization header | httpOnly cookie (more secure) |
| D-003 | JWT signing algorithm | HS256 or RS256 | HS256 for MVP; RS256 when Phase 2 microservice added |
| D-004 | Payment gateway | Razorpay or Stripe | Razorpay (India-first); Stripe (global) |
| D-005 | Target geography | India-only or Global | Must confirm before gateway choice |
| D-006 | Email service | SendGrid, Resend, or Nodemailer | SendGrid (production); Nodemailer (dev) |
| D-007 | ORM | Prisma, Knex, or raw pg | Prisma |
| D-008 | Validation library | Zod or Joi | Zod (TypeScript-native) |
| D-009 | From email address / domain | noreply@cinematch.app | Confirm domain before launch |
| D-010 | Free trial | 7-day trial or no trial for MVP | No trial — simplifies state machine for MVP |
| D-011 | Exact plan pricing | INR and USD amounts | Set by product owner |
| D-012 | Basic vs Premium feature gate specifics | Which exact features per tier | Confirm with product owner |
| D-013 | Cancellation refund policy | No refund or pro-rated | No refund (simpler implementation) |
| D-014 | Admin 2FA | MVP or Phase 2 | Phase 2 |

---

### 29.3 Revision History

| Version | Date | Description |
|---|---|---|
| 1.0 | 2026-08-13 | Initial SRS draft — core user requirements and assistant suggestions |
| 2.0 | 2026-08-15 | Comprehensive v2 expansion — 29 sections, detailed FR with IDs, full DB schema, API spec, workflows, state machines, security, testing, traceability matrix, risk register, and technical recommendations |
