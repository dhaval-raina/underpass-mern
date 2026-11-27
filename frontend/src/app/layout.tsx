import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

/** Application metadata for SEO and browser tab display. */
export const metadata: Metadata = {
  title: 'Underpass · Barrier monitoring',
  description: 'Water level monitoring and barrier control for city underpasses',
};

/**
 * Root layout that sets up Geist + Geist Mono fonts, global CSS, hydration-safe HTML, and wraps children with Providers.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geist.variable} ${geistMono.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
