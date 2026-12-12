import type { ReactNode } from 'react';

type PageContainerProps = {
  /** For a screen that needs the window, not a reading column: the live call (PRD §9). */
  isWide?: boolean;
  children: ReactNode;
};

const BASE_CLASS = 'mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:py-12';

/*
 * Wider from `md`. From `lg`, where the nav is a sidebar, it is also at least as tall as the
 * window, so a child with `lg:grow` takes the height that is left. Below `md` nothing changes.
 */
const WIDE_CLASS = 'md:max-w-6xl md:gap-4 md:py-6 lg:min-h-dvh';

/** Width and padding only. The signed-in shell owns the page's `<main>`. */
export function PageContainer({ isWide = false, children }: PageContainerProps) {
  return <div className={isWide ? `${BASE_CLASS} ${WIDE_CLASS}` : BASE_CLASS}>{children}</div>;
}
