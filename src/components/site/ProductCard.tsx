import { photoUrl } from '@/lib/api';
import type { StorefrontProductListItem } from '@/lib/types';

export default function ProductCard({ product }: { product: StorefrontProductListItem }) {
  const img = photoUrl(product.thumbnail);
  // v13: price / cut_price come from the product's lowest-priced variant (null = no variants yet)
  const price = product.price ?? product.rate;
  const hasPrice = price !== null && price !== undefined;
  const hasDiscount = hasPrice && Number(product.cut_price) > Number(price);

  return (
    <div className="group bg-white border border-border rounded-xl overflow-hidden flex flex-col">
      <div className="aspect-square bg-gold-50 flex items-center justify-center overflow-hidden">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <span className="text-gold-300 text-4xl font-serif">F&amp;G</span>
        )}
      </div>
      <div className="p-4 flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-gold-700">{product.category_name}</span>
        <h3 className="font-serif text-[15px] text-ink-900 leading-snug line-clamp-2">{product.name}</h3>
        <div className="flex items-center gap-2 mt-1">
          {hasPrice ? <span className="font-semibold text-ink-900">₹{price}</span> : <span className="text-xs text-ink-400">Price on request</span>}
          {hasDiscount && <span className="text-xs text-ink-400 line-through">₹{product.cut_price}</span>}
        </div>
      </div>
    </div>
  );
}
