import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AuthProvider } from '@/components/AuthProvider';
import { ChatProvider } from '@/components/ChatProvider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: 'CityMarket — buy & sell locally',
  description: 'A modern marketplace for the things in your city. Browse, list, and message — beautifully.',
  metadataBase: new URL('http://localhost:3000'),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable}`}>
      <body className="font-sans">
        <AuthProvider>
          <ChatProvider>
            <Navbar />
            <main className="min-h-[calc(100vh-180px)]">{children}</main>
            <Footer />
          </ChatProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
