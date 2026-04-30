// app/layout.tsx
import type { Metadata } from 'next';
import { Providers } from './providers';
import { NavBar } from '@/components/shared/NavBar';
import './globals.css';

export const metadata: Metadata = {
  title: 'ExampleHR — Time Off',
  description: 'Time-off management powered by ExampleHR',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 antialiased">
        <Providers>
          <NavBar />
          <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
