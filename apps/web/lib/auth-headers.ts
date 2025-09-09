"use client";

import { useAuth } from "@clerk/nextjs";

// return a function that can be awaited to get headers
export function authHeaders() {
  const { getToken } = useAuth();

  return async () => {
    try {
      const token = await getToken();
      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch {
      return {};
    }
  };
}
