'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Heart, Menu, MessageCircle, Plus, Search, User2, X } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useChat } from './ChatProvider';
import { SafeImage } from './SafeImage';
import clsx from 'clsx';

const NAV = [
  { href: '/browse',   label: 'Browse' },
  { href: '/cities',   label: 'Cities' },
  { href: '/sell',     label: 'Sell' },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { subscribe } = useChat();
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) { setUnread(0); return; }
    let cancelled = false;
    const refresh = () => {
      fetch('/api/conversations', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => { if (!cancelled) setUnread(d.total_unread || 0); })
        .catch(() => {});
    };
    refresh();
    const unsub = subscribe((msg) => {
      if (msg.type === 'message' && msg.message.to_user === user.id) refresh();
      else if (msg.type === 'read') refresh();
    });
    return () => { cancelled = true; unsub(); };
  }, [user, subscribe]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setOpen(false); }, [path]);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={clsx(
        'sticky top-0 z-50 transition-all',
        scrolled
          ? 'bg-white/85 backdrop-blur-md border-b border-ink-100'
          : 'bg-transparent',
      )}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-xl bg-grad-brand grid place-items-center text-white font-bold text-sm shadow-md group-hover:rotate-12 transition-transform">
            C
          </div>
          <span className="font-display font-bold text-lg tracking-tight">CityMarket</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-2">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + '/');
            return (
              <Link
                key={n.href}
                href={n.href}
                className={clsx(
                  'relative px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  active ? 'text-brand-600' : 'text-ink-700 hover:text-ink-950',
                )}
              >
                {n.label}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute left-3 right-3 -bottom-px h-0.5 bg-brand-500 rounded-full"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        <Link
          href="/browse"
          className="hidden md:flex items-center gap-2 text-sm text-ink-600 hover:text-ink-900 transition-colors"
        >
          <Search size={16} /> Search
        </Link>

        {user ? (
          <div className="hidden md:flex items-center gap-2">
            <Link href="/messages" className="relative p-2 rounded-full hover:bg-ink-100 transition-colors" aria-label="Messages">
              <MessageCircle size={18} />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold grid place-items-center ring-2 ring-white">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </Link>
            <Link href="/favorites" className="p-2 rounded-full hover:bg-ink-100 transition-colors" aria-label="Favorites">
              <Heart size={18} />
            </Link>
            <Link href="/sell" className="btn-brand inline-flex items-center gap-1.5 px-4 py-2 text-sm">
              <Plus size={16} /> List item
            </Link>
            <Link href="/profile" className="ml-1 relative w-9 h-9 rounded-full bg-ink-200 grid place-items-center overflow-hidden ring-2 ring-white shadow-sm hover:ring-brand-200 transition">
              <User2 size={16} className="text-ink-500" />
              <SafeImage
                src={user.avatar_url || undefined}
                alt={user.name}
                className="absolute inset-0 w-full h-full object-cover"
              />
            </Link>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-2">
            <Link href="/auth" className="text-sm font-medium text-ink-700 hover:text-ink-950 px-3 py-2">Sign in</Link>
            <Link href="/auth?mode=signup" className="btn-brand px-4 py-2 text-sm">Get started</Link>
          </div>
        )}

        <button
          className="md:hidden p-2 rounded-lg hover:bg-ink-100"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden bg-white border-t border-ink-100"
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="px-3 py-3 rounded-lg hover:bg-ink-50 font-medium">{n.label}</Link>
              ))}
              <div className="h-px bg-ink-100 my-1" />
              {user ? (
                <>
                  <Link href="/profile" className="px-3 py-3 rounded-lg hover:bg-ink-50">Profile</Link>
                  <Link href="/favorites" className="px-3 py-3 rounded-lg hover:bg-ink-50">Favorites</Link>
                  <Link href="/messages" className="px-3 py-3 rounded-lg hover:bg-ink-50 flex items-center justify-between">
                    <span>Messages</span>
                    {unread > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-500 text-white text-xs font-bold grid place-items-center">{unread}</span>
                    )}
                  </Link>
                  <button onClick={logout} className="text-left px-3 py-3 rounded-lg hover:bg-ink-50 text-brand-600">Sign out</button>
                </>
              ) : (
                <>
                  <Link href="/auth" className="px-3 py-3 rounded-lg hover:bg-ink-50">Sign in</Link>
                  <Link href="/auth?mode=signup" className="px-3 py-3 rounded-lg bg-brand-50 text-brand-700 font-medium">Get started</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
