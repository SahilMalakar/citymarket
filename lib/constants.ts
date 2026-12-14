export const CATEGORIES = [
  { slug: 'electronics', label: 'Electronics', icon: 'Laptop' },
  { slug: 'furniture',   label: 'Furniture',   icon: 'Sofa' },
  { slug: 'clothing',    label: 'Clothing',    icon: 'Shirt' },
  { slug: 'books',       label: 'Books',       icon: 'BookOpen' },
  { slug: 'sports',      label: 'Sports',      icon: 'Bike' },
  { slug: 'home',        label: 'Home & Garden', icon: 'Home' },
  { slug: 'toys',        label: 'Toys & Games',  icon: 'Gamepad2' },
  { slug: 'vehicles',    label: 'Vehicles',    icon: 'Car' },
  { slug: 'art',         label: 'Art & Collectibles', icon: 'Palette' },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

export const CITIES = [
  'San Francisco', 'New York', 'Austin', 'Seattle', 'Brooklyn',
  'Los Angeles', 'Chicago', 'Portland', 'Boston', 'Denver',
] as const;

export const CONDITIONS = [
  { value: 'new',      label: 'New' },
  { value: 'like_new', label: 'Like New' },
  { value: 'good',     label: 'Good' },
  { value: 'fair',     label: 'Fair' },
] as const;
