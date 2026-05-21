import './globals.css';
import React from 'react';
import { Crimson_Pro } from 'next/font/google';
import { Providers } from '@/components/Providers';
import { Sidebar } from '@/components/Sidebar';
import { spacing } from '@/lib/tokens';

const appFont = Crimson_Pro({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-app',
});

export const metadata = {
  title: 'Mission Control — Boreal',
  description: 'Boreal Ventures internal app',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={appFont.variable}>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body suppressHydrationWarning>
        <Providers>
          <div style={{ display: 'flex', minHeight: '100vh' }}>
            <Sidebar />
            <main
              style={{
                flex: 1,
                padding: spacing[8],
                overflowY: 'auto',
                maxHeight: '100vh',
              }}
            >
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
