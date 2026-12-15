import Image from 'next/image';

// Native aspect ratio of the provided F&G mark (1418 x 1389 px). Shared by
// the admin panel and the public website.
const ASPECT = 1389 / 1418;

export default function Logo({ width = 120 }: { width?: number }) {
  const height = Math.round(width * ASPECT);
  return (
    <Image
      src="/logo.png"
      alt="F&G — Fragrance and Glamour"
      width={width}
      height={height}
      priority
      style={{ width, height: 'auto' }}
    />
  );
}
