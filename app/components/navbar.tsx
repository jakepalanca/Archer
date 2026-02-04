"use client";

import Link from "next/link";
import { useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

export default function NavBar() {
  const router = useRouter();
  const { data: session } = useSession();

  const isLoggedIn = !!session?.user;
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.push("/");
  };

  const username = session?.user?.name || "User";

  return (
    <nav className="nav-bar p-4 sticky top-0 w-full bg-white border-b border-gray-200 z-100">
      <div className="flex flex-row justify-between text-black max-w-7xl mx-auto items-center">
        {/* Left side: Logo + Search */}
        <div className="flex flex-row gap-8 items-center">
          <Link
            href="/"
            aria-label="Home"
            className="font-bold flex items-center hover:opacity-80 transition-opacity"
          >
            <Image
              src="/archer_logo.png"
              alt=""
              width={243}
              height={293}
              className="h-10 w-auto"
            />
            <span className="text-2xl font-bold space-left-8">Archer</span>
          </Link>
          <div className="hidden md:flex flex-row gap-8 items-center">
            <Link className="hover:opacity-80" href="/map">
              Map
            </Link>
            {isLoggedIn && (
              <>
                <Link className="hover:opacity-80" href="/bets">
                  Place Bets
                </Link>
                <Link className="hover:opacity-80" href="/history">
                  Trip History
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Desktop nav */}
        <div className="hidden md:flex flex-row gap-4 items-center">
          {isLoggedIn ? (
            <>
              <span>Welcome, {username}!</span>

              <button
                onClick={() => handleLogout()}
                className="bg-red-700 px-4 py-1 text-white font-semibold rounded-lg hover:opacity-80"
              >
                Log Out
              </button>

              <Link
                href="/settings"
                className="bg-gray-600 px-4 py-1 text-white font-semibold rounded-lg hover:opacity-80"
              >
                Settings
              </Link>
            </>
          ) : (
            <>
              <Link
                className="bg-red-700 px-4 py-1 text-white font-semibold rounded-lg hover:opacity-80"
                href="/login"
              >
                Sign In
              </Link>
              <Link
                className="bg-gray-600 px-4 py-1 text-white font-semibold rounded-lg hover:opacity-80"
                href="/signup"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden p-2"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? (
            <X className="w-6 h-6 text-black" />
          ) : (
            <Menu className="w-6 h-6 text-black" />
          )}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden mt-4 flex flex-col gap-3 bg-white border-t pt-4 pb-4 px-4">
          {isLoggedIn && (
            <span className="font-bold mb-4">Welcome, {username}!</span>
          )}
          <Link className="hover:opacity-80" href="/map">
            Map
          </Link>
          {isLoggedIn ? (
            <>
              <Link href="/bets" className="hover:opacity-80">
                Place Bets
              </Link>
              <Link href="/history" className="hover:opacity-80">
                Trip History
              </Link>
              <Link href="/settings" className="hover:opacity-80">
                Settings
              </Link>

              <button
                onClick={() => handleLogout()}
                className="bg-red-700 px-4 py-2 text-white font-semibold rounded-lg hover:opacity-80"
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link
                className="bg-red-700 px-4 py-2 text-white font-semibold rounded-lg hover:opacity-80"
                href="/login"
              >
                Sign In
              </Link>
              <Link
                className="bg-gray-600 px-4 py-2 text-white font-semibold rounded-lg hover:opacity-80"
                href="/signup"
              >
                Register
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
