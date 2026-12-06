import { COUNTS } from '../generated/counts.js';
import { GUIDES } from './guidesData.js';

export const PAGE_META = {
  home: {
    title: `India Supreme Court Judgments API | ${COUNTS.first_year}–${COUNTS.last_year} Metadata`,
    description:
      `Keyless REST API indexing ${COUNTS.judgments} Supreme Court of India judgment metadata records (${COUNTS.first_year}–${COUNTS.last_year}) with links to official judgment PDFs.`,
  },
  docs: {
    title: 'API Docs | India Supreme Court Judgments API',
    description:
      'Endpoint reference for filtering judgments by party, year, date range, bench, and language, plus OpenAPI 3.1 spec.',
  },
  playground: {
    title: 'API Playground | India Supreme Court Judgments API',
    description:
      'Interactive browser explorer for searching Indian Supreme Court judgment metadata, years, and bench judges.',
  },
  guides: {
    title: 'Guides | India Supreme Court Judgments API',
    description:
      'Developer guides for looking up neutral citations, bench filters, and date-range judgment queries.',
  },
  status: {
    title: 'Dataset Status | India Supreme Court Judgments API',
    description:
      `Inspect total judgment counts, year span (${COUNTS.first_year}–${COUNTS.last_year}), judge directory size, and live /health status.`,
  },
  about: {
    title: 'About | India Supreme Court Judgments API',
    description:
      'Why the India Supreme Court Judgments API exists: AWS Open Data & eCourts judgment metadata as JSON, who built it, and contact info.',
  },
  notFound: {
    title: 'Page Not Found | India Supreme Court Judgments API',
    description:
      'The requested route was not found on the India Supreme Court Judgments API portal. Browse judgments or docs.',
  },
};

export function metaForPath(pathname) {
  if (pathname === '/') return PAGE_META.home;
  if (pathname === '/docs') return PAGE_META.docs;
  if (pathname === '/playground') return PAGE_META.playground;
  if (pathname === '/guides') return PAGE_META.guides;
  if (pathname === '/status') return PAGE_META.status;
  if (pathname === '/about') return PAGE_META.about;
  if (pathname.startsWith('/guides/')) {
    const slug = pathname.slice('/guides/'.length);
    const guide = GUIDES.find((g) => g.id === slug);
    if (guide) {
      return {
        title: `${guide.shortTitle} | India Supreme Court Judgments API`,
        description: guide.summary,
        guide,
      };
    }
  }
  return PAGE_META.notFound;
}
