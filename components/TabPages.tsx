'use client';

import { useCallback, useState, type ReactNode, type UIEvent } from 'react';
import { Page } from '@/lib/types';

interface TabPagesProps {
  active: Page;
  pages: { page: Page; content: ReactNode }[];
  onScrolled?: (page: Page, scrolled: boolean) => void;
}

/**
 * The tabs of a trip. All of them stay in place and slide past each other, so
 * going back to a tab finds it as it was left, scroll position included.
 */
export default function TabPages({ active, pages, onScrolled }: TabPagesProps) {
  const current = pages.findIndex((p) => p.page === active);

  return (
    <div className="tab-pages">
      {pages.map(({ page, content }, i) => (
        <div
          key={page}
          className="tab-page"
          data-side={i < current ? 'left' : i > current ? 'right' : undefined}
          onScroll={(e) => onScrolled?.(page, titleIsGone(e))}
        >
          {content}
        </div>
      ))}
    </div>
  );
}

/** The large title at the top of a page has scrolled out of view, as far as the bar is concerned. */
export const titleIsGone = (e: UIEvent) => e.currentTarget.scrollTop > 64;

/** Which tabs are scrolled past their title. Only changes, and draws again, when one crosses that line. */
export function useScrolledTabs() {
  const [scrolled, setScrolled] = useState<Partial<Record<Page, boolean>>>({});
  const onScrolled = useCallback((page: Page, now: boolean) => {
    setScrolled((before) => (!!before[page] === now ? before : { ...before, [page]: now }));
  }, []);
  return { scrolled, onScrolled };
}
