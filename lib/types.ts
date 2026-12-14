export type User = {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  city: string | null;
  bio: string | null;
  created_at: string;
};

export type Listing = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  price_cents: number;
  currency: string;
  category: string;
  condition: 'new' | 'like_new' | 'good' | 'fair';
  city: string;
  images: string[];
  views: number;
  status: 'active' | 'sold' | 'archived';
  created_at: string;
};

export type ListingWithSeller = Listing & {
  seller_name: string;
  seller_avatar: string | null;
  favorite_count: number;
  is_favorited: boolean;
};

export type Category = {
  slug: string;
  label: string;
  icon: string;
  count?: number;
};

export type CityStat = {
  name: string;
  listing_count: number;
};

export type Message = {
  id: string;
  listing_id: string;
  from_user: string;
  to_user: string;
  body: string;
  created_at: string;
  read: boolean;
};
