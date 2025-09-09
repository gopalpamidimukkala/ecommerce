"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import ProductCard from "@/components/product-card";

type ProductRow = {
  id: string;
  slug: string;
  title: string;
  image?: string | null;
  brand?: { name: string; slug: string } | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock: boolean;
};

type ListResponse = { items: ProductRow[]; total: number; page: number; limit: number };

export default function CatalogPage() {
  const search = useSearchParams();
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const params = useMemo(() => {
    const p: Record<string, string> = {};
    for (const [k, v] of search.entries()) p[k] = v;
    if (!p.page) p.page = "1";
    if (!p.limit) p.limit = "12";
    return p;
  }, [search]);

  useEffect(() => {
    setLoading(true);
    const sp = new URLSearchParams(params).toString();
    api.get(`/products?${sp}`)
      .then((r) => setData(r.data.data))
      .finally(() => setLoading(false));
  }, [params]);

  return (
    <div className="container mx-auto px-4 py-6 grid grid-cols-12 gap-6">
      <div className="col-span-12 md:col-span-3">
        {/* Filters */}
        {/** Lazy import avoids bundle bloat on first render */}
        {require("@/components/catalog-filters").default()}
      </div>

      <div className="col-span-12 md:col-span-9">
        {loading && <div className="py-10 text-center text-gray-500">Loading…</div>}
        {!loading && data && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {data.items.map(p => <ProductCard key={p.id} {...p} />)}
            </div>
            <div className="text-sm text-gray-500 mt-4">
              Showing {(data.page - 1) * data.limit + 1}–{Math.min(data.page * data.limit, data.total)} of {data.total}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
