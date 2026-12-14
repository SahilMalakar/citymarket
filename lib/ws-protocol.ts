export interface ChatMessage {
  id: string;
  listing_id: string;
  from_user: string;
  to_user: string;
  body: string;
  read: boolean;
  created_at: string;
  // enriched on broadcast
  listing_title?: string;
  from_name?: string;
  from_avatar?: string | null;
}

export type WSClientMessage =
  | { type: 'send'; listing_id: string; to_user: string; body: string }
  | { type: 'typing'; listing_id: string; to_user: string }
  | { type: 'read'; listing_id: string; other_user: string }
  | { type: 'subscribe_presence'; user_id: string }
  | { type: 'unsubscribe_presence'; user_id: string }
  | { type: 'ping' };

export type WSServerMessage =
  | { type: 'connected'; userId: string }
  | { type: 'message'; message: ChatMessage }
  | { type: 'typing'; from_user: string; listing_id: string }
  | { type: 'read'; listing_id: string; by_user: string }
  | { type: 'presence'; user_id: string; online: boolean }
  | { type: 'pong' }
  | { type: 'error'; error: string };
