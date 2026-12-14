'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { AlertCircle, Camera, Check, ChevronRight, ImagePlus, Loader2, X } from 'lucide-react';
import Link from 'next/link';
import { CATEGORIES, CITIES, CONDITIONS } from '@/lib/constants';
import { useAuth } from '@/components/AuthProvider';
import { SafeImage } from '@/components/SafeImage';

export default function SellPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    category: 'electronics',
    condition: 'good',
    city: 'San Francisco',
    images: [] as string[],
  });
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return <div className="max-w-2xl mx-auto p-12 text-center text-ink-500">Loading…</div>;
  }
  if (!user) {
    return (
      <div className="max-w-2xl mx-auto p-12 text-center">
        <div className="font-display font-bold text-3xl">Sign in to sell</div>
        <p className="text-ink-600 mt-3">You need an account to list items. It takes 30 seconds.</p>
        <Link href="/auth?mode=signup" className="btn-brand inline-block px-6 py-3 mt-6">Create account</Link>
      </div>
    );
  }

  const steps = ['Photos', 'Details', 'Price & location', 'Review'];

  // Inputs that must be filled before publishing, paired with the step that
  // owns the field so the review screen can offer a one-click jump-to-fix.
  const issues: Array<{ key: string; label: string; step: number }> = [];
  if (!form.title.trim())       issues.push({ key: 'title',       label: 'a title',       step: 1 });
  if (!form.description.trim()) issues.push({ key: 'description', label: 'a description', step: 1 });
  if (!form.price || parseFloat(form.price) <= 0) {
    issues.push({ key: 'price', label: 'a price', step: 2 });
  }

  function next() { setStep((s) => Math.min(s + 1, steps.length - 1)); }
  function back() { setStep((s) => Math.max(s - 1, 0)); }

  function addImage() {
    const url = imageUrl.trim();
    if (!url) return;
    setForm((f) => ({ ...f, images: [...f.images, url] }));
    setImageUrl('');
  }

  function removeImage(i: number) {
    setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }));
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          price_cents: Math.round(parseFloat(form.price || '0') * 100),
          category: form.category,
          condition: form.condition,
          city: form.city,
          images: form.images,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create listing');
      router.push(`/listings/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 pt-8 pb-20">
      <h1 className="font-display font-bold text-3xl md:text-4xl">List something</h1>
      <p className="text-ink-600 mt-2">Selling takes about a minute. Be honest, be friendly.</p>

      {/* progress */}
      <div className="mt-8 flex items-center gap-2">
        {steps.map((label, i) => (
          <div key={label} className="flex-1">
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full grid place-items-center text-xs font-semibold transition ${
                i < step ? 'bg-grad-brand text-white' :
                i === step ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-500'
              }`}>
                {i < step ? <Check size={14} /> : i + 1}
              </div>
              <div className={`text-xs font-medium ${i === step ? 'text-ink-900' : 'text-ink-500'}`}>{label}</div>
            </div>
            {i < steps.length - 1 && (
              <div className={`h-0.5 mt-3 rounded ${i < step ? 'bg-brand-400' : 'bg-ink-100'}`} />
            )}
          </div>
        ))}
      </div>

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-8 bg-white p-6 md:p-8 rounded-3xl card-shadow"
      >
        {step === 0 && (
          <div>
            <Label>Photos</Label>
            <p className="text-sm text-ink-500 mb-4">Paste image URLs (Unsplash, Imgur, etc.). At least one is recommended.</p>
            <div className="flex gap-2">
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/…"
                className="input-clean text-sm"
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addImage(); } }}
              />
              <button onClick={addImage} className="px-4 py-3 rounded-2xl bg-ink-900 text-white text-sm font-medium inline-flex items-center gap-1">
                <ImagePlus size={16} /> Add
              </button>
            </div>
            {form.images.length > 0 ? (
              <div className="grid grid-cols-3 md:grid-cols-4 gap-3 mt-4">
                {form.images.map((src, i) => (
                  <div key={src + i} className="relative aspect-square rounded-2xl overflow-hidden bg-ink-100 group">
                    <SafeImage src={src} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => removeImage(i)}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition grid place-items-center"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 border-2 border-dashed border-ink-200 rounded-2xl p-10 text-center text-ink-500">
                <Camera className="mx-auto mb-2" />
                <div className="text-sm">No photos yet</div>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder='e.g. "Vintage Pentax K1000 with 50mm lens"'
                className="input-clean"
              />
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={6}
                placeholder="Condition, what's included, why you're selling, pickup details…"
                className="input-clean resize-none"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Category</Label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-clean">
                  {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <Label>Condition</Label>
                <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="input-clean">
                  {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <Label>Price</Label>
              <div className="relative">
                <input
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  className="input-clean pr-16 text-2xl font-display font-bold"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-400 text-sm font-semibold pointer-events-none">
                  USD
                </span>
              </div>
            </div>
            <div>
              <Label>City</Label>
              <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-clean">
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <Label>Looks good?</Label>
            <div className="mt-4 grid md:grid-cols-[200px_1fr] gap-4 p-4 rounded-2xl bg-ink-50">
              <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-ink-100 to-brand-50">
                <SafeImage src={form.images[0]} alt="" className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-ink-500">{form.category} · {form.city}</div>
                <div className="font-display font-bold text-xl mt-1">
                  {form.title.trim() || <span className="text-amber-700 italic font-normal">Missing title</span>}
                </div>
                <div className="font-display font-bold text-2xl text-brand-600 mt-2">
                  {form.price && parseFloat(form.price) > 0
                    ? `$${form.price}`
                    : <span className="text-amber-700 italic font-normal text-base">Missing price</span>}
                </div>
                <p className="text-sm mt-3 line-clamp-3">
                  {form.description.trim()
                    ? <span className="text-ink-700">{form.description}</span>
                    : <span className="text-amber-700 italic">Missing description</span>}
                </p>
              </div>
            </div>

            {issues.length > 0 && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle size={18} className="text-amber-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-amber-900">
                      {issues.length === 1
                        ? `You still need to add ${issues[0].label}.`
                        : `You still need to add ${issues.slice(0, -1).map((i) => i.label).join(', ')} and ${issues[issues.length - 1].label}.`}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {issues.map((issue) => (
                        <button
                          key={issue.key}
                          type="button"
                          onClick={() => setStep(issue.step)}
                          className="text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 transition"
                        >
                          Add {issue.label} →
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {error && <div className="mt-4 text-sm text-red-600 bg-red-50 rounded-xl p-3">{error}</div>}
          </div>
        )}

        <div className="mt-8 flex justify-between">
          <button onClick={back} disabled={step === 0} className="px-5 py-2.5 rounded-full border border-ink-200 text-sm font-medium disabled:opacity-40">
            Back
          </button>
          {step < steps.length - 1 ? (
            <button onClick={next} className="btn-brand inline-flex items-center gap-1.5 px-6 py-2.5">
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={submitting || issues.length > 0}
              title={
                issues.length > 0
                  ? `Add ${issues.map((i) => i.label).join(', ')} before publishing`
                  : undefined
              }
              className="btn-brand inline-flex items-center gap-2 px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? 'Publishing…' : 'Publish listing'}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-ink-900 mb-1.5">{children}</label>;
}
