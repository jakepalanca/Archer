"use client";

import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";

export default function Home() {
  const { data: session } = useSession();

  const isLoggedIn = !!session?.user;

  return (
    <div className="flex-col min-h-screen items-center justify-center bg-neutral-50 font-sans">
      <main className="flex min-h-screen w-full flex-col items-center">
        <section className="w-full overflow-hidden h-[80vh] relative">
          <div className="">
            <Image
              src={"/images/uga-bus.jpg"}
              alt=""
              width={2560}
              height={1707}
              className="w-full h-full object-cover grayscale absolute opacity-90"
              style={{
                maskImage:
                  "linear-gradient(to right, black, #00000020 40%, #00000020 60%, black)",
                WebkitMaskImage:
                  "linear-gradient(to right, black, #00000020 40%, #00000020 60%, black)",
                maskSize: "100% 100%",
                WebkitMaskSize: "100% 100%",
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
              }}
            ></Image>
            <div className="absolute inset-0 bg-[#82041d]/80" />
          </div>

          <div className="relative text-white flex flex-col items-center justify-center h-full px-4 text-center ">
            <Image
              src="/archer_logo.png"
              alt=""
              width={243}
              height={293}
              className="h-25 invert w-auto"
            />
            <h1 className="text-5xl font-bold mb-10">Archer</h1>
            <p className="mb-10">
              A campus betting game built around UGA route predictions with
              simple navigation features.
            </p>
            <div className="flex gap-4">
              <Link
                href={"/map"}
                className="cursor-pointer basis-auto bg-white text-[#BA0C2F] font-medium py-3 px-6 rounded-xl hover:opacity-80 transition-opacity"
              >
                Go to Map
              </Link>
              {!isLoggedIn && (
                <Link
                  href={"/login"}
                  className="cursor-pointer basis-auto border-2 border-white text-white font-medium py-3 px-6 rounded-xl hover:opacity-80 transition-opacity"
                >
                  Sign In
                </Link>
              )}
              {isLoggedIn && (
                <Link
                  href={"/bets"}
                  className="cursor-pointer basis-auto border-2 border-white text-white font-medium py-3 px-6 rounded-xl hover:opacity-80 transition-opacity"
                >
                  Place a Bet
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className="w-full py-20 flex flex-col items-center text-center px-6">
          <h2 className="text-3xl font-bold mb-4 text-neutral-900">
            What is Archer?
          </h2>
          <p className="max-w-2xl text-neutral-600 leading-relaxed">
            Archer lets UGA students predict bus route behavior and place
            friendly bets on arrival times and road conditions. Learn how to
            navigate campus and track every trip with an interactive map.
          </p>
        </section>

        <section className="w-full py-16 flex flex-col items-center px-6">
          <h2 className="text-3xl font-bold mb-10 text-neutral-900">
            Features
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl">
            <div className="p-6 rounded-xl border border-neutral-400">
              <h3 className="text-xl font-semibold mb-2 text-neutral-800">
                Live Bus Data
              </h3>
              <p className="text-neutral-600">
                See real-time UGA bus locations and route activity sourced
                directly from the bus API.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-neutral-400">
              <h3 className="text-xl font-semibold mb-2 text-neutral-800">
                Predictive Bets
              </h3>
              <p className="text-neutral-600">
                Place bets on arrival times and route behavior to earn points
                and compete with classmates.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-neutral-400">
              <h3 className="text-xl font-semibold mb-2 text-neutral-800">
                Interactive Map
              </h3>
              <p className="text-neutral-600">
                Track every trip and explore campus through a real-time map
                interface.
              </p>
            </div>
          </div>
        </section>

        {!isLoggedIn && (
          <section className="w-full bg-[#82041d]/80 py-10 text-center">
            <h3 className="text-2xl font-bold text-white mb-2">
              Ready to get started?
            </h3>
            <p className="text-white/90 mb-6">
              Sign in to place bets or view your trip history.
            </p>
            <Link
              href="/login"
              className="inline-block bg-white text-[#82041d] font-medium py-3 px-6 rounded-xl hover:opacity-80 transition"
            >
              Sign In
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
