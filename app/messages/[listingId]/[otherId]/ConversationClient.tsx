'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Send, WifiOff } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useChat } from '@/components/ChatProvider';
import { SafeImage } from '@/components/SafeImage';
import { formatPrice, timeAgo } from '@/lib/utils';
import type { ChatMessage } from '@/lib/ws-protocol';

type ListingMeta = {
  id: string; title: string; images: string[];
  price_cents: number; currency: string; city: string; user_id: string;
};
type OtherMeta = { id: string; name: string; avatar_url: string | null; city: string | null };

export function ConversationClient({
  listingId, otherId,
}: { listingId: string; otherId: string }) {
  const { user, loading } = useAuth();
  const { connected, send, subscribe } = useChat();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [listing, setListing] = useState<ListingMeta | null>(null);
  const [other, setOther] = useState<OtherMeta | null>(null);
  const [draft, setDraft] = useState('');
  const [theyAreTyping, setTheyAreTyping] = useState(false);
  const [theyAreOnline, setTheyAreOnline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingThread, setLoadingThread] = useState(true);
  const [gone, setGone] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = useRef(0);

  // Load thread history
  useEffect(() => {
    if (!user) return;
    setLoadingThread(true);
    setGone(false);
    fetch(`/api/messages/thread?listing=${listingId}&with=${otherId}`, { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 404) {
          // Listing (and therefore the conversation) was deleted.
          setGone(true);
          return null;
        }
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Failed to load thread');
        return d;
      })
      .then((d) => {
        if (!d) return;
        setMessages(d.messages || []);
        setListing(d.listing);
        setOther(d.other);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoadingThread(false));
  }, [user, listingId, otherId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, theyAreTyping]);

  // Mark thread as read whenever it's open and we're connected
  useEffect(() => {
    if (!connected || !user) return;
    send({ type: 'read', listing_id: listingId, other_user: otherId });
  }, [connected, user, send, listingId, otherId]);

  // Subscribe to the other user's presence — server replies with current
  // state immediately and then pushes updates as they connect/disconnect.
  useEffect(() => {
    if (!connected || !user || !otherId) return;
    send({ type: 'subscribe_presence', user_id: otherId });
    return () => {
      send({ type: 'unsubscribe_presence', user_id: otherId });
    };
  }, [connected, user, otherId, send]);

  // React to WS events
  useEffect(() => {
    if (!user) return;
    return subscribe((msg) => {
      if (msg.type === 'message') {
        const m = msg.message;
        const inThisThread =
          m.listing_id === listingId &&
          ((m.from_user === user.id && m.to_user === otherId) ||
            (m.from_user === otherId && m.to_user === user.id));
        if (!inThisThread) return;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        // Clear typing indicator once their message arrives
        if (m.from_user === otherId) {
          setTheyAreTyping(false);
          // Send read receipt
          send({ type: 'read', listing_id: listingId, other_user: otherId });
        }
      } else if (msg.type === 'typing') {
        if (msg.from_user === otherId && msg.listing_id === listingId) {
          setTheyAreTyping(true);
          if (typingTimer.current) clearTimeout(typingTimer.current);
          typingTimer.current = setTimeout(() => setTheyAreTyping(false), 2500);
        }
      } else if (msg.type === 'read') {
        // The other user opened the thread — could show "Read" indicator,
        // skipped for now since the inbox unread badge already handles it.
      } else if (msg.type === 'presence') {
        if (msg.user_id === otherId) setTheyAreOnline(msg.online);
      } else if (msg.type === 'error') {
        setError(msg.error);
      }
    });
  }, [subscribe, user, listingId, otherId, send]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !user) return;
    const ok = send({ type: 'send', listing_id: listingId, to_user: otherId, body });
    if (!ok) {
      setError("You're offline. Your message wasn't sent — try again in a moment.");
      return;
    }
    setDraft('');
    setError(null);
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    setDraft(e.target.value);
    const now = Date.now();
    if (now - lastTypingSent.current > 1500 && connected) {
      lastTypingSent.current = now;
      send({ type: 'typing', listing_id: listingId, to_user: otherId });
    }
  }

  if (loading) return <div className="p-12 text-center text-ink-500">Loading…</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        <div className="font-display font-bold text-2xl">Sign in to chat</div>
        <Link href="/auth" className="btn-brand inline-block px-6 py-3 mt-4">Sign in</Link>
      </div>
    );
  }
  if (gone) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        <div className="text-5xl mb-3">🗑️</div>
        <div className="font-display font-bold text-2xl">Conversation no longer available</div>
        <p className="text-ink-600 mt-2">
          The listing this thread was about has been removed. Old messages were
          deleted along with it.
        </p>
        <Link href="/messages" className="btn-brand inline-block px-6 py-3 mt-5">
          Back to inbox
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 pt-4 pb-6 flex flex-col h-[calc(100vh-80px)]">
      {/* Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-ink-100">
        <Link href="/messages" aria-label="Back" className="p-2 rounded-full hover:bg-ink-100">
          <ArrowLeft size={18} />
        </Link>
        <div className="relative w-11 h-11 rounded-full bg-ink-200 overflow-hidden shrink-0">
          <SafeImage src={other?.avatar_url || undefined} alt={other?.name || ''} className="w-full h-full object-cover" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold truncate">{other?.name || 'Loading…'}</span>
            {connected && theyAreOnline && (
              <span className="relative flex shrink-0" title={`${other?.name?.split(' ')[0] || 'They'} is online`}>
                <span className="absolute inline-flex w-2 h-2 rounded-full bg-emerald-500 opacity-75 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
              </span>
            )}
          </div>
          {listing && (
            <Link
              href={`/listings/${listing.id}`}
              className="text-xs text-brand-600 hover:underline truncate flex items-center gap-1.5"
            >
              <span className="truncate">{listing.title}</span>
              <span className="text-ink-400">·</span>
              <span>{formatPrice(listing.price_cents, listing.currency)}</span>
            </Link>
          )}
        </div>
        {connected ? (
          <span
            className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full ${
              theyAreOnline
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-ink-100 text-ink-600'
            }`}
            title={theyAreOnline ? 'Currently online' : 'Currently offline'}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${theyAreOnline ? 'bg-emerald-500' : 'bg-ink-400'}`} />
            {theyAreOnline ? 'Online' : 'Offline'}
          </span>
        ) : (
          <span
            className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700"
            title="Reconnecting your connection"
          >
            <WifiOff size={11} />
            Reconnecting
          </span>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-5 space-y-2.5">
        {loadingThread ? (
          <div className="text-center text-ink-400 mt-8">Loading messages…</div>
        ) : messages.length === 0 ? (
          <div className="text-center text-ink-500 mt-12">
            <div className="text-4xl">👋</div>
            <div className="mt-2">No messages yet. Say hi to {other?.name?.split(' ')[0] || 'them'}!</div>
          </div>
        ) : (
          messages.map((m, i) => {
            const mine = m.from_user === user.id;
            const prev = messages[i - 1];
            const next = messages[i + 1];
            const sameAsPrev = prev && prev.from_user === m.from_user;
            const sameAsNext = next && next.from_user === m.from_user;
            const showAvatar = !mine && !sameAsNext;
            const showTime = !sameAsNext ||
              (next && new Date(next.created_at).getTime() - new Date(m.created_at).getTime() > 60_000);
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'} ${sameAsPrev ? 'mt-0.5' : 'mt-2'}`}
              >
                {!mine && (
                  <div className={`w-7 h-7 rounded-full bg-ink-200 overflow-hidden shrink-0 ${showAvatar ? '' : 'invisible'}`}>
                    {showAvatar && (
                      <SafeImage src={other?.avatar_url || undefined} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                )}
                <div className="flex flex-col max-w-[78%]">
                  <div
                    className={`px-4 py-2.5 text-sm whitespace-pre-wrap break-words ${
                      mine
                        ? 'bg-grad-brand text-white rounded-2xl rounded-br-md'
                        : 'bg-ink-100 text-ink-900 rounded-2xl rounded-bl-md'
                    }`}
                  >
                    {m.body}
                  </div>
                  {showTime && (
                    <div className={`text-[10px] text-ink-400 mt-1 ${mine ? 'text-right pr-1' : 'pl-1'}`}>
                      {timeAgo(m.created_at)}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
        <AnimatePresence>
          {theyAreTyping && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-end gap-2"
            >
              <div className="w-7 h-7 rounded-full bg-ink-200 overflow-hidden shrink-0">
                <SafeImage src={other?.avatar_url || undefined} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-ink-100">
                <div className="flex gap-1">
                  <span className="block w-1.5 h-1.5 rounded-full bg-ink-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="block w-1.5 h-1.5 rounded-full bg-ink-400 animate-bounce" style={{ animationDelay: '120ms' }} />
                  <span className="block w-1.5 h-1.5 rounded-full bg-ink-400 animate-bounce" style={{ animationDelay: '240ms' }} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <div className="mb-2 text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="pt-3 border-t border-ink-100 flex gap-2">
        <input
          value={draft}
          onChange={onChange}
          placeholder={connected ? 'Type a message…' : 'Reconnecting…'}
          className="input-clean flex-1"
          autoFocus
        />
        <button
          type="submit"
          disabled={!draft.trim() || !connected}
          className="btn-brand px-5 inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Send size={16} />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
