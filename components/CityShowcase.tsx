'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { SafeImage } from './SafeImage';

const CITY_IMAGES: Record<string, string> = {
  'San Francisco': 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=800&q=70',
  'New York':      'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=800&q=70',
  'Austin':        'https://images.unsplash.com/photo-1531218150217-54595bc2b934?w=800&q=70',
  'Seattle':       'https://images.unsplash.com/photo-1438401171849-74ac270044ee?w=800&q=70',
  'Brooklyn':      'https://images.unsplash.com/photo-1518391846015-55a9cc003b25?w=800&q=70',
  'Los Angeles':   'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=70',
  'Chicago':       'https://images.unsplash.com/photo-1494522855154-9297ac14b55f?w=800&q=70',
  'Portland':      'https://images.unsplash.com/photo-1601661627259-d5e1c5589dca?w=800&q=70',
  'Boston':        'https://images.unsplash.com/photo-1501979376754-401eb43671d3?w=800&q=70',
  'Denver':        'https://images.unsplash.com/photo-1546156929-a4c0ac411f47?w=800&q=70',
};

// Distinct fallback gradient per city so the cards still look intentional
// when the photo doesn't load.
const CITY_GRADIENTS = [
  'from-amber-300 via-rose-400 to-fuchsia-600',
  'from-sky-400 via-indigo-500 to-violet-700',
  'from-emerald-300 via-teal-500 to-cyan-700',
  'from-orange-300 via-red-500 to-rose-700',
  'from-purple-300 via-pink-500 to-rose-600',
  'from-yellow-300 via-orange-500 to-red-600',
  'from-lime-300 via-emerald-500 to-teal-700',
  'from-blue-300 via-indigo-500 to-purple-700',
  'from-pink-300 via-fuchsia-500 to-purple-700',
  'from-teal-300 via-cyan-500 to-blue-700',
];

function gradientFor(city: string) {
  let h = 0;
  for (let i = 0; i < city.length; i++) h = (h * 31 + city.charCodeAt(i)) >>> 0;
  return CITY_GRADIENTS[h % CITY_GRADIENTS.length];
}

export function CityShowcase({ cities }: { cities: { name: string; listing_count: number }[] }) {
  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">Local</div>
          <h2 className="font-display font-bold text-3xl md:text-4xl mt-1">Pick your city</h2>
        </div>
        <Link href="/cities" className="hidden md:inline-flex text-sm font-medium text-ink-700 hover:text-brand-600">
          All cities →
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cities.slice(0, 8).map((city, i) => (
          <motion.div
            key={city.name}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
          >
            <Link
              href={`/browse?city=${encodeURIComponent(city.name)}`}
              className={`group relative block aspect-[4/5] rounded-2xl overflow-hidden card-shadow hover:card-shadow-lg transition-all bg-gradient-to-br ${gradientFor(city.name)}`}
            >
              <SafeImage
                src={CITY_IMAGES[city.name]}
                alt={city.name}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                <div className="flex items-center gap-1 text-xs opacity-80">
                  <MapPin size={12} /> {city.listing_count} listings
                </div>
                <div className="font-display font-bold text-xl mt-1">{city.name}</div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
