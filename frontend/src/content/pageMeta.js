import { COUNTS } from '../generated/counts.js';
import { GUIDES } from './guidesData.js';

export const PAGE_META = {
  home: {
    title: `Supreme Court of India Judgments API — Free, ${COUNTS.first_year}–${COUNTS.last_year}`,
    description:
      `Free, keyless API for Supreme Court of India judgments from ${COUNTS.first_year} to ${COUNTS.last_year}: search by party name, year, bench, judge and language, with official PDF links.`,
  },
  judgmentSearch: {
    title: 'Supreme Court Judgment Search — By Party Name or Year',
    description:
      'Search Supreme Court of India judgments by party name, words, year or date range, and open the official PDF. Free, no sign-up.',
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
  if (pathname === '/judgment-search') return PAGE_META.judgmentSearch;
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
        title: guide.seoTitle || `${guide.shortTitle} | India Supreme Court Judgments API`,
        description: guide.summary,
        guide,
      };
    }
  }
  return PAGE_META.notFound;
}
