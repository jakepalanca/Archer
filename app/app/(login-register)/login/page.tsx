"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { TriangleAlert } from "lucide-react";

const Login = () => {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false
    });

    if (result?.error) {
      setError("Invalid email or password");
      setLoading(false);
      return;
    }

    router.push("/bets");
  };

  return (
    <div className="max-w-xs mx-auto mt-20 px-4">
      <div className="flex flex-col items-center">
        <h1 className="text-[#ba0c2f] text-2xl font-semibold">Welcome Back!</h1>

        <div className="mt-4 w-full">
          <label className="block text-sm font-medium text-gray-700">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-black"
            required
            autoFocus
          />

          <label className="block mt-4 text-sm font-medium text-gray-700">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-black"
            required
          />

          <button
            disabled={loading}
            onClick={handleLogin}
            className="w-full mt-6 mb-4 bg-black text-white font-medium py-2.5 rounded-md"
          >
            {!loading && "Sign In"}
            {loading && "Loading..."}
          </button>

          <div className="flex justify-end text-sm">
            <Link href="/signup" className="text-blue-600 hover:underline">
              Don't have an account? Sign up
            </Link>
          </div>

          {error.length > 0 && <div className="mt-8 border-2 border-red-500 rounded-md w-full px-4 py-2 text-red-500 flex gap-2 justify-center"><TriangleAlert />{error}</div>}
        </div>
      </div>
    </div>
  );
};

export default Login;
