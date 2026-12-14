import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] grid place-items-center px-4">
      <div className="text-center">
        <div className="font-display font-bold text-6xl bg-grad-brand bg-clip-text text-transparent">404</div>
        <div className="font-display font-bold text-2xl mt-3">We couldn't find that page.</div>
        <p className="text-ink-600 mt-2">It may have been sold, removed, or never existed.</p>
        <Link href="/" className="btn-brand inline-block px-6 py-3 mt-6">Back to home</Link>
      </div>
    </div>
  );
}
