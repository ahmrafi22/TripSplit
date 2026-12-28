/**
 * The TripSplit mark: a sun cut along the horizon, with its halves slid apart.
 * Decorative, because the name always sits next to it. The same drawing is in
 * public/favicon.svg and app/icon.png, so update those too if it changes.
 */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#FF6B4A" />
      <path d="M8.5 30A18.5 18.5 0 0 1 45.5 30Z" fill="#FBF8F2" />
      <path d="M18.5 34A18.5 18.5 0 0 0 55.5 34Z" fill="#0B2725" />
    </svg>
  );
}
