"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { authHeaders } from "@/lib/auth-headers";

type Props = {
  variantId: string | null;
};

export default function AddToCart({ variantId }: Props) {
  // getHeaders is now the async fn returned by the hook
  const getHeaders = authHeaders();

  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const disabled = !variantId || loading;

  const add = async () => {
    if (!variantId) return;
    setLoading(true);
    try {
      const headers = await getHeaders(); // ✅ this is correct now
      await api.post(
        "/user/cart/items",
        { variantId, qty },
        { headers }
      );
      alert("Added to cart!");
    } catch (e: any) {
      alert(e.message || "Failed to add to cart");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        min={1}
        value={qty}
        onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
        className="w-20 border rounded px-2 py-1"
      />
      <button
        disabled={disabled}
        onClick={add}
        className={`px-4 py-2 rounded text-white ${
          disabled ? "bg-gray-400" : "bg-purple-600 hover:bg-purple-700"
        }`}
      >
        {loading ? "Adding…" : "Add to Cart"}
      </button>
    </div>
  );
}
