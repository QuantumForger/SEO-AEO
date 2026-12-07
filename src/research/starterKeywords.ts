/**
 * The 36 starter keywords from build step 1 (src/data/mock/seed.ts).
 * Only the keyword text is imported. Their mock volumes, ranks and page
 * assignments are NOT copied, because those were illustrative, not measured.
 */
import { KEYWORDS } from '../data/mock/seed';
import type { NewKeyword } from './types';

export const STARTER_KEYWORDS: string[] = KEYWORDS.map((k) => k.keyword);

export const starterRows = (): NewKeyword[] =>
  STARTER_KEYWORDS.map((keyword) => ({ keyword, target_page_id: null, source: 'starter_list' }));
