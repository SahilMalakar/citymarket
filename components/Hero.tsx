'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SafeImage } from './SafeImage';

export function Hero({ cities = [] as string[] }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (city) params.set('city', city);
    router.push(`/browse?${params.toString()}`);
  }

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-grad-mesh opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white" />

      <div className="relative max-w-7xl mx-auto px-4 md:px-6 pt-16 md:pt-28 pb-20 md:pb-32">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/70 backdrop-blur border border-white text-xs font-medium text-brand-700">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
            Now live in 10 cities
          </div>
          <h1 className="mt-5 font-display font-bold text-5xl md:text-7xl tracking-tight text-ink-950 leading-[0.95]">
            The marketplace
            <br />
            for your <span className="bg-grad-brand bg-clip-text text-transparent">city.</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-ink-700 max-w-xl">
            Buy and sell things with people nearby. No shipping labels, no inventory drama — just neighbors trading what they have.
          </p>
        </motion.div>

        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
          className="mt-10 max-w-3xl glass rounded-2xl p-2 flex flex-col md:flex-row items-stretch gap-2 card-shadow-lg"
        >
          <div className="flex items-center gap-2 px-3 flex-1 min-w-0">
            <Search size={18} className="text-ink-500 shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What are you looking for?"
              className="bg-transparent w-full py-3 outline-none text-ink-900 placeholder:text-ink-400"
            />
          </div>
          <div className="hidden md:block w-px bg-ink-200 my-2" />
          <div className="flex items-center gap-2 px-3 md:w-56">
            <MapPin size={18} className="text-ink-500 shrink-0" />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bg-transparent w-full py-3 outline-none text-ink-900"
            >
              <option value="">Any city</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="btn-brand inline-flex items-center justify-center gap-2 px-6 py-3"
          >
            Search <ArrowRight size={16} />
          </button>
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-8 flex flex-wrap items-center gap-3 text-sm text-ink-600"
        >
          <span className="text-ink-500">Popular:</span>
          {['MacBook', 'Vintage furniture', 'Bicycles', 'Plants'].map((tag) => (
            <Link
              key={tag}
              href={`/browse?q=${encodeURIComponent(tag)}`}
              className="px-3 py-1.5 rounded-full bg-white/70 backdrop-blur border border-white hover:bg-white hover:text-ink-950 transition"
            >
              {tag}
            </Link>
          ))}
        </motion.div>
      </div>

      {/* floating decorative cards */}
      <motion.div
        className="hidden lg:block absolute -right-10 top-24 w-72 h-44 rounded-2xl card-shadow-lg overflow-hidden rotate-6 bg-gradient-to-br from-amber-300 to-rose-500"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <SafeImage src="https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=600&q=70" alt="" className="w-full h-full object-cover" />
      </motion.div>
      <motion.div
        className="hidden lg:block absolute right-40 top-72 w-56 h-36 rounded-2xl card-shadow-lg overflow-hidden -rotate-6 bg-gradient-to-br from-sky-300 to-indigo-600"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      >
        <SafeImage src="https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=600&q=70" alt="" className="w-full h-full object-cover" />
      </motion.div>
    </section>
  );
}
