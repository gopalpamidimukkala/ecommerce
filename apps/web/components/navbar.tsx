"use client";
import Link from "next/link";
import { UserButton, SignedIn, SignedOut } from "@clerk/nextjs";
import { ShoppingCart, Heart } from "lucide-react";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-6 py-3 bg-white shadow">
      <Link href="/" className="font-bold text-xl text-purple-600">
        Royal Sports
      </Link>

      <div className="flex items-center gap-4">
        <Link href="/catalog">Catalog</Link>
        <Link href="/wishlist">
          <Heart className="w-5 h-5" />
        </Link>
        <Link href="/cart">
          <ShoppingCart className="w-5 h-5" />
        </Link>

        <SignedIn>
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
        <SignedOut>
          <Link href="/auth/sign-in" className="text-purple-600">
            Sign In
          </Link>
        </SignedOut>
      </div>
    </nav>
  );
}
