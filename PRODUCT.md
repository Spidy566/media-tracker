# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Personal use and a small circle of friends tracking movies, TV series, and video games together in one calm, private space.

## Product Purpose
Replace juggling separate trackers (Letterboxd, Trakt/Serializd, Backloggd) with a single fast web app to log what you are watching or playing, decide what is next, check upcoming releases, and explore related titles. Success means opening Tracklist naturally after finishing a movie, show, or game without friction.

## Positioning
A unified, ad-free movies + TV + games tracker built for a small trusted circle rather than an algorithmic public social network, with discreet browsing (Stealth Mode) and integrated TMDB + IGDB discovery and release tracking.

## Operating Context
- Web app used mostly in browsers (desktop primary, mobile web supported via responsive bottom nav).
- Backed by Next.js 16, React 19, PostgreSQL + Drizzle ORM, Better Auth (username-only sign-in), TMDB, and IGDB.
- Media metadata is fetched from TMDB (movies, TV, people, watch providers) and IGDB (games, How Long to Beat, platforms, screenshots).
- Currently single-user/private in the UI; light social features (friends, profiles, ratings) are planned for a future phase.

## Capabilities and Constraints
- **Current routes:** Dashboard (`/`), Library (`/library`), Explore (`/explore`), Release Calendar (`/calendar`), Media Detail (`/media/[type]/[id]`), Person Detail (`/person/[id]`), Settings (`/settings`), Admin (`/admin`), and Login (`/login`).
- **Confirmed preserved capability:** Stealth Mode (`hide_posters` cookie / `PosterProvider`), which replaces cover posters and backdrops with typographic fallbacks across the app.
- **Data statuses in DB:** `want_to`, `doing`, `done`, `dropped` (currently only Queue / In Progress / Done are exposed in the UI).
- **Ratings & notes:** 1–5 integer star rating and short review note (280 char max).
- **Future direction:** Light social features (friends, profiles, shared ratings) are explicitly planned to return later, though out of scope for the current redesign pass.
- **Current task scope:** Redesign of the **Navbar & Dashboard** only — other routes stay untouched for now.

## Brand Commitments
- **Name:** Tracklist.
- **Voice:** Direct, calm, uncluttered, film/TV/game-literate — no marketing hype or noisy gamification.
- **Hard constraint:** Must respect Stealth Mode everywhere media imagery appears.

## Evidence on Hand
- Real local PostgreSQL database seeded with 5 users and 67 media items (movies, TV, games) plus live TMDB and IGDB integration.
- No marketing testimonials, public usage metrics, or user-generated social feed currently exist; do not fabricate social counts or community claims.

## Product Principles
1. **Poster and title lead, chrome recedes:** Every control should help log, resume, or discover faster without competing with the artwork (or typographic fallback in Stealth Mode).
2. **One calm workspace across three mediums:** Movies, TV series, and games feel native to the same system with minimal switching friction.
3. **Private-by-default, ready for friends:** Keep the experience serene for solo use while leaving room for light social signals (friends, profiles, ratings) later.
4. **Fast everyday actions over dense stats:** Resume, mark done, queue, search, and pick what is next should stay effortless.
5. **Respect Stealth Mode everywhere:** Typographic fallbacks must look intentional and well-composed, never like broken images.
