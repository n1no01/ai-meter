import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  metadataBase: new URL('https://aimeter.live'),
  title: 'AIMeter — Live AI Speed, Latency & Global Resource Telemetry',
  description:
    'Real-time AI model latency (TTFT), token generation speed (TPS), API cost simulator, and live global AI power & water consumption counters.',
  openGraph: {
    title: 'AIMeter.live — Real-Time AI Infrastructure & Speed Pulse',
    description:
      'Track live LLM speeds, latency spikes, and global AI energy & water consumption in real time.',
    url: 'https://aimeter.live',
    siteName: 'AIMeter',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AIMeter.live — Live AI Speed & Resource Telemetry',
    description: 'Real-time LLM latency benchmarks and global AI power/water footprint.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans bg-zinc-950 text-zinc-100 antialiased`}>
        {children}
      </body>
    </html>
  );
}