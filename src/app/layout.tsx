import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { Atkinson_Hyperlegible, Instrument_Serif } from 'next/font/google';
import './globals.css';

const display = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const body = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Lumen',
  description: 'A personal archive of people, places, photographs and stories.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const raw = (await cookies()).get('lumen_text')?.value;
  const size = raw === 'large' || raw === 'xlarge' ? raw : 'standard';

  return (
    <html
      lang="en-GB"
      data-text={size}
      className={`${display.variable} ${body.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
