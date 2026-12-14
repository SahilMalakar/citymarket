import Link from 'next/link';
import { Github, Instagram, Twitter } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-ink-100 bg-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 grid md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-grad-brand grid place-items-center text-white font-bold text-sm">C</div>
            <span className="font-display font-bold text-lg">CityMarket</span>
          </div>
          <p className="text-sm text-ink-500 mt-3 max-w-xs">
            Buy and sell with people in your city. No shipping, no middlemen — just neighbors.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-ink-900 mb-3">Marketplace</h4>
          <ul className="space-y-2 text-sm text-ink-600">
            <li><Link href="/browse" className="hover:text-brand-600">Browse all</Link></li>
            <li><Link href="/cities" className="hover:text-brand-600">By city</Link></li>
            <li><Link href="/sell" className="hover:text-brand-600">Sell something</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-ink-900 mb-3">Account</h4>
          <ul className="space-y-2 text-sm text-ink-600">
            <li><Link href="/profile" className="hover:text-brand-600">Your profile</Link></li>
            <li><Link href="/favorites" className="hover:text-brand-600">Saved items</Link></li>
            <li><Link href="/messages" className="hover:text-brand-600">Messages</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-ink-900 mb-3">Follow</h4>
          <div className="flex gap-3">
            <a className="w-9 h-9 rounded-full bg-ink-100 grid place-items-center hover:bg-brand-100 hover:text-brand-700 transition" href="#"><Twitter size={16} /></a>
            <a className="w-9 h-9 rounded-full bg-ink-100 grid place-items-center hover:bg-brand-100 hover:text-brand-700 transition" href="#"><Instagram size={16} /></a>
            <a className="w-9 h-9 rounded-full bg-ink-100 grid place-items-center hover:bg-brand-100 hover:text-brand-700 transition" href="#"><Github size={16} /></a>
          </div>
        </div>
      </div>
      <div className="border-t border-ink-100">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 flex flex-col md:flex-row gap-2 items-center justify-between text-xs text-ink-500">
          <span>© {new Date().getFullYear()} CityMarket. Built for the demo.</span>
          <span>Made with Next.js, Tailwind, and Framer Motion.</span>
        </div>
      </div>
    </footer>
  );
}
