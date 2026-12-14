'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { ListingCard } from '@/components/ListingCard';
import type { ListingWithSeller } from '@/lib/types';

export default function FavoritesPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<ListingWithSeller[]>([]);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch('/api/favorites')
      .then((r) => r.json())
      .then((d) => setItems(d.listings || []))
      .finally(() => setBusy(false));
  }, [user]);

  if (loading) return <div className="p-12 text-center text-ink-500">Loading…</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        <Heart size={32} className="mx-auto text-brand-500" />
        <div className="font-display font-bold text-2xl mt-3">Save what you love</div>
        <p className="text-ink-600 mt-2">Sign in to keep a list of items you're watching.</p>
        <Link href="/auth" className="btn-brand inline-block px-6 py-3 mt-4">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-8 pb-20">
      <h1 className="font-display font-bold text-3xl md:text-4xl">Saved listings</h1>
      <p className="text-ink-600 mt-2">{items.length} {items.length === 1 ? 'item' : 'items'}</p>

      {busy ? (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] rounded-2xl skeleton" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-12 text-center bg-white rounded-3xl card-shadow py-16">
          <Heart className="mx-auto text-ink-300" size={32} />
          <div className="mt-3 font-display font-bold text-xl">Nothing saved yet</div>
          <p className="text-ink-500 mt-1">Tap the heart on any listing to save it.</p>
          <Link href="/browse" className="btn-brand inline-block px-5 py-2.5 mt-5">Browse listings</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {items.map((l, i) => <ListingCard key={l.id} listing={l} index={i} />)}
        </div>
      )}
    </div>
  );
}
