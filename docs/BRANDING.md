# NLS Smart Branding Guidelines

## Brand Name & Tagline

- **Short Name**: `NLS Smart` (use in navigation bars, titles, compact headers, and footers)
- **Full Name**: `Navjeevan Smart` (use in formal overview copy, landing introductions, and documentation)
- **Tagline**: `Learn · Skill · Empower`
- **Title Template**: `NLS Smart | Skill Development and Education`

---

## Logo Files, Sizes & Clear Space

- **Logo Assets**:
  - Public static/PWA/favicon/Open Graph path: `frontend/public/nls-smart-logo.png` (`/nls-smart-logo.png`)
  - Bundled UI component path: `frontend/src/assets/logo/nls-smart-logo.png` via `<BrandLogo/>`
- **Minimum Sizes**:
  - Desktop navbar (`lnav-logo`): `48 px` height (`34 px`–`38 px` on compact mobile viewports)
  - Sidebar header & landing footer: `44 px` height
  - Compact loader emblem / mobile top tile: `24 px`–`40 px`
- **Clear Space**: Maintain clear padding equal to at least half the cap-height of the emblem around all four sides. Keep the top navigation bar and footer on a clean `#FFFFFF` surface in both light and dark modes so the emblem preserves contrast.

### Do & Don't

- **Do** use the `<BrandLogo/>` component so aspect ratio (`width: auto; object-fit: contain`) is preserved.
- **Do** keep the white surface behind full-lockup logos on light navbar and footer bands.
- **Don't** stretch, rotate, recolour, outline, or place low-contrast dark busy backgrounds directly behind the logo.
- **Don't** replace the logo with plain text initials in the main header.

---

## Colour Palette

### Primary Olive & Gold Tokens

| Role | Name | Hex |
| --- | --- | --- |
| Primary Deep | Olive 900 | `#283A27` |
| Primary Accent | Olive 600 | `#687B43` |
| Highlight | Gold 500 | `#D2A64A` |
| Gold Text (Light) | Gold 700 | `#8A6A1F` |
| Warm Background (Light) | Cream Paper | `#F7F6F0` |
| Surface Card (Light) | White | `#FFFFFF` |
| Surface Border (Light) | Olive Sand | `#E6E3D3` |
| Dark Background | Deep Forest | `#141910` / `#161B14` |
| Dark Surface Card | Forest Card | `#1D2418` / `#1F261C` |

### Programme Role Colours

| Role | Light Accent | Light Deep / Strong | Dark Accent | Dark Strong |
| --- | --- | --- | --- | --- |
| **Admin** | `#687B43` | `#283A27` | `#A3B86B` | `#C4D28F` |
| **Center Head** | `#4D7048` | `#2F4A33` | `#8DBB84` | `#B5D8AE` |
| **Trainer** | `#A9791F` | `#6B4A12` | `#E0B85A` | `#F0D18A` |
| **Placement Officer** | `#9A5B2E` | `#5E3418` | `#E0A878` | `#F0C9A4` |

Status badges keep universal semantic meanings (`--success`, `--warning`, `--danger`, `--neutral`) across all roles and themes.

---

## Typography

- **Font Stack**: `Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- **Base Size**: `14 px` body with `1.5` line height (`15 px` and `1.65–1.7` line height with `72 ch` max width on long-form legal pages)
- **Headings**:
  - `h1`: `24 px` in-app, `clamp(24px, 3vw, 32px)` on public pages, `clamp(30px, 4vw, 44px)` on landing hero
  - `h2`: `22 px`–`24 px` section headings
  - `h3`: `16 px`–`20 px` card headings
  - `h4`: `12 px` uppercase section labels

---

## Tone of Voice

- **Plain and practical**: Write short, clear sentences designed for field coordinators, trainers, and center administrators.
- **Respectful and transparent**: Describe personal data handling honestly without legal jargon, especially when communicating with parents and guardians.
- **Action-focused**: Pair error states and empty states with direct next steps rather than technical jargon.
