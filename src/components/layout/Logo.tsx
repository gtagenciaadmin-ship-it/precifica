import { useId } from 'react';

export function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  // O Next mantém páginas anteriores montadas e escondidas: um id fixo se repetiria.
  const id = useId();
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#F468A8" />
          <stop offset="1" stopColor="#B0145B" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} fillRule="evenodd" d="M6 3h14.5a10.5 10.5 0 0 1 0 21H14v5a4 4 0 0 1-8 0V3Zm8 7.5v6h6a3 3 0 0 0 0-6h-6Z" />
    </svg>
  );
}
