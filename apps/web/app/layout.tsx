import type { Metadata } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'LLM Ops Monitor',
  description: 'Real-time observability for LLM-powered applications.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}

