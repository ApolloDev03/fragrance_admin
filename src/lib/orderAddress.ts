import type { AdminOrder } from '@/lib/types';

type Kind = 'billing' | 'shipping';

// One printable block per address: address lines, landmark, "city, state - pincode".
export function addressLines(order: AdminOrder, kind: Kind): string[] {
  const o = order as unknown as Record<string, string | null | undefined>;
  const get = (field: string) => (o[`${kind}_${field}`] || '').toString().trim();
  const cityLine = [get('city'), get('state')].filter(Boolean).join(', ');
  const pin = get('pincode');
  return [
    get('address'),
    get('address2'),
    get('landmark') ? `Landmark: ${get('landmark')}` : '',
    pin ? (cityLine ? `${cityLine} - ${pin}` : pin) : cityLine,
  ].filter(Boolean);
}
