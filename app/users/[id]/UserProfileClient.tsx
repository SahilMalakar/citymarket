'use client';

import { motion } from 'framer-motion';
import { Calendar, MapPin, Package, ShieldCheck } from 'lucide-react';
import { ListingCard } from '@/components/ListingCard';
import { SafeImage } from '@/components/SafeImage';
import type { ListingWithSeller, User } from '@/lib/types';

export function UserProfileClient({
  user, listings,
}: { user: User; listings: ListingWithSeller[] }) {
  const joined = new Date(user.created_at);
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-8 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl bg-grad-mesh p-8 md:p-10 mb-8"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-white/60" />
        <div className="relative flex flex-col md:flex-row md:items-end gap-6">
          <div className="relative w-28 h-28 rounded-full bg-ink-200 ring-4 ring-white shadow-lg overflow-hidden shrink-0">
            <SafeImage src={user.avatar_url || undefined} alt={user.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-bold text-3xl md:text-4xl">{user.name}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-ink-700">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <ShieldCheck size={14} /> Verified
              </span>
              {user.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} /> {user.city}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar size={14} /> Joined {joined.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Package size={14} /> {listings.length} {listings.length === 1 ? 'listing' : 'listings'}
              </span>
            </div>
            {user.bio && <p className="text-ink-700 mt-3 max-w-xl">{user.bio}</p>}
          </div>
        </div>
      </motion.div>

      <h2 className="font-display font-bold text-2xl md:text-3xl mb-6">
        {user.name.split(' ')[0]}'s listings
      </h2>

      {listings.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl card-shadow">
          <Package className="mx-auto text-ink-300" size={32} />
          <div className="mt-3 font-display font-bold text-xl">No active listings</div>
          <p className="text-ink-500 mt-1">{user.name.split(' ')[0]} hasn't posted anything yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {listings.map((l, i) => <ListingCard key={l.id} listing={l} index={i} />)}
        </div>
      )}
    </div>
  );
}
