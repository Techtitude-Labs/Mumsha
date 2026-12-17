import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-brand">404</p>
      <h1 className="mt-2 text-xl font-bold uppercase">We could not find that page</h1>
      <Link href="/shop" className="mt-6 bg-brand px-6 py-3 text-sm font-semibold text-white uppercase">
        Go to the shop
      </Link>
    </div>
  );
}
