"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { TriangleAlert } from "lucide-react";

const Signup = () => {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    setError("");

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password
      })
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Registration failed.")
      setLoading(false);
      return;
    }

    await signIn("credentials", {
      email,
      password,
      redirect: false
    });

    router.push("/bets");
  };


  return (
    <div className="max-w-xs mx-auto mt-20 px-4">
      <div className="flex flex-col items-center">
        <h1 className="text-[#ba0c2f] text-2xl font-semibold">
          Welcome to Archer!
        </h1>

        <div className="mt-6 w-full space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Name
            </label>
            <input
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:ring-2 focus:ring-black focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:ring-2 focus:ring-black focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 p-2 focus:ring-2 focus:ring-black focus:outline-none"
            />
          </div>

          <button
            disabled={loading}
            onClick={handleRegister}
            className="w-full mt-6 mb-4 bg-black text-white font-medium py-2.5 rounded-md"
          >
            {!loading && "Sign Up"}
            {loading && "Loading..."}
          </button>

          <div className="flex justify-end text-sm mt-2">
            <Link href="/login" className="text-blue-600 hover:underline">
              Already have an account? Login
            </Link>
          </div>

          {error.length > 0 && <div className="mt-8 border-2 border-red-500 rounded-md w-full px-4 py-2 text-red-500 flex gap-2 justify-center"><TriangleAlert />{error}</div>}
        </div>
      </div>
    </div>
  );
};
export default Signup;
