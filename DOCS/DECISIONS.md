# Decisions — India Supreme Court Judgments API

## D-LIC — Licence and Duplication Gate (2026-12-06)

- **Decision:** **`go`** — Ingestion from the AWS Open Data Registry (`s3://indian-supreme-court-judgments`, region `ap-south-1`, managed by Dattam Labs) under `CC-BY-4.0`, containing factual judgment metadata originating from Supreme Court eCourts (`scr.sci.gov.in` / `ecourts.gov.in`), is legally permitted for a free, keyless REST API with prominent attribution and links to official judgment sources.

### 1. Upstream eCourts / SCR Copyright Policy
- **`https://ecourts.gov.in/ecourts2.0//?p=about_us/copyright`** (fetched 2026-12-06, HTTP `200`, Last Updated Date `11 April 2026`):
  > "The contents on this website shall not be reproduced partially or fully, without duly & prominently acknowledging the source. The contents of this website cannot be used in any misleading or objectionable context or derogatory manner. However the permission to reproduce the material available on the e-Courts website shall not extend to any material which is identified as being copyright of a third party. Authorization to reproduce such material must be obtained from the Courts Concerned."
- **`https://scr.sci.gov.in/scrsearch/?p=pdf_search/footerlinks/cp&escr_flag=`** (fetched 2026-12-06, HTTP `200`, Last Updated `17-04-2026`, linked from `vanga/indian-supreme-court-judgments`): matches the identical permission clause ("shall not be reproduced partially or fully, without duly & prominently acknowledging the source...").
- **`https://ecourts.gov.in/ecourts2.0//?p=about_us/terms`** & **`https://scr.sci.gov.in/scrsearch/?p=pdf_search/footerlinks/tc`**: reference-only disclaimer (`not purport to a legal document`); must not present API output as legal advice or an official court record.

### 2. AWS Open Data / Dattam Labs Dataset README
- **`https://github.com/vanga/indian-supreme-court-judgments/blob/main/README.md`** (fetched 2026-12-06, HTTP `200`):
  - Upstream source cited as Supreme Court eCourts (`https://scr.sci.gov.in`).
  - Licence explicitly stated: `"The data is licensed under Creative Commons Attribution 4.0 (CC-BY-4.0) (https://creativecommons.org/licenses/by/4.0/), which means you are free to use, share, and adapt the data as long as you provide appropriate attribution."`
  - Bucket structure exposes `metadata/json/year=YYYY/*.json`, `metadata/tar/year=YYYY/metadata.tar`, and `metadata/parquet/year=YYYY/metadata.parquet`. No third-party proprietary copyright claim is asserted over metadata fields.

### 3. Statutory Basis (`api-projects/research/_shared/copyright-s52.md`)
- Copyright Act, 1957 (14 of 1957), official text from `https://copyright.gov.in/Documents/CopyrightRules1957.pdf`:
  > "52. Certain acts not to be infringement of copyright.— (1) The following acts shall not constitute an infringement of copyright, namely,— … (q) the reproduction or publication of— … (iv) any judgment or order of a court, tribunal or other judicial authority, unless the reproduction or publication of such judgment or order is prohibited by the court, the tribunal or other judicial authority, as the case may be;"
  - (India Code `indiacode.gov.in` is read-only / not an ingestion path per Plan Issue 2.)

### 4. Duplication Check (2026-12-06)
- `gh search repos "supreme court india api" --limit 20` -> `0` matching public repositories (`[]`).
- `curl -s https://raw.githubusercontent.com/public-apis/public-apis/master/README.md` (`supreme|judgment|court`) -> `4` total matches across all jurisdictions:
  - `[eCourtsIndia](https://ecourtsindia.com/api)` — **`apiKey`** (keyed, not free/keyless; fails `competitor_bar`)
  - `nu:legal Deutsches Recht` (German decisions)
  - `Probative Legal Marketing Data` (US filings)
  - `Padel Snipe` (European padel courts)
- **Result:** `0` free, keyless public REST APIs covering Indian Supreme Court judgment metadata.

## D-INGEST-FORMAT — Parquet vs JSON Input (2026-12-06)

- **Decision:** Use **`metadata/parquet/` (`metadata.parquet` per year)** via **`hyparquet` (`v1.34.1`, `time.modified: 2026-12-03T07:22:56.828Z`) + `hyparquet-compressors` (`@dsnp/parquetjs` `v1.9.4`, `2026-10-04` also verified)**.
- **Measured comparison (`DOCS/DATA-NOTES.md`):**
  - `metadata/parquet/`: **77 objects** (one file per year `1950`–`2026`), **`46.36 MB`** total, pre-parsed columns (`title`, `petitioner`, `respondent`, `judge`, `author_judge`, `citation`, `case_id`, `cnr`, `decision_date`, `disposal_nature`, `court`, `available_languages`, `raw_html`, `path`, `nc_display`, `scraped_at`, `year`). Tested directly in Node 22 against `year=1950` (`43` rows) and `year=2024` (`782` rows).
  - `metadata/json/`: **43,596 individual objects**, **`221.07 MB`** total, requiring 44 paginated S3 list requests + 43,596 HTTP GETs and full HTML parsing for every field except `path`, `citation_year`, `nc_display`, `scraped_at`.
  - Still extract `case_number` and `bench_size` from the Parquet row's `raw_html` column, then discard `raw_html` from persisted API shards.

## D-DESIGN — Endpoints, Storage, Search & Portal (2026-12-06 — Awaiting Owner Input 6)

- **Approval state:** **Approved by owner (2026-12-06):** `"Approve both Phase 3 and Phase 5 designs"`. (`IDEA-LOG.md` moved to `design-approved`).

### Endpoints (`/v1`, CORS `*`, standard envelope `{ status, count, meta, data }`)

| Method & Path | Query / Path Params | Behavior |
|---|---|---|
| `GET /health` | — | Health check (`{ status: "ok", ... }`) |
| `GET /v1/judgments` | `q`, `year`, `from` (`YYYY-MM-DD`), `to` (`YYYY-MM-DD`), `bench`, `language`, `limit` (default `20`, max `100`), `offset` (default `0`) | Search & filter judgments across years `1950`–`2026`; returns `400` on invalid `year`, invalid `from`/`to`, or `limit > 100` |
| `GET /v1/judgments/:id` | `:id` (`path` key e.g. `1950_1_15_25` or `nc_display` e.g. `1950INSC1`) | Returns full judgment metadata record (`404` if not found) |
| `GET /v1/years` | — | Returns year-by-year judgment counts (`1950`–`2026`) |
| `GET /v1/judges` | `q` (optional filter) | Returns distinct bench judge names with judgment counts |

### Storage Choice (`D5`)
- **Build-time SQLite-free JSON shards per year under `data/years/<YYYY>.json`** plus prebuilt compact metadata/index files under `data/`.
- **Measured justification:** Stripped JSON averages `560` bytes/record (`year=1950`: `24,092 B` / `43` records) to `659` bytes/record (`year=2024`: `515,318 B` / `782` records). Across all `43,596` S3 metadata records, total committed shard size projects to **`23.3–27.4 MB`**, safely under the `< 50 MB` committed-JSON ceiling in `D5` (no Postgres needed). If growth crosses `50 MB`, switch to Postgres per Task 3.4 fallback.

### Search & Record Shape
- Case-insensitive substring matching over parties (`title`, `petitioner`, `respondent`) and case identifiers (`case_number`, `case_id`, `nc_display`), backed by a prebuilt lowercase search index generated at ingest time.
- Every record carries:
  - `source_url`: direct S3 official judgment PDF URL (`https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com/data/pdf/year=<YYYY>/english/<path>_EN.pdf`)
  - `attribution`: `"Data: Indian Supreme Court Judgments (Dattam Labs, AWS Open Data, CC-BY-4.0), from eCourts."`

### Portal Pages (`CONVENTIONS.md`)
- Prerendered static routes: `/`, `/docs`, `/playground`, `/guides`, `/status`, `/about` (`sync-identity.js`).
- **Owner sign-off:** Approved by owner on `2026-12-06` (`"Approve both Phase 3 and Phase 5 designs"`).

## D-AUDIT — Production Readiness & Non-Fixture Spot-Checks (2026-12-06)

- **Decision:** **`prod-audit-passed`**
- **Automated Verification (`SITE_URL=https://india-supreme-court-judgments-api.vercel.app`):**
  - `npm run verify` exited `0` (6 backend + ingest tests, SSR test, Vite client+SSR build + prerender of 7 routes + `404.html`, dist test, and `verify-seo` `0 errors, 0 warnings`).
  - `real-data-gate.js` returned `PASS (0 finding(s))`.
  - `manifest.js validate` exited `0`; `sync-identity.js --check` returned `OK 1 projects`.
- **Non-Fixture Side-by-Side Spot-Checks vs Live S3 Official Judgment PDFs (`indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com`, fetched 2026-12-06):**
  1. `1975_1_104_120` (`1974INSC96`, `690,990` bytes): `BISHAN SARUP GUPTA ETC. ETC. v. UNION OF INDIA & ORS. ETC. ETC.`, `April 16, 1974` (`1974-04-16`), `CIVIL APPEAL No. 2060/1971` — exact match.
  2. `2005_1_145_151` (`2005INSC10`, `191,601` bytes): `COLLECTOR OF CENTRAL EXCISE v. M/S. MATADOR FOAM AND ORS.`, `JANUARY 5, 2005` (`2005-01-05`), `CIVIL APPEAL No. 3832/1999` — exact match.
  3. `2024_1_1_10` (`2024INSC2`, `132,971` bytes): `Vashist Narayan Kumar v. The State of Bihar & Ors.`, `02 January 2024` (`2024-01-02`), `Civil Appeal No. 1 of 2024`, `[2024] 1 S.C.R. 1` — exact match.
- **8-Dimension Prod-Bug-Auditor & Security/Slop Summary:**
  - Year-sharded lazy loader (`judgments-service.js`) strips internal `_q` search field from all API and snapshot outputs; strict calendar date validation (`from`/`to`, `from <= to`), 4-digit year range (`1950..2100`), bracketed/array query rejection, and O(1) prefix shard lookup for `YYYY_...` and `YYYYINSC...`.
  - Scorecard: Security **Pass**, Error Handling & Resilience **Pass**, Observability **Pass**, Test Coverage & CI **Pass**, Scalability / Performance **Pass**, Deployment Hygiene **Pass**, Data Integrity **Pass**, Docs / Operability **Pass** (`0` open confirmed/plausible findings).
