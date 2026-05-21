import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FNB Song Generator - Afrobeat Synthesizer & Anthems',
  description: 'An interactive polyrhythmic Afrobeat step-sequencer and AI lyric generator celebrating Love, Unity, and Democratic Resolve.',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
  openGraph: {
    title: 'FNB Song Generator - Afrobeat Synthesizer',
    description: 'An interactive polyrhythmic Afrobeat step-sequencer and AI lyric generator celebrating Love, Unity, and Democratic Resolve.',
    type: 'website',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-stone-950 text-stone-100">
        {children}
      </body>
    </html>
  );
}
