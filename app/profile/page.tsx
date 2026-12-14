'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { Edit2, Loader2, LogOut, Package, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { ListingCard } from '@/components/ListingCard';
import { SafeImage } from '@/components/SafeImage';
import type { ListingWithSeller } from '@/lib/types';

export default function ProfilePage() {
  const { user, loading, logout, refresh } = useAuth();
  const [listings, setListings] = useState<ListingWithSeller[]>([]);
  const [favorites, setFavorites] = useState<ListingWithSeller[]>([]);
  const [tab, setTab] = useState<'listings' | 'saved'>('listings');
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [pendingDelete, setPendingDelete] = useState<ListingWithSeller | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/listings/${pendingDelete.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to delete');
      setListings((prev) => prev.filter((l) => l.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err) {
      setDeleteError((err as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    if (user) {
      setBio(user.bio || '');
      setCity(user.city || '');
      fetch(`/api/users/${user.id}`).then((r) => r.json()).then((d) => setListings(d.listings || []));
      fetch('/api/favorites').then((r) => r.json()).then((d) => setFavorites(d.listings || []));
    }
  }, [user]);

  if (loading) return <div className="p-12 text-center text-ink-500">Loading…</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        <div className="font-display font-bold text-2xl">You're signed out</div>
        <Link href="/auth" className="btn-brand inline-block px-6 py-3 mt-4">Sign in</Link>
      </div>
    );
  }

  async function saveProfile() {
    await fetch('/api/users/me', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bio, city }),
    });
    await refresh();
    setEditing(false);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-8 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl bg-grad-mesh p-8 md:p-10 mb-8"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-white/60" />
        <div className="relative flex flex-col md:flex-row md:items-end gap-6">
          <div className="relative w-28 h-28 rounded-full bg-ink-200 ring-4 ring-white shadow-lg overflow-hidden shrink-0">
            <SafeImage src={user.avatar_url || undefined} alt={user.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1">
            <h1 className="font-display font-bold text-3xl md:text-4xl">{user.name}</h1>
            <div className="text-ink-700 mt-1">{user.email}</div>
            {editing ? (
              <div className="mt-3 space-y-2">
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="input-clean text-sm"
                />
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Bio"
                  rows={2}
                  className="input-clean text-sm resize-none"
                />
                <div className="flex gap-2">
                  <button onClick={saveProfile} className="btn-brand px-4 py-2 text-sm">Save</button>
                  <button onClick={() => setEditing(false)} className="px-4 py-2 text-sm rounded-full border border-ink-200">Cancel</button>
                </div>
              </div>
            ) : (
              <>
                {user.city && <div className="text-sm text-ink-600 mt-1">📍 {user.city}</div>}
                {user.bio && <p className="text-ink-700 mt-2 max-w-xl">{user.bio}</p>}
              </>
            )}
          </div>
          <div className="flex gap-2">
            {!editing && (
              <button onClick={() => setEditing(true)} className="px-4 py-2 rounded-full bg-white border border-ink-200 text-sm font-medium inline-flex items-center gap-1.5 hover:bg-ink-50">
                <Edit2 size={14} /> Edit
              </button>
            )}
            <button onClick={logout} className="px-4 py-2 rounded-full bg-white border border-ink-200 text-sm font-medium inline-flex items-center gap-1.5 hover:bg-ink-50">
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </div>
      </motion.div>

      <div className="flex items-center gap-2 mb-6">
        {([
          { id: 'listings', label: `Your listings (${listings.length})` },
          { id: 'saved',    label: `Saved (${favorites.length})` },
        ] as const).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${
              tab === t.id ? 'bg-ink-900 text-white' : 'bg-white border border-ink-200 hover:bg-ink-50'
            }`}
          >{t.label}</button>
        ))}
        <div className="flex-1" />
        <Link href="/sell" className="btn-brand inline-flex items-center gap-1.5 px-4 py-2 text-sm">
          <Plus size={14} /> List something
        </Link>
      </div>

      {tab === 'listings' ? (
        listings.length === 0 ? (
          <EmptyState
            icon={<Package />}
            title="No listings yet"
            body="Things you list will show up here."
            cta={<Link href="/sell" className="btn-brand inline-block px-5 py-2.5">List your first item</Link>}
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {listings.map((l, i) => (
              <div key={l.id} className="relative group">
                <ListingCard listing={l} index={i} />
                <button
                  onClick={() => setPendingDelete(l)}
                  title="Delete listing"
                  className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-white/95 text-red-600 grid place-items-center shadow-md opacity-0 group-hover:opacity-100 hover:bg-red-600 hover:text-white transition-all"
                  aria-label={`Delete ${l.title}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )
      ) : favorites.length === 0 ? (
        <EmptyState icon={<Package />} title="Nothing saved" body="Tap the heart on a listing to keep it here." />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {favorites.map((l, i) => <ListingCard key={l.id} listing={l} index={i} />)}
        </div>
      )}

      <AnimatePresence>
        {pendingDelete && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => !deleting && setPendingDelete(null)}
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
                Delete "{pendingDelete.title}"?
              </h3>
              <p className="text-sm text-ink-600 mt-2">
                This permanently removes the listing along with any saved-by markers and conversations about it. This can't be undone.
              </p>
              {deleteError && (
                <div className="mt-3 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">{deleteError}</div>
              )}
              <div className="mt-6 flex gap-2 justify-end">
                <button
                  onClick={() => setPendingDelete(null)}
                  disabled={deleting}
                  className="px-5 py-2.5 rounded-full border border-ink-200 text-sm font-medium hover:bg-ink-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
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

function EmptyState({ icon, title, body, cta }: {
  icon: React.ReactNode; title: string; body: string; cta?: React.ReactNode;
}) {
  return (
    <div className="text-center py-16 bg-white rounded-3xl card-shadow">
      <div className="w-14 h-14 rounded-2xl bg-ink-100 grid place-items-center text-ink-500 mx-auto mb-4">{icon}</div>
      <div className="font-display font-bold text-xl">{title}</div>
      <div className="text-ink-500 text-sm mt-1">{body}</div>
      {cta && <div className="mt-4">{cta}</div>}
    </div>
  );
}
