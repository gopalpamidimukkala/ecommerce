"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import AddToCart from "@/components/add-to-cart";

type Variant = {
  id: string;
  sku: string;
  size?: string | null;
  color?: string | null;
  otherOption?: string | null;
  price: number;
  mrp: number;
  salePrice: number | null;
  stockQty: number;
  inStock: boolean;
  tax?: { hsnCode?: string | null; gstRate?: number | null } | null;
};
type Image = { id: string; alt?: string | null; url: string; position: number };
type Product = {
  id: string; slug: string; title: string; description?: string | null;
  brand?: { name: string; slug: string } | null;
  sport?: { name: string; slug: string } | null;
  category?: { name: string; slug: string } | null;
  subcategory?: { name: string; slug: string } | null;
  images: Image[];
  variants: Variant[];
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock: boolean;
};

export default function ProductDetailPage() {
    const { slug } = useParams<{ slug: string }>();
    const [data, setData] = useState<Product | null>(null);
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState<string | null>(null);

    useEffect(() => {
        if (!slug) return;
        setLoading(true);
        api.get(`/products/${slug}`)
          .then((r) => {
            setData(r.data.data);
            // preselect first in-stock variant
            const v = r.data.data?.variants?.find((x: Variant) => x.inStock) ?? r.data.data?.variants?.[0] ?? null;
            setSelected(v ? v.id : null);
          })
          .finally(() => setLoading(false));
    }, [slug]);

  if (loading || !data) return <div className="container mx-auto px-4 py-10">Loading…</div>;

  const main = data.images?.[0];

  return (
    <div className="container mx-auto px-4 py-6 grid grid-cols-12 gap-6">
      <div className="col-span-12 md:col-span-6">
        <div className="aspect-[4/3] bg-gray-100 rounded-lg overflow-hidden">
          {main ? <img src={main.url} alt={main.alt || data.title} className="w-full h-full object-cover" /> : null}
        </div>
        <div className="mt-3 flex gap-2">
          {data.images?.slice(0,5).map(img => (
            <img key={img.id} src={img.url} alt={img.alt || ""} className="w-16 h-16 object-cover rounded border" />
          ))}
        </div>
      </div>

      <div className="col-span-12 md:col-span-6">
        <h1 className="text-2xl font-semibold">{data.title}</h1>
        <div className="mt-2 text-purple-700 text-xl font-bold">
          {data.minPrice != null ? `₹${Math.round(data.minPrice)}` : "—"}
        </div>

        <p className="mt-3 text-gray-700 whitespace-pre-line">{data.description}</p>

        <div className="mt-4">
          <div className="text-sm font-medium">Variants</div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {data.variants.map(v => {
              const label = [v.size, v.color, v.otherOption].filter(Boolean).join(" / ") || v.sku;
              const active = selected === v.id;
              return (
                <button
                  key={v.id}
                  disabled={!v.inStock}
                  onClick={() => setSelected(v.id)}
                  className={`border rounded px-3 py-2 text-left 
                    ${v.inStock ? "hover:bg-gray-50" : "opacity-50 cursor-not-allowed"} 
                    ${active ? "ring-2 ring-purple-500" : ""}`}
                  title={v.inStock ? "" : "Out of stock"}
                >
                  <div className="text-sm">{label}</div>
                  <div className="text-xs text-gray-500">₹{Math.round(v.price)}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <AddToCart variantId={selected} />
        </div>
      </div>
    </div>
  );
}
