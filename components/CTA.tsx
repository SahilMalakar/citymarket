'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export function CTA() {
  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl p-10 md:p-16 bg-grad-brand text-white"
      >
        <div className="absolute -right-20 -bottom-20 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 -top-10 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative max-w-2xl">
          <h2 className="font-display font-bold text-3xl md:text-5xl leading-tight">
            Got something gathering dust? Turn it into rent money.
          </h2>
          <p className="mt-4 text-white/90 text-lg">
            Listing is free. Most things sell within a week. Try it now.
          </p>
          <Link
            href="/sell"
            className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-brand-600 font-semibold hover:bg-ink-50 transition-colors"
          >
            List your first item <ArrowRight size={18} />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
