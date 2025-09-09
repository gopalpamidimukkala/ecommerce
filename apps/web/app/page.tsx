import Link from "next/link";

export default function Home() {
  return (
    <div className="container mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold">Welcome to Royal Sports</h1>
      <p className="mt-2 text-gray-600">Browse our catalog of sports equipment.</p>
      <Link href="/catalog" className="inline-block mt-4 px-4 py-2 rounded bg-purple-600 text-white">Shop now</Link>
    </div>
  );
}
