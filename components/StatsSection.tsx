'use client';

import { motion, useInView, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect, useRef } from 'react';

function Counter({ to, label, suffix = '' }: { to: number; label: string; suffix?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.floor(v).toLocaleString());

  useEffect(() => {
    if (!inView) return;
    const controls = animate(mv, to, { duration: 1.2, ease: 'easeOut' });
    return () => controls.stop();
  }, [inView, to, mv]);

  return (
    <div ref={ref} className="text-center">
      <div className="font-display font-bold text-4xl md:text-5xl bg-grad-brand bg-clip-text text-transparent">
        <motion.span>{rounded}</motion.span>{suffix}
      </div>
      <div className="text-sm text-ink-600 mt-2">{label}</div>
    </div>
  );
}

export function StatsSection({
  listings, users, cities, sold,
}: { listings: number; users: number; cities: number; sold: number }) {
  return (
    <section className="relative py-20 overflow-hidden">
      <div className="absolute inset-0 bg-ink-950" />
      <div className="absolute inset-0 opacity-30 bg-grad-mesh mix-blend-overlay" />
      <div className="relative max-w-6xl mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12 text-white"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-300">By the numbers</div>
          <h2 className="font-display font-bold text-3xl md:text-5xl mt-2">A market that moves.</h2>
        </motion.div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-white">
          <Counter to={listings} label="Active listings" />
          <Counter to={users} label="Members" />
          <Counter to={cities} label="Cities" />
          <Counter to={sold} label="Sold so far" />
        </div>
      </div>
    </section>
  );
}
