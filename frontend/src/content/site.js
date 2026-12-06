import { COUNTS } from '../generated/counts.js';
export const DEFAULT_SITE_URL = 'https://india-supreme-court-judgments-api.vercel.app';

export const SITE_NAME = 'India Supreme Court Judgments API';
export const SITE_SHORT = 'SC Judgments';
export const SITE_TAGLINE = `${COUNTS.judgments} Supreme Court Judgment Records (${COUNTS.first_year}–${COUNTS.last_year})`;
export const DISPLAY_UPDATED = '6 December 2026';

export const ATTRIBUTION = 'Data: Indian Supreme Court Judgments (Dattam Labs, AWS Open Data, CC-BY-4.0), from eCourts.';

export const NAV_LINKS = [
  { to: '/', label: 'Judgments' },
  { to: '/docs', label: 'API Docs' },
  { to: '/playground', label: 'Playground' },
  { to: '/guides', label: 'Guides' },
  { to: '/status', label: 'Status' },
  { to: '/about', label: 'About' },
];
