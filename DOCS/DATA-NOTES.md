# Data Notes — India Supreme Court Judgments API

Captured: 2026-12-06 via unsigned S3 `ListObjectsV2` pagination (`ingest/list-s3.js`) and real file inspection (`hyparquet` + raw JSON fixtures).

## Bucket Summary (`s3://indian-supreme-court-judgments`, `ap-south-1`)

| Prefix | Paginated Calls | Total Keys | Total Size (Bytes) | Total Size (MB) | Years Covered |
|---|---|---|---|---|---|
| `metadata/json/` | 44 | 43,596 | 231,812,713 | 221.07 | 77 (`1950`–`2026`) |
| `metadata/parquet/` | 1 | 77 | 48,616,152 | 46.36 | 77 (`1950`–`2026`) |

Stripped normalised size measurement (`raw_html` dropped after extracting `case_number` and `bench_size`):
- `year=1950` (`43` records): `24,092` bytes (`560` bytes/record -> projected `23.29 MB` for `43,596` records)
- `year=2024` (`782` records): `515,318` bytes (`659` bytes/record -> projected `27.40 MB` max for `43,596` records)

## Schema & Field Mapping (JSON + Parquet)

| Source Field | Source Location | Type | Example Value | Normalised Field / Role |
|---|---|---|---|---|
| `path` | JSON & Parquet | string | `"1950_1_15_25"` | **`id`** (stable judgment ID) |
| `decision_date` | Parquet column / JSON `raw_html` (`Decision Date :`) | string (`DD-MM-YYYY`) | `"14-03-1950"` / `"25-09-2024"` | **`decision_date`** (`YYYY-MM-DD` ISO + raw) |
| `Case No :` | JSON & Parquet `raw_html` | string | `"CIVIL APPEAL No. 3/1948"` | **`case_number`** |
| `title`, `petitioner`, `respondent` | Parquet columns / JSON `raw_html` `<strong>` | string | `"RAM KRISHNA ..."` versus `"SECRETARY, MUNICIPAL COMMITTEE..."` | **parties** (`title`, `petitioner`, `respondent`) |
| `judge`, `author_judge`, `Coram :`, `Bench :` | Parquet columns + `raw_html` | string | `"HARILAL JEKISUNDAS KANIA, ..."` / `"3 Judges"` | **bench** (`coram`, `author_judge`, `bench_size`) |
| `available_languages` / `<select>` options | Parquet string / JSON `raw_html` | CSV / string[] | `"ENG,HIN,PUN"` | **language** (`available_languages`) |
| `citation` / `<span class="escrText">` | Parquet / `raw_html` | string | `"[1950] 1 S.C.R. 15"` | `citation` |
| `nc_display` / `case_id` | JSON & Parquet | string | `"1950INSC1"` / `"1950 INSC 25"` | `nc_display`, `case_id` |
| `cnr` / `#cnr` | Parquet / `raw_html` | string | `"ESCR010000021950"` | `cnr` |
| `disposal_nature` / `Disposal Nature :` | Parquet / `raw_html` | string | `"Disposed off"` / `"Appeal(s) allowed"` | `disposal_nature` |
| `data/pdf/year=YYYY/english/{path}_EN.pdf` | S3 bucket PDF object (`s3://indian-supreme-court-judgments/...`) | URL | `https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com/data/pdf/year=1950/english/1950_1_15_25_EN.pdf` | **`source_url`** (official PDF copy) |
| `citation_year` / `year` | JSON / Parquet | string/int | `"1950"` | `year` |
| `scraped_at` | JSON / Parquet | ISO timestamp | `"2025-06-12T21:11:35.224479"` | ingest provenance only |

## Per-Year Key Counts (`metadata/json/` vs `metadata/parquet/`)

| Year | JSON Keys | JSON Bytes | Parquet Keys | Parquet Bytes |
|---|---|---|---|---|
| 1950 | 43 | 238,772 | 1 | 60,343 |
| 1951 | 66 | 366,677 | 1 | 85,845 |
| 1952 | 106 | 584,094 | 1 | 129,660 |
| 1953 | 132 | 726,875 | 1 | 157,920 |
| 1954 | 174 | 965,392 | 1 | 202,216 |
| 1955 | 177 | 974,850 | 1 | 207,350 |
| 1956 | 83 | 452,429 | 1 | 102,049 |
| 1957 | 138 | 750,339 | 1 | 160,867 |
| 1958 | 210 | 1,075,775 | 1 | 247,463 |
| 1959 | 293 | 1,532,084 | 1 | 339,910 |
| 1960 | 382 | 2,125,825 | 1 | 436,468 |
| 1961 | 533 | 2,952,880 | 1 | 598,048 |
| 1962 | 698 | 3,817,652 | 1 | 780,567 |
| 1963 | 537 | 2,929,973 | 1 | 597,369 |
| 1964 | 582 | 3,195,479 | 1 | 653,717 |
| 1965 | 443 | 2,443,963 | 1 | 494,417 |
| 1966 | 467 | 2,557,992 | 1 | 524,300 |
| 1967 | 447 | 2,426,601 | 1 | 500,330 |
| 1968 | 501 | 2,685,391 | 1 | 556,969 |
| 1969 | 580 | 3,094,474 | 1 | 640,437 |
| 1970 | 520 | 2,774,727 | 1 | 576,460 |
| 1971 | 550 | 2,942,688 | 1 | 609,078 |
| 1972 | 492 | 2,638,602 | 1 | 549,405 |
| 1973 | 475 | 2,546,006 | 1 | 534,976 |
| 1974 | 454 | 2,427,170 | 1 | 507,287 |
| 1975 | 528 | 2,823,389 | 1 | 588,641 |
| 1976 | 550 | 2,940,284 | 1 | 612,008 |
| 1977 | 432 | 2,309,267 | 1 | 483,843 |
| 1978 | 369 | 1,973,366 | 1 | 417,343 |
| 1979 | 426 | 2,282,353 | 1 | 477,605 |
| 1980 | 406 | 2,182,157 | 1 | 458,668 |
| 1981 | 322 | 1,724,802 | 1 | 362,477 |
| 1982 | 201 | 1,072,306 | 1 | 232,025 |
| 1983 | 254 | 1,353,537 | 1 | 289,003 |
| 1984 | 322 | 1,715,221 | 1 | 363,223 |
| 1985 | 384 | 2,055,681 | 1 | 435,731 |
| 1986 | 286 | 1,525,626 | 1 | 322,638 |
| 1987 | 457 | 2,432,053 | 1 | 503,330 |
| 1988 | 520 | 2,775,013 | 1 | 576,844 |
| 1989 | 398 | 2,128,700 | 1 | 450,064 |
| 1990 | 401 | 2,155,861 | 1 | 456,319 |
| 1991 | 351 | 1,900,928 | 1 | 402,055 |
| 1992 | 363 | 1,949,952 | 1 | 412,490 |
| 1993 | 398 | 2,123,775 | 1 | 449,994 |
| 1994 | 624 | 3,358,361 | 1 | 706,203 |
| 1995 | 917 | 4,996,515 | 1 | 1,033,814 |
| 1996 | 1,538 | 8,487,990 | 1 | 1,765,084 |
| 1997 | 846 | 4,647,325 | 1 | 971,590 |
| 1998 | 494 | 2,667,104 | 1 | 564,133 |
| 1999 | 574 | 3,120,560 | 1 | 656,646 |
| 2000 | 610 | 3,300,901 | 1 | 692,663 |
| 2001 | 613 | 3,294,427 | 1 | 687,672 |
| 2002 | 580 | 3,104,652 | 1 | 644,927 |
| 2003 | 752 | 4,021,540 | 1 | 832,106 |
| 2004 | 729 | 3,917,815 | 1 | 811,831 |
| 2005 | 631 | 3,390,522 | 1 | 709,554 |
| 2006 | 1,029 | 5,519,620 | 1 | 1,136,462 |
| 2007 | 1,325 | 7,075,540 | 1 | 1,448,990 |
| 2008 | 1,508 | 8,078,547 | 1 | 1,628,969 |
| 2009 | 1,327 | 7,064,420 | 1 | 1,433,347 |
| 2010 | 907 | 4,840,273 | 1 | 999,108 |
| 2011 | 848 | 4,504,306 | 1 | 932,751 |
| 2012 | 623 | 3,317,740 | 1 | 684,977 |
| 2013 | 854 | 4,550,667 | 1 | 935,967 |
| 2014 | 795 | 4,245,000 | 1 | 879,794 |
| 2015 | 761 | 4,061,244 | 1 | 837,458 |
| 2016 | 589 | 3,141,069 | 1 | 652,076 |
| 2017 | 732 | 3,902,937 | 1 | 807,830 |
| 2018 | 795 | 4,236,544 | 1 | 852,502 |
| 2019 | 1,050 | 5,599,664 | 1 | 1,136,767 |
| 2020 | 571 | 3,044,933 | 1 | 627,923 |
| 2021 | 708 | 3,775,516 | 1 | 771,190 |
| 2022 | 1,017 | 5,431,028 | 1 | 1,098,148 |
| 2023 | 856 | 4,957,453 | 1 | 963,467 |
| 2024 | 782 | 3,950,624 | 1 | 895,264 |
| 2025 | 897 | 2,830,991 | 1 | 969,598 |
| 2026 | 263 | 725,904 | 1 | 299,589 |
