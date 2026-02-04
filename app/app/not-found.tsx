"use client";

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <h1 className="text-6xl font-bold mb-4">404</h1>
      <h2 className="text-2xl font-semibold mb-4">Page Not Found</h2>

      <p className="text-neutral-600 max-w-md mb-8">
        The page you're looking for doesn't exist.
      </p>

      <Link
        href="/"
        className="bg-red-700 text-white py-3 px-6 rounded-xl font-medium hover:opacity-90 transition-opacity"
      >
        Return Home
      </Link>
    </div>
  );
}
