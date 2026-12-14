'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useChat } from '@/components/ChatProvider';
import { SafeImage } from '@/components/SafeImage';
import { timeAgo } from '@/lib/utils';

type Conversation = {
  listing_id: string;
  other_user: string;
  last_at: string;
  last_body: string;
  last_from: string;
  unread: number;
  listing_title: string;
  listing_image: string | null;
  other_name: string;
  other_avatar: string | null;
};

export default function MessagesPage() {
  const { user, loading } = useAuth();
  const { subscribe, connected } = useChat();
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [busy, setBusy] = useState(true);

  const fetchConvs = useCallback(async () => {
    const r = await fetch('/api/conversations', { cache: 'no-store' });
    const d = await r.json();
    setConvs(d.conversations || []);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchConvs().finally(() => setBusy(false));
  }, [user, fetchConvs]);

  useEffect(() => {
    return subscribe((msg) => {
      // any of these can change conversation order / unread counts
      if (msg.type === 'message' || msg.type === 'read') {
        fetchConvs();
      }
    });
  }, [subscribe, fetchConvs]);

  if (loading) return <div className="p-12 text-center text-ink-500">Loading…</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        <MessageCircle size={32} className="mx-auto text-brand-500" />
        <div className="font-display font-bold text-2xl mt-3">Sign in to see messages</div>
        <Link href="/auth" className="btn-brand inline-block px-6 py-3 mt-4">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 pt-8 pb-20">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="font-display font-bold text-3xl md:text-4xl">Messages</h1>
        <span
          className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${
            connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
          {connected ? 'Live' : 'Reconnecting…'}
        </span>
      </div>
      <p className="text-ink-600 mt-2">Real-time chat with the people you're buying from and selling to.</p>

      <div className="mt-8 space-y-3">
        {busy ? (
          Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 rounded-2xl skeleton" />)
        ) : convs.length === 0 ? (
          <div className="text-center bg-white rounded-3xl card-shadow py-16">
            <MessageCircle className="mx-auto text-ink-300" size={32} />
            <div className="mt-3 font-display font-bold text-xl">No conversations yet</div>
            <p className="text-ink-500 mt-1">
              When you message a seller or someone messages you, the thread shows up here.
            </p>
            <Link href="/browse" className="btn-brand inline-block px-5 py-2.5 mt-5">Browse listings</Link>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {convs.map((c, i) => (
              <ConversationRow
                key={`${c.listing_id}:${c.other_user}`}
                conv={c}
                index={i}
                userId={user.id}
              />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function ConversationRow({
  conv, index, userId,
}: { conv: Conversation; index: number; userId: string }) {
  const isMine = conv.last_from === userId;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.2) }}
    >
      <Link
        href={`/messages/${conv.listing_id}/${conv.other_user}`}
        className="block bg-white rounded-2xl card-shadow hover:card-shadow-lg p-4 transition-all"
      >
        <div className="flex items-start gap-3">
          <div className="relative w-12 h-12 rounded-full bg-ink-200 overflow-hidden shrink-0">
            <SafeImage
              src={conv.other_avatar || undefined}
              alt={conv.other_name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <div className={`truncate ${conv.unread > 0 ? 'font-bold' : 'font-semibold'}`}>
                {conv.other_name}
              </div>
              <div className="text-xs text-ink-500 shrink-0">{timeAgo(conv.last_at)}</div>
            </div>
            <div className="text-xs text-brand-600 mt-0.5 truncate">re: {conv.listing_title}</div>
            <p className={`text-sm mt-1.5 line-clamp-1 ${conv.unread > 0 ? 'text-ink-900 font-medium' : 'text-ink-600'}`}>
              {isMine && <span className="text-ink-400">You: </span>}
              {conv.last_body}
            </p>
          </div>
          {conv.unread > 0 ? (
            <div className="min-w-6 h-6 px-1.5 rounded-full bg-brand-500 text-white text-xs font-bold grid place-items-center shrink-0">
              {conv.unread}
            </div>
          ) : (
            <div className="w-6 h-6 shrink-0" />
          )}
        </div>
      </Link>
    </motion.div>
  );
}
