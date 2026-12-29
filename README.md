# FileSure Company Search

A fast, client-side Indian company-search web application built for the FileSure take-home assignment over a fictional dataset of **600 company records**.

## Submission Links
- **Live Demo:** `[ADD LIVE VERCEL URL HERE]`
- **Demo Video (5–10 min):** `[ADD VIDEO LINK HERE]`
- **AI Chat Exports:** See [`ai-chats/`](./ai-chats/) for original unedited Markdown conversation exports.

---

## Problem Statement
Users rarely type a company's registered legal name verbatim. They may enter:
- an abbreviated or differently punctuated name (`Pvt Ltd` vs `Private Limited`, missing `(India)` parentheses),
- a **former company name**,
- a **full or partial CIN**, or
- a **misspelled** query.

Additionally, Indian corporate registries contain multiple distinct legal entities sharing identical current names. The search experience must find the right record reliably while never merging duplicate companies.

## Key Features
- **7-tier deterministic search ranking** combining exact/partial matching with tuned Fuse.js fuzzy matching.
- **Exact & partial CIN search** (minimum 6 characters, spaces ignored, case-insensitive, **strictly no fuzzy matching on CIN**).
- **Former-name resolution** with `Pvt Ltd` / `Private Limited` normalization — always displaying the current legal name as the primary heading.
- **Duplicate company comparison**: every company remains an independent record. Companies sharing an exact current name display a **Same name (N) · Compare** action opening a side-by-side comparison dialog with differing fields highlighted.
- **Clean fuzzy-match separation**: when exact/partial (Tier 1–6) matches exist, fuzzy (Tier 7) matches are tucked inside a collapsed **Similar names** section and counted separately. When only fuzzy matches exist, they are shown directly and labelled as similar matches.
- **Dynamic filtering & sorting**: states and statuses are derived straight from the dataset. Search relevance is the default sort while a query is active; manual sort orders apply on demand. Filtering never breaks search ranking.
- **Helpful empty & edge states**: handles empty queries, gibberish/no-result queries, filter-hidden matches, and very long queries (>120 characters, where similar-name matching is intentionally skipped).
- **Pagination**: 20 results per page for both main and expanded similar results.
- **Accessible & responsive**: keyboard shortcuts (`/` to focus search, `Esc` to clear/close dialogs), semantic HTML, icon + text status indicators distinct from red brand accents, high contrast, and responsive layouts across mobile, tablet, and desktop.

## Technology Stack
- **React 19** + **TypeScript** (strict mode)
- **Vite 6** + **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React** icons
- **Fuse.js** for fuzzy name matching
- **Vitest** for unit & integration tests
- **GitHub** + **Vercel** for version control and static hosting

## Why Client-Side Architecture?
The dataset has **600 records (~130 KB JSON)**. Loading and indexing it in-memory takes a few milliseconds and executes searches in sub-millisecond time in the browser. Introducing a backend, database, authentication layer, or external API would add latency, hosting complexity, and failure modes with zero benefit for this dataset size.

If the dataset scaled to **1.5M+ real MCA records**, the architecture would evolve to a server-side search index (e.g., PostgreSQL with `pg_trgm` / full-text search or Meilisearch/Typesense) behind a paginated API while keeping the same client UI contracts and ranking tiers.

## Project Structure
```text
├── data/
│   └── companies.csv              # Unmodified source dataset (600 records)
├── scripts/
│   └── convert-csv.mjs            # Reproducible CSV -> JSON converter
├── ai-chats/                      # Unedited original AI conversation exports
├── src/
│   ├── components/
│   │   ├── SearchBar.tsx          # Search input, / shortcut, Esc clear, quick examples
│   │   ├── FilterPanel.tsx        # Dynamic state, status, and sort controls
│   │   ├── SearchResults.tsx      # Main list, pagination, collapsed Similar names section
│   │   ├── CompanyCard.tsx        # Scannable record card + duplicate compare trigger
│   │   ├── CompanyDetails.tsx     # Expandable full record view + Copy CIN action
│   │   ├── CompareDrawer.tsx      # Side-by-side modal for exact duplicate names
│   │   ├── StatusBadge.tsx        # Accessible icon + text status indicators
│   │   ├── Pagination.tsx         # 20-per-page pagination control
│   │   └── EmptyState.tsx         # Tailored empty, filtered, and long-query states
│   ├── hooks/
│   │   └── useCompanySearch.ts    # Search memoization, tier splitting, pagination
│   ├── types/
│   │   ├── company.ts             # Company & validation report types
│   │   └── search.ts              # Search tier, match type, sort & response types
│   ├── utils/
│   │   ├── normalize.ts           # Text, legal abbreviation, boilerplate & CIN normalizers
│   │   ├── searchEngine.ts        # Deterministic 7-tier ranking + Fuse.js wrapper
│   │   ├── dataValidation.ts      # Dataset validator + dynamic filter extractors
│   │   ├── formatters.ts          # INR Indian formatting & date display
│   │   ├── dataValidation.test.ts # 8 dataset integrity tests
│   │   └── searchEngine.test.ts   # 19 real-data search & ranking tests
│   ├── data/
│   │   └── companies.json         # Generated verbatim dataset (600 records)
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
```

## Dataset Summary (Validated)
- **Records:** 600 (100% unique, valid 21-character CINs; `506 PTC`, `94 PLC`).
- **Missing values:** Only `old_name` is optional (`510` empty, `90` populated). All other fields have `0` missing values.
- **Former-name suffix inconsistency:** `35` use `Pvt Ltd`, `42` use `Private Limited`, `13` use `Limited`.
- **States (10):** Uttar Pradesh (70), Delhi (70), Gujarat (67), Rajasthan (65), Karnataka (62), Maharashtra (60), West Bengal (57), Tamil Nadu (52), Kerala (52), Telangana (45).
- **Statuses (4):** Active (339), Amalgamated (91), Strike Off (85), Under Liquidation (85).
- **Date range:** `1985-01-05` to `2024-12-17`.
- **Paid-up capital:** `₹2,00,000` to `₹4,99,00,000` (median `₹2,33,00,000`).
- **Duplicate current names:** `132` distinct names repeat across `308` records (including `28` exact `(name, state)` duplicates, such as 3 records of `Indrayani Chemicals Private Limited` in Rajasthan).
- **Cross-field overlaps:** `30` records have an exact `old_name` matching another company's current `name`.

## Search-Ranking Methodology
Every query is normalized (trim, collapse spaces, lowercase, strip punctuation, expand `pvt`/`ltd`/`co` → `private`/`limited`/`company`). CIN queries strip all spaces and uppercase.

Results are assigned to a deterministic tier first. **Fuse.js is used only for ordering within a tier and for Tier 7 fuzzy matching — never for CINs.** No Fuse.js scores or tier numbers are exposed in the UI.

| Tier | Rule | UI Match Label |
|---|---|---|
| 1 | Exact CIN match (spaces ignored, case-insensitive) | `Exact CIN match` |
| 2 | Partial CIN substring (`>= 6` chars, `<= 21` chars, alphanumeric containing a digit, no fuzzy) | `Partial CIN match` |
| 3 | Exact current company name (normalized) | `Current name match` |
| 4 | Exact former company name (normalized) | `Former name match` |
| 5 | Partial current company name (substring or all-token prefix match) | `Current name match` |
| 6 | Partial former company name (substring or all-token prefix match) | `Former name match` |
| 7 | Fuzzy match via Fuse.js (`threshold: 0.30`, legal suffixes stripped for fuzzy keys only) | `Similar name match` / `Similar former name match` |

### Key Search Tuning Finding
Initially, indexing full legal names (`"private limited"`) in Fuse.js with `threshold: 0.35` produced **180 matches** for `"Everline Foods Private Limited"` and **154 matches** for `"Manthan Logistics Private Limited"` because `"private limited"` appears in 84% of records. Stripping `private`/`limited` strictly from the Tier 7 fuzzy keys (keeping full names for Tiers 3–6) and tightening `threshold` to `0.30` reduced those to **14** and **18** focused matches respectively, and made misspelled former-name queries like `"Evrline Fods Private Limited"` return the exact intended single company.

## Duplicate-Name Handling
- Companies are keyed strictly by unique `company_number` (CIN) and are never merged or deduplicated.
- Only companies sharing an **exact current name** display the **Same name (N) · Compare** action (near-twins are intentionally not flagged, as they cover ~86% of this synthetic dataset and would create noise).
- The comparison modal highlights rows where records differ (State, Incorporation Date, Status, Paid-up Capital, Former Name).

## Testing Methodology
Automated tests run with **Vitest** against the real 600-record dataset (`src/data/companies.json`):
- **`dataValidation.test.ts` (8 tests):** record count, CIN uniqueness/format/consistency, missing values, `old_name` suffixes & overlaps, duplicate name & same-state duplicate counts, state/status distributions, date & capital validity, synthetic malformed-record detection.
- **`searchEngine.test.ts` (19 tests):** exact/partial CIN (with spaces & lowercase), no fuzzy CIN, ordinary names never triggering partial CIN, current-name vs former-name overlap priority, `Pvt Ltd` ↔ `Private Limited` normalization, misspelled queries without boilerplate noise, duplicate & same-state duplicate independence, case/punctuation/whitespace normalization, filters preserving ranking, empty/clear/gibberish/very-long (>120 char) queries.

## Local Development

```bash
# Install dependencies
npm install

# (Optional) Regenerate src/data/companies.json from data/companies.csv
npm run convert-data

# Start dev server
npm run dev

# Typecheck
npm run typecheck

# Run automated tests
npm run test

# Production build & preview
npm run build
npm run preview
```

## Deployment (Vercel)
1. Push this repository to GitHub (public).
2. Import the repository in [Vercel](https://vercel.com/).
3. Keep the auto-detected **Vite** preset (`npm run build`, output directory `dist`).
4. Deploy and copy the public URL into the **Live Demo** placeholder at the top of this README.

## Known Limitations
- **Fictional static dataset:** Data is fixed at 600 records in JSON and does not connect to live MCA filings.
- **No URL query-string sync:** Search query, filters, and sort state live in React memory (refreshing resets the view).
- **Single former name per record:** The dataset stores at most one `old_name` string per company; real-world companies can have a multi-step rename history.
- **Fuzzy query length cap:** Queries exceeding 120 characters skip Tier 7 fuzzy matching to avoid unnecessary client-side matching overhead.

## Future Improvements
- Sync query, filters, sort, and page to URL query parameters for shareable search links.
- Add keyboard arrow navigation across result cards and a command-style recent-searches list.
- For million-row datasets, move indexing and pagination to a server-side search engine (PostgreSQL `pg_trgm` / Typesense / Meilisearch).
