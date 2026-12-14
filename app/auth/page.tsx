'use client';

import { useState, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Lock, Mail, User2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { SafeImage } from '@/components/SafeImage';

function AuthInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { refresh } = useAuth();
  const initialMode = params.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('maya@demo.io');
  const [password, setPassword] = useState('password');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const url = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
    const body = mode === 'signup'
      ? { email, password, name }
      : { email, password };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Auth failed');
      await refresh();
      router.push('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-180px)] grid lg:grid-cols-2">
      <div className="hidden lg:block relative overflow-hidden">
        <div className="absolute inset-0 bg-grad-brand" />
        <div className="absolute inset-0 bg-grad-mesh opacity-50 mix-blend-overlay" />
        <div className="relative h-full flex flex-col justify-between p-12 text-white">
          <Link href="/" className="font-display font-bold text-2xl">CityMarket</Link>
          <div>
            <h2 className="font-display font-bold text-5xl leading-tight">
              The market, made local.
            </h2>
            <p className="mt-4 text-white/80 text-lg max-w-md">
              Join thousands of neighbors trading the things they have for the things they need.
            </p>
            <div className="mt-8 flex -space-x-2">
              {['1','2','3','4'].map((n) => (
                <div key={n} className="relative w-10 h-10 rounded-full ring-2 ring-white bg-white/30 overflow-hidden">
                  <SafeImage
                    src={`https://i.pravatar.cc/100?u=demo${n}`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
              <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur grid place-items-center text-xs font-semibold ring-2 ring-white">+12k</div>
            </div>
          </div>
          <div className="text-xs text-white/60">© CityMarket {new Date().getFullYear()}</div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 md:p-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          <div className="flex bg-ink-100 rounded-full p-1 mb-8">
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-full text-sm font-medium transition relative ${
                  mode === m ? 'text-ink-950' : 'text-ink-500'
                }`}
              >
                {mode === m && (
                  <motion.div layoutId="auth-pill" className="absolute inset-0 bg-white rounded-full card-shadow" />
                )}
                <span className="relative">{m === 'login' ? 'Sign in' : 'Sign up'}</span>
              </button>
            ))}
          </div>

          <h1 className="font-display font-bold text-3xl">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-ink-500 mt-1 text-sm">
            {mode === 'login'
              ? 'Sign in to keep buying and selling.'
              : 'Free, takes 30 seconds. No credit card.'}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <AnimatePresence mode="wait">
              {mode === 'signup' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <Field icon={<User2 size={16} />}>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="bg-transparent w-full outline-none"
                      required
                    />
                  </Field>
                </motion.div>
              )}
            </AnimatePresence>
            <Field icon={<Mail size={16} />}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@neighborhood.com"
                className="bg-transparent w-full outline-none"
                required
              />
            </Field>
            <Field icon={<Lock size={16} />}>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="bg-transparent w-full outline-none"
                required
                minLength={6}
              />
            </Field>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn-brand w-full py-3 inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </button>

            {mode === 'login' && (
              <p className="text-xs text-ink-500 text-center">
                Try the demo: <code className="bg-ink-100 px-1.5 py-0.5 rounded">maya@demo.io</code> / <code className="bg-ink-100 px-1.5 py-0.5 rounded">password</code>
              </p>
            )}
          </form>
        </motion.div>
      </div>
    </div>
  );
}

function Field({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-ink-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-200 border border-transparent focus-within:border-brand-300 transition">
      <span className="text-ink-400">{icon}</span>
      {children}
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-ink-500">Loading…</div>}>
      <AuthInner />
    </Suspense>
  );
}
