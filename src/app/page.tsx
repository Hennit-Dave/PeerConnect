/**
 * `/` redirects are enforced in `src/proxy.ts` (signed-out → /login,
 * signed-in eligible → /profile/[userId]). This page is a fallback only.
 */
export default function HomePage() {
  return (
    <main className="p-4">
      <p className="text-on-surface-variant">Redirecting…</p>
    </main>
  );
}
