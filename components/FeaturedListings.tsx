'use client';

import { ListingCard } from './ListingCard';
import type { ListingWithSeller } from '@/lib/types';
import Link from 'next/link';
import { motion } from 'framer-motion';

export function FeaturedListings({ listings }: { listings: ListingWithSeller[] }) {
  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">Featured</div>
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="font-display font-bold text-3xl md:text-4xl mt-1"
          >
            What people are loving right now
          </motion.h2>
        </div>
        <Link href="/browse" className="hidden md:inline-flex text-sm font-medium text-ink-700 hover:text-brand-600">
          View all →
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {listings.map((l, i) => (
          <ListingCard key={l.id} listing={l} index={i} />
        ))}
      </div>
    </section>
  );
}
