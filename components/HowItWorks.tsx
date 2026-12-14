'use client';

import { motion } from 'framer-motion';
import { Camera, MessageCircle, ShoppingBag } from 'lucide-react';

const STEPS = [
  {
    icon: Camera,
    title: 'Snap & list',
    body: 'Take a few photos, name your price, and your listing is up in under a minute.',
  },
  {
    icon: MessageCircle,
    title: 'Chat with neighbors',
    body: 'Buyers message you directly. No spam, no haggling bots — just real people nearby.',
  },
  {
    icon: ShoppingBag,
    title: 'Meet up & done',
    body: 'Pick a coffee shop, a porch, a parking lot. Hand it over, get paid, move on.',
  },
];

export function HowItWorks() {
  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 py-20">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">How it works</div>
        <h2 className="font-display font-bold text-3xl md:text-5xl mt-2">Three steps. That's the whole thing.</h2>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {STEPS.map((step, i) => (
          <motion.div
            key={step.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.1 }}
            className="relative bg-white rounded-3xl p-8 card-shadow hover:card-shadow-lg transition-all"
          >
            <div className="absolute -top-4 -left-4 w-10 h-10 rounded-2xl bg-grad-brand text-white grid place-items-center font-display font-bold shadow-lg">
              {i + 1}
            </div>
            <div className="w-14 h-14 rounded-2xl bg-brand-50 grid place-items-center text-brand-600 mb-5">
              <step.icon size={26} />
            </div>
            <h3 className="font-display font-bold text-xl mb-2">{step.title}</h3>
            <p className="text-ink-600">{step.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
