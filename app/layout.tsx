import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('http://localhost:3000'),
  title: '小曾管家 · 家庭库存地图',
  description: '快速知道家里有什么、还有多少、放在哪里。',
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    title: '小曾管家 · 家庭库存地图',
    description: '快速知道家里有什么、还有多少、放在哪里。',
    images: [
      { url: '/og.png', width: 1200, height: 630, alt: '小曾管家家庭库存地图' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '小曾管家 · 家庭库存地图',
    description: '快速知道家里有什么、还有多少、放在哪里。',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
