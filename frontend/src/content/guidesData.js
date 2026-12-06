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
];
