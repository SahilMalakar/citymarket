'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Filter, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { ListingCard } from '@/components/ListingCard';
import { CATEGORIES, CITIES } from '@/lib/constants';
import type { ListingWithSeller } from '@/lib/types';

type SortKey = 'recent' | 'popular' | 'price_asc' | 'price_desc';

export default function BrowsePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-ink-500">Loading…</div>}>
      <BrowseInner />
    </Suspense>
  );
}

function BrowseInner() {
  const router = useRouter();
  const params = useSearchParams();

  const initialQ = params.get('q') || '';
  const initialCity = params.get('city') || '';
  const initialCat = params.get('category') || '';

  const [q, setQ] = useState(initialQ);
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState(initialCat);
  const [sort, setSort] = useState<SortKey>('recent');
  const [listings, setListings] = useState<ListingWithSeller[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const url = useMemo(() => {
    if (q) {
      const sp = new URLSearchParams();
      sp.set('q', q);
      if (city) sp.set('city', city);
      return `/api/search?${sp.toString()}`;
    }
    const sp = new URLSearchParams();
    if (city) sp.set('city', city);
    if (category) sp.set('category', category);
    sp.set('sort', sort);
    sp.set('limit', '48');
    return `/api/listings?${sp.toString()}`;
  }, [q, city, category, sort]);

  useEffect(() => {
    setLoading(true);
    let cancelled = false;
    fetch(url, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setListings(data.listings || []);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [url]);

  useEffect(() => {
    const sp = new URLSearchParams();
    if (q) sp.set('q', q);
    if (city) sp.set('city', city);
    if (category) sp.set('category', category);
    const qs = sp.toString();
    router.replace(qs ? `/browse?${qs}` : '/browse', { scroll: false });
  }, [q, city, category, router]);

  function clearAll() {
    setQ(''); setCity(''); setCategory(''); setSort('recent');
  }

  const activeFilters = [city && `city:${city}`, category && `cat:${category}`, q && `"${q}"`].filter(Boolean).length;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-8 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="font-display font-bold text-3xl md:text-4xl">Browse</h1>
          <div className="text-sm text-ink-500 mt-1">
            {loading ? 'Loading…' : `${listings.length} ${listings.length === 1 ? 'listing' : 'listings'}`}
          </div>
        </div>
        <button
          className="md:hidden inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white card-shadow text-sm font-medium"
          onClick={() => setShowFilters(true)}
        >
          <SlidersHorizontal size={16} /> Filters{activeFilters ? ` (${activeFilters})` : ''}
        </button>
      </motion.div>

      <div className="grid md:grid-cols-[280px_1fr] gap-8">
        <aside className="hidden md:block sticky top-20 self-start">
          <Filters
            q={q} setQ={setQ}
            city={city} setCity={setCity}
            category={category} setCategory={setCategory}
            sort={sort} setSort={setSort}
            clearAll={clearAll}
          />
        </aside>

        <div>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-2xl overflow-hidden bg-white card-shadow">
                  <div className="aspect-[4/3] skeleton" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 skeleton rounded" />
                    <div className="h-4 w-1/2 skeleton rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-20 rounded-2xl bg-white card-shadow">
              <div className="text-5xl mb-3">🔎</div>
              <div className="font-semibold text-lg">No matches</div>
              <div className="text-ink-500 text-sm mt-1">Try a different search or clear your filters.</div>
              <button onClick={clearAll} className="mt-4 px-4 py-2 rounded-full bg-ink-900 text-white text-sm">Clear filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {listings.map((l, i) => (
                <ListingCard key={l.id} listing={l} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 md:hidden"
          >
            <div className="absolute inset-0 bg-black/40" onClick={() => setShowFilters(false)} />
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="absolute bottom-0 inset-x-0 bg-white rounded-t-3xl p-5 max-h-[90vh] overflow-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="font-display font-bold text-xl">Filters</div>
                <button onClick={() => setShowFilters(false)} className="p-2 rounded-full hover:bg-ink-100"><X size={18} /></button>
              </div>
              <Filters
                q={q} setQ={setQ}
                city={city} setCity={setCity}
                category={category} setCategory={setCategory}
                sort={sort} setSort={setSort}
                clearAll={clearAll}
              />
              <button
                onClick={() => setShowFilters(false)}
                className="btn-brand w-full py-3 mt-6"
              >
                Show {listings.length} results
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Filters({
  q, setQ, city, setCity, category, setCategory, sort, setSort, clearAll,
}: {
  q: string; setQ: (s: string) => void;
  city: string; setCity: (s: string) => void;
  category: string; setCategory: (s: string) => void;
  sort: SortKey; setSort: (s: SortKey) => void;
  clearAll: () => void;
}) {
  return (
    <div className="space-y-5 bg-white p-5 rounded-2xl card-shadow">
      <div>
        <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Search size={12} /> Keyword</div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="MacBook, sofa…" className="input-clean text-sm" />
      </div>
      <div>
        <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><MapPin size={12} /> City</div>
        <select value={city} onChange={(e) => setCity(e.target.value)} className="input-clean text-sm">
          <option value="">Any city</option>
          {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Filter size={12} /> Category</div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory('')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
              !category ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'
            }`}
          >All</button>
          {CATEGORIES.map((c) => (
            <button
              key={c.slug}
              onClick={() => setCategory(c.slug)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                category === c.slug ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'
              }`}
            >{c.label}</button>
          ))}
        </div>
      </div>
      <div>
        <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Sort</div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="input-clean text-sm"
        >
          <option value="recent">Newest first</option>
          <option value="popular">Most viewed</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>
      <button onClick={clearAll} className="text-xs text-ink-500 hover:text-brand-600">Clear all</button>
    </div>
  );
}
