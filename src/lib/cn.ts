// Tiny className joiner (no new dependency like clsx/tailwind-merge) — just
// filters out falsy values so conditional Tailwind classes read cleanly:
// cn('px-3', active && 'bg-gold-100', disabled && 'opacity-50')
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
