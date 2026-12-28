'use client';

import type { ReactNode } from 'react';
import { Page } from '@/lib/types';

/**
 * The tabs of a trip. All of them stay in place and slide past each other, so
 * going back to a tab finds it as it was left, scroll position included.
 */
export default function TabPages({ active, pages }: { active: Page; pages: { page: Page; content: ReactNode }[] }) {
  const current = pages.findIndex((p) => p.page === active);

  return (
    <div className="tab-pages">
      {pages.map(({ page, content }, i) => (
        <div key={page} className="tab-page" data-side={i < current ? 'left' : i > current ? 'right' : undefined}>
          {content}
        </div>
      ))}
    </div>
  );
}
