import { COUNTS } from '../generated/counts.js';
export const GUIDES = [
  {
    id: 'searching-supreme-court-judgments-by-year-bench-and-citation',
    shortTitle: 'Year, Bench & Citations',
    title: 'Searching Supreme Court Judgments by Year, Bench, and Neutral Citation',
    date: '2026-12-06',
    readTime: '3 min read',
    summary:
      `Filter ${COUNTS.judgments} Supreme Court judgment records (${COUNTS.first_year}–${COUNTS.last_year}) by party name, date window, bench judge, language, or neutral citation.`,
    sections: [
      {
        heading: 'Lookup by path ID or neutral citation',
        paragraphs: [
          'Every judgment carries both its S3 path key (e.g. 1950_1_15_25) and neutral citation (e.g. 1950INSC1) plus a direct link to the official English judgment PDF.',
          'Call GET /v1/judgments/:id with either identifier to retrieve the full metadata record, or filter /v1/judgments by year, from/to dates, bench, and language.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judgments/1950_1_15_25"',
        responseSnippet: {
          success: true,
          data: {
            id: '1950_1_15_25',
            nc_display: '1950INSC1',
            decision_date: '1950-03-14',
            case_number: 'CIVIL APPEAL No. 3/1948',
            title: 'RAM KRISHNA RAMNATH AGARWAL OF KAMPTEE versus SECRETARY, MUNICIPAL COMMITTEE, KAMP TEE.',
          },
        },
      },
      {
        heading: 'Filter by bench judge and date range',
        paragraphs: [
          'Pass bench=<surname>, from=YYYY-MM-DD, to=YYYY-MM-DD, and language=ENG on GET /v1/judgments, or inspect judge counts first via GET /v1/judges.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judgments?from=2024-01-01&to=2024-01-31&limit=5"',
      },
    ],
  },
  {
    id: 'finding-supreme-court-judgments-by-judge',
    shortTitle: 'Judgments by Judge',
    title: 'Finding Supreme Court Judgments by Judge',
    date: '2026-12-06',
    readTime: '3 min read',
    summary: 'Look up the exact spelling of a judge on /v1/judges, then pass it as bench on /v1/judgments to list the cases they sat on.',
    sections: [
      {
        heading: 'Get the exact name',
        paragraphs: [
          'Different judges can share a surname. A search for chandrachud returns D.Y. CHANDRACHUD and Y.V. CHANDRACHUD, each with a count. Use the full name from this list in the next step.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judges?q=chandrachud"',
      },
      {
        heading: 'List the cases',
        paragraphs: [
          'bench matches the names in coram, which holds the full bench where the source gives it, and in author_judge. Add from and to for a date window.',
          'author_judge is empty in some records. Do not treat an empty value as an unsigned judgment.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judgments?bench=Y.V.%20CHANDRACHUD&limit=5"',
      },
    ],
  },
  {
    id: 'finding-supreme-court-judgments-in-indian-languages',
    shortTitle: 'Judgment Languages',
    title: 'Finding Supreme Court Judgments Available in Indian Languages',
    date: '2026-12-06',
    readTime: '3 min read',
    summary: 'Filter judgments by translation with language=HIN, KAN, TAM and other codes, and read available_languages on each record.',
    sections: [
      {
        heading: 'Filter by language',
        paragraphs: [
          'available_languages lists the languages the source has for a judgment. Send one code at a time, such as language=HIN for Hindi or language=KAN for Kannada. An unknown code returns HTTP 404 with the valid codes.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judgments?language=KAN&year=2024&limit=5"',
      },
      {
        heading: 'What the PDF link opens',
        paragraphs: [
          'source_url opens the English PDF. For a translation, search for the case on the official portal given in official_portal_url, using the neutral citation in case_id.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judgments/1973INSC91"',
        responseSnippet: {
          success: true,
          data: {
            nc_display: '1973INSC91',
            case_id: '1973 INSC 91',
            available_languages: ['ENG', 'HIN', 'MAR', 'PUN'],
          },
        },
      },
    ],
  },
  {
    id: 'indian-kanoon-api-free-alternative',
    shortTitle: 'Indian Kanoon API Alternative',
    title: 'Indian Kanoon API vs a Free Supreme Court Judgments API',
    seoTitle: 'Indian Kanoon API: Is It Free? A Keyless Alternative',
    date: '2026-12-12',
    readTime: '4 min read',
    summary: `How Indian Kanoon API pricing and tokens work versus this free, keyless API covering ${COUNTS.judgments} Supreme Court metadata records (${COUNTS.first_year}–${COUNTS.last_year}).`,
    sections: [
      {
        heading: 'How Indian Kanoon API access and pricing work',
        paragraphs: [
          'According to Indian Kanoon\'s official API documentation (https://api.indiankanoon.org/documentation/, checked 12/12/2026), api.indiankanoon.org requires an account and authentication via either a profile API token or RSA public-key request signing.',
          'The service uses pre-paid per-request pricing: Rs 0.50 per search or original court copy, Rs 0.20 per full document, Rs 0.05 per fragment, and Rs 0.02 per metainfo call, with Rs 500 free trial credit at signup and optional Rs 10,000/month non-commercial grants upon manual approval.',
        ],
      },
      {
        heading: 'What this free, keyless Supreme Court API covers (and omits)',
        paragraphs: [
          `If you only need Supreme Court of India metadata and official PDF links, this API serves ${COUNTS.judgments} judgments across ${COUNTS.years} years (${COUNTS.first_year}–${COUNTS.last_year}) and ${COUNTS.judges} bench judges with zero authentication and CORS enabled.`,
          'Be clear on scope: unlike Indian Kanoon, this API does NOT include High Courts or tribunals, full HTML judgment body search, or live pending case status. It exposes case titles, neutral citations, bench/coram judges, available languages, and links to official eCourts / AWS Open Data PDFs.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judgments?q=bharat&limit=5"',
      },
      {
        heading: 'Choosing between the two',
        paragraphs: [
          'Choose Indian Kanoon API when you need full-text snippet search, statutory cross-references, or High Court and tribunal coverage. Choose GET /v1/judgments here when you need a free, keyless endpoint for Supreme Court case lookup by party name, neutral citation, year, date range, bench, or language.',
        ],
        code: 'curl -s "https://india-supreme-court-judgments-api.vercel.app/v1/judgments?year=2024&language=ENG&limit=5"',
      },
    ],
  },
];
