'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import * as Icons from 'lucide-react';
import type { Category } from '@/lib/types';

export function CategoryGrid({ categories }: { categories: Category[] }) {
  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">Browse</div>
          <h2 className="font-display font-bold text-3xl md:text-4xl mt-1">Shop by category</h2>
        </div>
        <Link href="/browse" className="hidden md:inline-flex text-sm font-medium text-ink-700 hover:text-brand-600">
          See everything →
        </Link>
      </div>
      <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
        {categories.map((c, i) => {
          const Icon = (Icons as any)[c.icon] || Icons.Package;
          return (
            <motion.div
              key={c.slug}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
            >
              <Link
                href={`/browse?category=${c.slug}`}
                className="group flex flex-col items-center gap-2 p-4 rounded-2xl bg-white card-shadow hover:card-shadow-lg hover:-translate-y-1 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-brand-50 grid place-items-center text-brand-600 group-hover:bg-grad-brand group-hover:text-white transition-all">
                  <Icon size={22} />
                </div>
                <div className="text-xs font-medium text-center text-ink-800">{c.label}</div>
                {typeof c.count === 'number' && (
                  <div className="text-[10px] text-ink-500">{c.count} items</div>
                )}
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
