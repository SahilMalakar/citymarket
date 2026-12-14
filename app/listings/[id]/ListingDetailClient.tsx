'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, ImageOff, Loader2, MapPin, MessageCircle, Share2, Eye, ShieldCheck, Tag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import type { ListingWithSeller } from '@/lib/types';
import { formatPrice, timeAgo } from '@/lib/utils';
import { ListingCard } from '@/components/ListingCard';
import { SafeImage } from '@/components/SafeImage';
import { useAuth } from '@/components/AuthProvider';
import { useChat } from '@/components/ChatProvider';

export function ListingDetailClient({
  listing,
  related,
}: {
  listing: ListingWithSeller;
  related: ListingWithSeller[];
}) {
  const { user } = useAuth();
  const { send, connected } = useChat();
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [favorited, setFavorited] = useState(!!listing.is_favorited);
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isOwner = !!user && user.id === listing.user_id;

  async function deleteListing() {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/listings/${listing.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to delete');
      router.push('/profile');
    } catch (err) {
      setDeleting(false);
      setDeleteError((err as Error).message);
    }
  }

  useEffect(() => {
    fetch(`/api/listings/${listing.id}/view`, { method: 'POST' }).catch(() => {});
  }, [listing.id]);

  const images = listing.images;
  const hasImages = images.length > 0;

  async function toggleFav() {
    if (!user) return;
    const next = !favorited;
    setFavorited(next);
    if (next) {
      await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ listing_id: listing.id }),
      });
    } else {
      await fetch(`/api/favorites?listing_id=${listing.id}`, { method: 'DELETE' });
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !msg.trim() || sending) return;
    setSending(true);
    const body = msg.trim();
    let delivered = false;
    if (connected) {
      delivered = send({
        type: 'send',
        listing_id: listing.id,
        to_user: listing.user_id,
        body,
      });
    }
    if (!delivered) {
      // Fallback to REST for users who haven't established a WS yet
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ listing_id: listing.id, body }),
      });
      delivered = res.ok;
    }
    setSending(false);
    if (delivered) {
      setSent(true);
      setMsg('');
      // Drop the user into the live conversation
      setTimeout(() => {
        router.push(`/messages/${listing.id}/${listing.user_id}`);
      }, 500);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-6 pb-20">
      <nav className="text-sm text-ink-500 mb-4">
        <Link href="/browse" className="hover:text-ink-900">Browse</Link>
        <span className="mx-2">/</span>
        <Link href={`/browse?city=${encodeURIComponent(listing.city)}`} className="hover:text-ink-900">{listing.city}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink-700">{listing.title}</span>
      </nav>

      <div className="grid lg:grid-cols-[1fr_400px] gap-8">
        <div>
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-gradient-to-br from-ink-100 via-ink-50 to-brand-50 card-shadow-lg"
          >
            {!hasImages && (
              <div className="absolute inset-0 grid place-items-center text-ink-400">
                <div className="flex flex-col items-center gap-2">
                  <ImageOff size={42} strokeWidth={1.4} />
                  <div className="text-sm">No photos provided</div>
                </div>
              </div>
            )}
            <AnimatePresence mode="wait">
              {hasImages && (
                <motion.div
                  key={images[active]}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="absolute inset-0"
                >
                  <SafeImage
                    src={images[active]}
                    alt={listing.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-thin">
              {images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setActive(i)}
                  className={`relative shrink-0 w-20 h-20 rounded-xl overflow-hidden bg-ink-100 ring-2 transition ${
                    i === active ? 'ring-brand-500' : 'ring-transparent hover:ring-ink-200'
                  }`}
                >
                  <SafeImage src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-8">
            <h1 className="font-display font-bold text-3xl md:text-4xl">{listing.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink-600">
              <span className="inline-flex items-center gap-1"><MapPin size={14} /> {listing.city}</span>
              <span className="inline-flex items-center gap-1"><Eye size={14} /> {listing.views} views</span>
              <span className="inline-flex items-center gap-1"><Tag size={14} /> {listing.category}</span>
              <span>· {timeAgo(listing.created_at)}</span>
            </div>
            <div className="mt-6 prose prose-ink max-w-none">
              <p className="text-ink-700 whitespace-pre-line leading-relaxed">{listing.description}</p>
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-20 self-start space-y-4">
          <div className="bg-white p-6 rounded-3xl card-shadow">
            <div className="flex items-baseline justify-between">
              <div className="font-display font-bold text-4xl">{formatPrice(listing.price_cents, listing.currency)}</div>
              <div className="text-xs text-ink-500 uppercase tracking-wide">{listing.condition.replace('_', ' ')}</div>
            </div>

            <div className="mt-5 flex items-center gap-3 p-3 rounded-2xl bg-ink-50">
              <div className="relative w-12 h-12 rounded-full bg-ink-200 overflow-hidden">
                <SafeImage src={listing.seller_avatar || undefined} alt={listing.seller_name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1">
                <div className="font-semibold">{listing.seller_name}</div>
                <div className="text-xs text-ink-500 inline-flex items-center gap-1">
                  <ShieldCheck size={12} className="text-emerald-600" /> Verified seller
                </div>
              </div>
              <Link href={`/users/${listing.user_id}`} className="text-xs text-brand-600 hover:underline">Profile</Link>
            </div>

            {user && !isOwner ? (
              <form onSubmit={sendMessage} className="mt-5 space-y-3">
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  rows={3}
                  placeholder={`Hi ${listing.seller_name.split(' ')[0]}, is this still available?`}
                  className="input-clean text-sm resize-none"
                />
                <button
                  type="submit"
                  disabled={!msg.trim() || sending}
                  className="btn-brand w-full py-3 inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <MessageCircle size={16} /> {sending ? 'Sending…' : 'Send message'}
                </button>
                <AnimatePresence>
                  {sent && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2 text-center"
                    >
                      Message sent!
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            ) : !user ? (
              <Link href="/auth" className="btn-brand w-full py-3 mt-5 inline-flex items-center justify-center gap-2">
                Sign in to message
              </Link>
            ) : (
              <div className="mt-5 text-sm text-ink-500 text-center">This is your listing.</div>
            )}

            <div className="mt-3 flex gap-2">
              {isOwner ? (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="flex-1 py-2.5 rounded-full border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-sm font-medium inline-flex items-center justify-center gap-2 transition"
                >
                  <Trash2 size={14} /> Delete
                </button>
              ) : (
                <button
                  onClick={toggleFav}
                  disabled={!user}
                  className={`flex-1 py-2.5 rounded-full border text-sm font-medium inline-flex items-center justify-center gap-2 transition ${
                    favorited
                      ? 'bg-brand-50 border-brand-200 text-brand-700'
                      : 'border-ink-200 hover:bg-ink-50'
                  }`}
                >
                  <Heart size={14} fill={favorited ? 'currentColor' : 'none'} />
                  {favorited ? 'Saved' : 'Save'}
                </button>
              )}
              <button
                onClick={() => navigator.clipboard?.writeText(window.location.href)}
                className="flex-1 py-2.5 rounded-full border border-ink-200 hover:bg-ink-50 text-sm font-medium inline-flex items-center justify-center gap-2"
              >
                <Share2 size={14} /> Share
              </button>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl card-shadow text-sm text-ink-600">
            <div className="font-semibold text-ink-900 mb-2">Meet safely</div>
            Meet in a public place, inspect the item, and pay in person.
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display font-bold text-2xl md:text-3xl mb-6">More in {listing.city}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {related.map((l, i) => <ListingCard key={l.id} listing={l} index={i} />)}
          </div>
        </section>
      )}

      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => !deleting && setConfirmDelete(false)}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="relative bg-white rounded-3xl card-shadow-lg p-6 max-w-md w-full"
            >
              <div className="w-12 h-12 rounded-2xl bg-red-100 grid place-items-center text-red-600 mb-4">
                <Trash2 size={22} />
              </div>
              <h3 className="font-display font-bold text-xl">
                Delete "{listing.title}"?
              </h3>
              <p className="text-sm text-ink-600 mt-2">
                This permanently removes the listing along with any saved-by markers and conversations about it. This can't be undone.
              </p>
              {deleteError && (
                <div className="mt-3 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">
                  {deleteError}
                </div>
              )}
              <div className="mt-6 flex gap-2 justify-end">
                <button
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                  className="px-5 py-2.5 rounded-full border border-ink-200 text-sm font-medium hover:bg-ink-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={deleteListing}
                  disabled={deleting}
                  className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {deleting && <Loader2 size={14} className="animate-spin" />}
                  {deleting ? 'Deleting…' : 'Delete listing'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
