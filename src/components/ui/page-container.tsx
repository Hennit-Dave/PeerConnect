import type { ReactNode } from 'react';

type PageContainerProps = {
  children: ReactNode;
};

/** Reading width and padding only. The signed-in shell owns the page's `<main>`. */
export function PageContainer({ children }: PageContainerProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:py-12">
      {children}
    </div>
  );
}
