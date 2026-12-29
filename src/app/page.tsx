import { redirect } from 'next/navigation';

// v20: the root URL (/) opens the admin login page. (The old website home preview was moved, unchanged,
// to /storefront-preview.)
export default function RootPage() {
  redirect('/admin/login');
}
