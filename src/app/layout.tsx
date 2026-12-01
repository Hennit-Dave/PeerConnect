import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';

import { Providers } from '@/components/providers';
import '@/styles/globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PeerConnect',
  description: 'Peer-to-peer academic tutoring for college students',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PeerConnect',
  },
};

export const viewport: Viewport = {
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} h-full antialiased`}>
      <head>
        <meta name="color-scheme" content="light" />
      </head>
      <body className="min-h-full bg-background font-sans text-on-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
