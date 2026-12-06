# Indian Supreme Court Judgments Metadata API — research (05/12/2026)

Scout 05/12/2026 (parallel scout, verified by the lead).

- Source: AWS Open Data Registry "Indian Supreme Court Judgments", managed by Dattam Labs; docs https://github.com/vanga/indian-supreme-court-judgments/blob/main/opendata/docs/dataset.md
- Licence: `License: CC-BY-4.0` in https://raw.githubusercontent.com/awslabs/open-data-registry/main/datasets/indian-supreme-court-judgments.yaml (checked 05/12/2026). Originally downloaded from eCourts: eCourts terms for metadata fields NOT yet checked (Phase 3 Task 3.2 resolves).
- Access: public S3 bucket `indian-supreme-court-judgments`, region `ap-south-1`, unsigned listing works: `curl "https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com/?list-type=2&max-keys=8&prefix=metadata"` → keys like `metadata/json/year=1950/1950_1_1008_1018.json`, LastModified 2026-06-04 (checked 05/12/2026). Parquet structured metadata also present.
- Coverage: 1950–2025, English and regional languages. Update: bi-monthly. Row estimate ~35k (scout estimate, unverified).
- Duplication: scout found only bulk data and scrapers; keyed services (ecourtsindia) are not keyless. Re-check GitHub and public-apis before design.
- v1 scope: metadata search + links to the official judgment; no full-text hosting.

Scorecard: 1 licence pass (eCourts note), 2 duplication pass (re-check), 3 cadence pass, 4 scope pass, 5 fit pass (Government / Open Data). Verdict: go, pending Task 3.2.
