"use client";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

type Sport = { slug: string; name: string };
type Category = { slug: string; name: string };
type Subcategory = { slug: string; name: string };

export default function CatalogFilters() {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [sports, setSports] = useState<Sport[]>([]);
  const currentSport = search.get("sport") || "";

  const [categories, setCategories] = useState<Category[]>([]);
  const currentCategory = search.get("category") || "";

  const currentSubcategory = search.get("subcategory") || "";
  const currentInStock = search.get("inStock") || "";
  const currentSort = search.get("sort") || "createdAt:desc";
  const q = search.get("q") || "";

  // load sports once
  useEffect(() => {
    api.get("/catalog/sports").then(r => setSports(r.data.data || []));
  }, []);

  // load categories when sport changes
  useEffect(() => {
    if (!currentSport) { setCategories([]); return; }
    api.get(`/catalog/categories?sport=${currentSport}`).then(r => setCategories(r.data.data || []));
  }, [currentSport]);

  const setParam = (k: string, v?: string | null) => {
    const sp = new URLSearchParams(search);
    if (!v) sp.delete(k);
    else sp.set(k, v);
    router.replace(`${pathname}?${sp.toString()}`);
  };

  return (
    <aside className="space-y-4">
      {/* Search */}
      <input
        defaultValue={q}
        onKeyDown={(e) => {
          if (e.key === "Enter") setParam("q", (e.target as HTMLInputElement).value || null);
        }}
        placeholder="Search products..."
        className="w-full border rounded px-3 py-2"
      />

      {/* Sport */}
      <div>
        <div className="text-xs uppercase text-gray-500 mb-1">Sport</div>
        <select
          value={currentSport}
          onChange={(e) => { setParam("sport", e.target.value || null); setParam("category", null); setParam("subcategory", null); }}
          className="w-full border rounded px-3 py-2"
        >
          <option value="">All</option>
          {sports.map(s => <option key={s.slug} value={s.slug}>{s.name}</option>)}
        </select>
      </div>

      {/* Category */}
      <div>
        <div className="text-xs uppercase text-gray-500 mb-1">Category</div>
        <select
          value={currentCategory}
          onChange={(e) => { setParam("category", e.target.value || null); setParam("subcategory", null); }}
          className="w-full border rounded px-3 py-2"
          disabled={!currentSport}
        >
          <option value="">All</option>
          {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>

      {/* In stock */}
      <div>
        <div className="text-xs uppercase text-gray-500 mb-1">Availability</div>
        <select
          value={currentInStock}
          onChange={(e) => setParam("inStock", e.target.value || null)}
          className="w-full border rounded px-3 py-2"
        >
          <option value="">Any</option>
          <option value="true">In stock</option>
          <option value="false">Out of stock</option>
        </select>
      </div>

      {/* Sort */}
      <div>
        <div className="text-xs uppercase text-gray-500 mb-1">Sort</div>
        <select
          value={currentSort}
          onChange={(e) => setParam("sort", e.target.value || null)}
          className="w-full border rounded px-3 py-2"
        >
          <option value="createdAt:desc">Newest</option>
          <option value="price:asc">Price: Low → High</option>
          <option value="price:desc">Price: High → Low</option>
          <option value="title:asc">Title A→Z</option>
          <option value="title:desc">Title Z→A</option>
        </select>
      </div>
    </aside>
  );
}
