'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Heart, ImageOff, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import type { ListingWithSeller } from '@/lib/types';
import { formatPrice, timeAgo } from '@/lib/utils';
import { useAuth } from './AuthProvider';
import { SafeImage } from './SafeImage';

export function ListingCard({
  listing,
  index = 0,
}: {
  listing: ListingWithSeller;
  index?: number;
}) {
  const { user } = useAuth();
  const [favorited, setFavorited] = useState(!!listing.is_favorited);
  const [busy, setBusy] = useState(false);

  // Sync local state if the parent re-fetches and passes a new is_favorited.
  // Without this, navigating between pages can leave the heart stale.
  useEffect(() => {
    setFavorited(!!listing.is_favorited);
  }, [listing.id, listing.is_favorited]);

  async function toggleFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user || busy) return;
    setBusy(true);
    const next = !favorited;
    setFavorited(next);
    try {
      if (next) {
        await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ listing_id: listing.id }),
        });
      } else {
        await fetch(`/api/favorites?listing_id=${listing.id}`, { method: 'DELETE' });
      }
    } catch {
      setFavorited(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.4), ease: 'easeOut' }}
      whileHover={{ y: -4 }}
    >
      <Link
        href={`/listings/${listing.id}`}
        className="group block bg-white rounded-2xl card-shadow hover:card-shadow-lg overflow-hidden transition-all"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-ink-100 via-ink-50 to-brand-50">
          <div className="absolute inset-0 grid place-items-center text-ink-300">
            <ImageOff size={28} strokeWidth={1.5} />
          </div>
          <SafeImage
            src={listing.images[0]}
            alt={listing.title}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <button
            type="button"
            onClick={toggleFavorite}
            className={clsx(
              'absolute top-3 right-3 w-9 h-9 rounded-full grid place-items-center transition-all',
              favorited
                ? 'bg-brand-500 text-white shadow-lg scale-105'
                : 'bg-white/90 text-ink-700 hover:bg-white hover:scale-105',
            )}
            aria-label="Save listing"
          >
            <Heart size={16} fill={favorited ? 'currentColor' : 'none'} />
          </button>
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-xs font-medium backdrop-blur-md flex items-center gap-1">
            <MapPin size={11} /> {listing.city}
          </div>
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold text-ink-900 line-clamp-2 group-hover:text-brand-600 transition-colors">
              {listing.title}
            </h3>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <div className="text-xl font-display font-bold text-ink-950">
              {formatPrice(listing.price_cents, listing.currency)}
            </div>
            <div className="text-xs text-ink-500">{timeAgo(listing.created_at)}</div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
