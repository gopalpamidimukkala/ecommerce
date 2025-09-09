"use client";
import Link from "next/link";

type ProductCardProps = {
  slug: string;
  title: string;
  image?: string | null;
  brand?: { name: string; slug: string } | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock: boolean;
};

export default function ProductCard(p: ProductCardProps) {
  return (
    <Link href={`/catalog/${p.slug}`} className="group rounded-xl overflow-hidden border bg-white hover:shadow-md transition">
      <div className="aspect-[4/3] bg-gray-100">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt={p.title} src={p.image} className="w-full h-full object-cover group-hover:scale-[1.02] transition" />
        ) : null}
      </div>
      <div className="p-3">
        <div className="text-sm text-gray-500">{p.brand?.name}</div>
        <div className="font-medium line-clamp-2">{p.title}</div>
        <div className="mt-1 text-purple-700 font-semibold">
          {p.minPrice != null ? `₹${Math.round(p.minPrice)}` : "—"}
          {p.maxPrice != null && p.maxPrice !== p.minPrice ? <span className="text-gray-400 text-sm"> – ₹{Math.round(p.maxPrice!)}</span> : null}
        </div>
        <div className={`mt-1 text-xs ${p.inStock ? "text-green-600" : "text-red-600"}`}>
          {p.inStock ? "In stock" : "Out of stock"}
        </div>
      </div>
    </Link>
  );
}
