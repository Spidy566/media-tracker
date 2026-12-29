# Design System — Tracklist (Smoked Aubergine & Marigold)

<!-- impeccable:design-schema 1 -->

## Aesthetic World
**Smoked Aubergine & Marigold** — a flat, calm, matte plum-earth screening shelf with crisp cream typography, `1px` architectural hairlines, and a single warm marigold marker reserved strictly for primary actions, active navigation, and in-progress state. Zero neon glow, zero pulsing status dots, zero soft-shadow card soup.

Applied scope: shared CSS tokens in [globals.css](file:///home/vishal/Projects/media-tracker/src/app/globals.css), Navbar (`src/components/nav-bar.tsx`, `src/components/navbar/*`), App shell (`src/app/(app)/layout.tsx`), and Dashboard (`src/app/(app)/dashboard-client.tsx`, `src/app/(app)/_components/*`). Other routes inherit the color tokens and updated sticky toolbar offset (`top-14.5`).

## Palette & Tokens
Defined in [globals.css](file:///home/vishal/Projects/media-tracker/src/app/globals.css):

| Token | Hex | Role |
|---|---|---|
| `--chrome` | `#110d16` | Persistent top navbar, mobile bottom nav, keycap wells |
| `--background` | `#16111c` | Primary page canvas |
| `--popover` | `#1b1424` | Search trigger input, dropdown menus |
| `--card` | `#201829` | Elevated flat surfaces, hero fallback, secondary active cards |
| `--muted` | `#231b2e` | Extent bar tracks, subtle hover surfaces |
| `--secondary` | `#2e233b` | Secondary action buttons, avatar fallback |
| `--border` | `#2d2339` | Primary `1px` hairline dividers |
| `--input` | `#332842` | Interactive control borders (search, dropdowns, buttons) |
| `--foreground` | `#f3eff6` | Primary warm cream ink (~15.8:1 on `--background`) |
| `--muted-foreground` | `#a89bb6` | Tinted muted ink (~6.3:1 on `--background`, ~5.5:1 on `--card`) |
| `--brand` / `--status-doing` / `--rating` | `#f4b23f` | Single primary action marker, active nav underline, in-progress tag, star ratings |
| `--brand-foreground` | `#16111c` | Ink on marigold fills (~9.8:1) |
| `--status-queue` / `--status-done` | `#5eb8a6` | Teal-sage secondary semantic status |
| `--destructive` | `#e5645c` | Destructive actions only |

### Browser Surfaces
- `::selection`: `#f4b23f` background with `#16111c` text
- `caret-color`: `var(--brand)`
- Scrollbars: `#332842` thumb (`#4a3b5e` hover) on transparent track
- Link underline offset: `4px`

## Typography
- **UI & Headings:** `Host Grotesk` (`--font-sans`) — clean grotesque, tight tracking (`tracking-tight`) on page/hero headings.
- **Display (existing detail pages):** `Barlow Condensed` (`--font-display`).
- **Metadata & Numerals:** `Geist Mono` (`--font-mono`) with `tabular-nums` strictly for counts, years, ratings, timestamps, and keycaps (`⌘K`).

## Layout & Spacing
- **Header:** Slim `58px` (`h-14.5`) fixed top bar, `grid-cols-[1fr_auto_1fr]`, aligned to `px-4 sm:px-6 md:px-8 lg:px-11`.
- **Single search source:** One centered `⌘K` search pill on desktop (mobile search icon + centered `+` button in bottom nav). Never duplicate `⌘K` triggers in the page header.
- **Dashboard grid:** Same horizontal padding as the navbar (`px-4 sm:px-6 md:px-8 lg:px-11`). Vertical section rhythm `space-y-8 sm:space-y-10`.
- **Radii:** Tight disciplined geometry — `rounded-sm` (`2–4px`) on status tags & extent bar tracks, `rounded-lg` (`8px`) on controls/inputs/avatars/posters, `rounded-xl` (`12px`) on featured hero/side cards and menus.
- **Stealth Mode:** All poster and backdrop slots render through `PosterImage`, preserving clean typographic fallbacks inside matching hairline aubergine frames.

## Components & Patterns
- **Active Nav Tabs:** Full-height links with `border-b-2 border-brand` (no background pill).
- **Extent Bars:** Compact `h-1` proportional bars (`Active` marigold, `Queue` teal-sage, `Done` cream) replacing pill badge strips and pulsing dots.
- **Asymmetric Active Split:** `lg:grid-cols-[1.55fr_1fr]` — large featured backdrop card (`Mark Done` in marigold) beside stacked secondary Active + Last Tracked cards. Overflow active items (3+) render in a compact `ScrollRow` below.
- **Poster Shelves:** Fixed-cell `2:3` `MediaCard` covers with clean two-line title + mono metadata captions directly underneath.
- **Ruled Recent Log:** Flat 2-column `border-b` list rows with compact thumbnails, status label, marigold rating, and right-aligned relative timestamp.

## Verification & Assets
- All artwork loads dynamically from TMDB and IGDB remote URLs; no newly generated shipping raster assets exist in this change.
- Mechanical detector (`impeccable detect`): `0` findings.
- TypeScript (`tsc --noEmit`) & Biome check: `0` errors.
