import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

/** Application metadata for SEO and browser tab display. */
export const metadata: Metadata = {
  title: 'Underpass - Smart Barrier Management',
  description: 'Smart underpass barrier monitoring & control system',
};

/**
 * Root layout that sets up Inter font, global CSS, hydration-safe HTML, and wraps children with Providers.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
