"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { authHeaders } from "@/lib/auth-headers";
import Link from "next/link";

type CartItem = {
  id: string;
  variantId: string;
  qty: number;
  price: number;
  variant?: {
    sku: string;
    product: { title: string; slug: string; images: { url?: string; r2Key?: string }[] };
  };
};

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const headers = await authHeaders();
    const [cartRes, sumRes] = await Promise.all([
      api.get("/user/cart", { headers }),
      api.get("/user/cart/summary", { headers })
    ]);
    setItems(cartRes.data.data?.items || []);
    setSummary(sumRes.data.data || null);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  if (loading) return <div className="container mx-auto px-4 py-10">Loading…</div>;

  return (
    <div className="container mx-auto px-4 py-6 grid grid-cols-12 gap-6">
      <div className="col-span-12 md:col-span-8 space-y-3">
        {items.length === 0 && <div>Your cart is empty.</div>}
        {items.map((it) => {
          const title = it.variant?.product?.title || it.variantId;
          const slug = it.variant?.product?.slug;
          return (
            <div key={it.id} className="flex items-center justify-between border rounded p-3 bg-white">
              <div className="flex-1">
                <div className="font-medium">
                  {slug ? <Link href={`/catalog/${slug}`} className="hover:underline">{title}</Link> : title}
                </div>
                <div className="text-sm text-gray-500">SKU: {it.variant?.sku}</div>
                <div className="text-sm">Qty: {it.qty}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold">₹{Math.round(it.price * it.qty)}</div>
                <div className="text-xs text-gray-500">₹{Math.round(it.price)} each</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="col-span-12 md:col-span-4">
        <div className="border rounded p-4 bg-white">
          <div className="font-semibold mb-2">Summary</div>
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>₹{Math.round(summary?.subTotal || 0)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Tax</span>
            <span>₹{Math.round(summary?.taxTotal || 0)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Shipping</span>
            <span>₹{Math.round(summary?.shippingTotal || 0)}</span>
          </div>
          {summary?.discountTotal ? (
            <div className="flex justify-between text-sm text-green-700">
              <span>Discount</span>
              <span>-₹{Math.round(summary.discountTotal)}</span>
            </div>
          ) : null}
          <div className="border-t my-2" />
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>₹{Math.round(summary?.grandTotal || 0)}</span>
          </div>

          <Link
            href="/checkout"
            className="mt-4 block text-center px-4 py-2 rounded bg-purple-600 text-white"
          >
            Proceed to Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
